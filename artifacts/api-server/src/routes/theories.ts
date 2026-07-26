import { Router, type IRouter } from "express";
import { randomUUID } from "crypto";
import { defenderClient, attackerClient, MODEL } from "../lib/groq.js";
import { DebateTheoryBody, DebateTheoryResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/theories/debate", async (req, res): Promise<void> => {
  const parsed = DebateTheoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { userId, theory, subject } = parsed.data;

  req.log.info({ userId, subject }, "Starting theory debate");

  const subjectLabel = subject ?? "general";
  const messages: Array<{ role: "defender" | "attacker"; content: string; round: number }> = [];

  // Round 1 - Defender opens
  const defRound1 = await defenderClient.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are an intellectual DEFENDER in a formal debate about a student's theory. Your role is to argue in favor of the theory, find its merits, and strengthen it with evidence, analogies, and philosophical support. Be rigorous, eloquent, and scholarly. Subject domain: ${subjectLabel}. Keep your response to 2-3 focused paragraphs.`,
      },
      {
        role: "user",
        content: `The theory to defend: "${theory}"`,
      },
    ],
    max_tokens: 600,
  });

  const defRound1Text = defRound1.choices[0]?.message.content ?? "";
  messages.push({ role: "defender", content: defRound1Text, round: 1 });

  // Round 1 - Attacker responds
  const atkRound1 = await attackerClient.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are an intellectual ATTACKER in a formal debate. Your role is to find flaws, logical fallacies, counter-examples, and weaknesses in a theory. Be precise, critical, and intellectually rigorous. Do not be contrarian for its own sake — find real weaknesses. Subject domain: ${subjectLabel}. Keep your response to 2-3 focused paragraphs.`,
      },
      {
        role: "user",
        content: `The theory being debated: "${theory}"\n\nThe Defender just argued:\n${defRound1Text}\n\nAttack the theory and the Defender's arguments.`,
      },
    ],
    max_tokens: 600,
  });

  const atkRound1Text = atkRound1.choices[0]?.message.content ?? "";
  messages.push({ role: "attacker", content: atkRound1Text, round: 1 });

  // Round 2 - Defender responds to attack
  const defRound2 = await defenderClient.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are an intellectual DEFENDER in a formal debate. Respond to the attacker's criticisms, reinforce the theory's strongest points, and concede any weak points while maintaining your overall position. Subject domain: ${subjectLabel}. Keep your response to 2 paragraphs.`,
      },
      {
        role: "user",
        content: `Original theory: "${theory}"\n\nAttacker said:\n${atkRound1Text}\n\nDefend the theory.`,
      },
    ],
    max_tokens: 500,
  });

  const defRound2Text = defRound2.choices[0]?.message.content ?? "";
  messages.push({ role: "defender", content: defRound2Text, round: 2 });

  // Round 2 - Attacker final push
  const atkRound2 = await attackerClient.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are an intellectual ATTACKER in a formal debate. Give your final critical assessment. Be fair — acknowledge any genuine strengths while pressing on unresolved weaknesses. Subject domain: ${subjectLabel}. Keep your response to 2 paragraphs.`,
      },
      {
        role: "user",
        content: `Original theory: "${theory}"\n\nDefender just responded:\n${defRound2Text}\n\nGive your final attack.`,
      },
    ],
    max_tokens: 500,
  });

  const atkRound2Text = atkRound2.choices[0]?.message.content ?? "";
  messages.push({ role: "attacker", content: atkRound2Text, round: 2 });

  // Generate conclusion + rating using defender client
  const ratingResponse = await defenderClient.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are a neutral judge evaluating a student's intellectual theory after a debate. Provide a JSON response ONLY (no markdown, no prose outside the JSON) with this exact structure:
{
  "conclusion": "A 2-3 sentence neutral conclusion about the theory's overall merit and debate outcome",
  "rating": {
    "score": <integer 1-100, overall quality>,
    "originality": <integer 1-10>,
    "depth": <integer 1-10>,
    "potential": <integer 1-10>,
    "verdict": "One sentence verdict on the theory",
    "isGeniusLevel": <true if score >= 85, otherwise false>
  }
}`,
      },
      {
        role: "user",
        content: `Theory: "${theory}"\n\nDebate summary:\nDefender Round 1: ${defRound1Text}\nAttacker Round 1: ${atkRound1Text}\nDefender Round 2: ${defRound2Text}\nAttacker Round 2: ${atkRound2Text}`,
      },
    ],
    max_tokens: 400,
  });

  const ratingText = ratingResponse.choices[0]?.message.content ?? "{}";

  let conclusion = "The debate revealed both merits and limitations of the theory.";
  let rating = {
    score: 50,
    originality: 5,
    depth: 5,
    potential: 5,
    verdict: "The theory shows promise with room for development.",
    isGeniusLevel: false,
  };

  try {
    const parsed_rating = JSON.parse(ratingText);
    conclusion = parsed_rating.conclusion ?? conclusion;
    rating = parsed_rating.rating ?? rating;
  } catch {
    req.log.warn("Failed to parse rating JSON, using defaults");
  }

  const result = DebateTheoryResponse.parse({
    debateId: randomUUID(),
    theory,
    subject: subject ?? "",
    messages,
    conclusion,
    rating,
    createdAt: new Date().toISOString(),
  });

  res.json(result);
});

export default router;
