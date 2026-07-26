import { Router, type IRouter } from "express";
import { defenderClient, MODEL } from "../lib/groq.js";
import { GenerateReportBody, GenerateReportResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/reports/generate", async (req, res): Promise<void> => {
  const parsed = GenerateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { userId, displayName, theories, stories, streak, totalDays } = parsed.data;

  req.log.info({ userId, theories: theories.length, stories: stories.length }, "Generating report");

  const avgTheoryScore =
    theories.length > 0
      ? Math.round(theories.reduce((sum, t) => sum + t.rating.score, 0) / theories.length)
      : 0;

  const avgStoryScore =
    stories.length > 0
      ? Math.round(stories.reduce((sum, s) => sum + s.rating.score, 0) / stories.length)
      : 0;

  const geniusTheories = theories.filter((t) => t.rating.isGeniusLevel).length;
  const geniusStories = stories.filter((s) => s.rating.isGeniusLevel).length;

  const summaryContext = `
Student: ${displayName}
Active for ${totalDays} days, current streak: ${streak} days
Theories submitted: ${theories.length}, average score: ${avgTheoryScore}/100
Stories submitted: ${stories.length}, average score: ${avgStoryScore}/100
Genius-level theories: ${geniusTheories}, genius-level stories: ${geniusStories}
Recent theories: ${theories
    .slice(-3)
    .map((t) => `"${t.theory.slice(0, 80)}..." (score: ${t.rating.score})`)
    .join("; ")}
Recent stories: ${stories
    .slice(-3)
    .map((s) => `"${s.title}" (score: ${s.rating.score})`)
    .join("; ")}
`.trim();

  const reportResponse = await defenderClient.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are an intellectual development analyst. Based on a student's activity data, generate a comprehensive intelligence report. Respond with JSON ONLY (no markdown, no prose outside the JSON):
{
  "iqEstimate": <integer, estimated IQ range midpoint 85-160, based on quality of work>,
  "intellectualLevel": <one of: "Developing", "Competent", "Advanced", "Exceptional", "Genius", "Super Genius">,
  "summary": "2-3 sentences describing the student's intellectual profile, growth patterns, and distinguishing characteristics",
  "analyticalStrength": <integer 1-10>,
  "creativeStrength": <integer 1-10>,
  "consistencyScore": <integer 1-10, based on streak and total days>,
  "improvements": ["specific improvement 1", "specific improvement 2", "specific improvement 3"],
  "achievements": ["notable achievement 1", "notable achievement 2"],
  "isSuperGenius": <true only if intellectualLevel is "Super Genius" AND at least one theory or story was genuinely exceptional>,
  "superGeniusReason": "If isSuperGenius is true, one sentence explaining why. Otherwise empty string."
}
Be insightful, personal, and encouraging while remaining honest. Base estimates on observable patterns.`,
      },
      {
        role: "user",
        content: summaryContext,
      },
    ],
    max_tokens: 700,
  });

  const reportText = reportResponse.choices[0]?.message.content ?? "{}";

  let reportData = {
    iqEstimate: 110,
    intellectualLevel: "Competent" as const,
    summary: `${displayName} is developing an active intellectual practice. Early days show promise.`,
    analyticalStrength: 5,
    creativeStrength: 5,
    consistencyScore: Math.min(10, Math.round(streak / 3)),
    improvements: [
      "Deepen theoretical foundations",
      "Explore interdisciplinary connections",
      "Push narrative complexity",
    ],
    achievements: ["Consistent daily practice", "Demonstrated intellectual curiosity"],
    isSuperGenius: false,
    superGeniusReason: "",
    generatedAt: new Date().toISOString(),
  };

  try {
    const parsedJson = JSON.parse(reportText);
    reportData = {
      ...reportData,
      ...parsedJson,
      generatedAt: new Date().toISOString(),
    };
  } catch {
    req.log.warn("Failed to parse report JSON, using defaults");
  }

  res.json(GenerateReportResponse.parse(reportData));
});

export default router;
