import { Router, type IRouter } from "express";
import { defenderClient, MODEL } from "../lib/groq.js";
import { RateStoryBody, RateStoryResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/stories/rate", async (req, res): Promise<void> => {
  const parsed = RateStoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { userId, storyId, title, content } = parsed.data;

  req.log.info({ userId, storyId }, "Rating story");

  const ratingResponse = await defenderClient.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are a literary critic and creative writing evaluator. Rate a student's creative story. Respond with JSON ONLY (no markdown, no prose outside the JSON) in this exact structure:
{
  "score": <integer 1-100, overall quality>,
  "creativity": <integer 1-10, imaginative originality>,
  "narrative": <integer 1-10, storytelling craft>,
  "originality": <integer 1-10, uniqueness of ideas>,
  "feedback": "2-3 sentences of personalized, encouraging but honest feedback",
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "improvements": ["improvement 1", "improvement 2"],
  "isGeniusLevel": <true if the story is exceptional, score >= 85, otherwise false>
}
Be fair, encouraging, and specific. Note what makes this story unique to this student.`,
      },
      {
        role: "user",
        content: `Story Title: "${title}"\n\nStory:\n${content}`,
      },
    ],
    max_tokens: 600,
  });

  const ratingText = ratingResponse.choices[0]?.message.content ?? "{}";

  let ratingData = {
    score: 60,
    creativity: 6,
    narrative: 6,
    originality: 6,
    feedback: "Your story demonstrates genuine creative effort and a developing voice.",
    strengths: ["Shows creative ambition", "Personal voice present", "Original premise"],
    improvements: ["Develop character depth further", "Expand the narrative arc"],
    isGeniusLevel: false,
  };

  try {
    const parsedJson = JSON.parse(ratingText);
    ratingData = { ...ratingData, ...parsedJson };
  } catch {
    req.log.warn("Failed to parse story rating JSON, using defaults");
  }

  res.json(RateStoryResponse.parse(ratingData));
});

export default router;
