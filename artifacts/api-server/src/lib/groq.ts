import Groq from "groq-sdk";

if (!process.env.GROQ_KEY_DEFENDER) {
  throw new Error("GROQ_KEY_DEFENDER env var is required");
}
if (!process.env.GROQ_KEY_ATTACKER) {
  throw new Error("GROQ_KEY_ATTACKER env var is required");
}

export const defenderClient = new Groq({
  apiKey: process.env.GROQ_KEY_DEFENDER,
});

export const attackerClient = new Groq({
  apiKey: process.env.GROQ_KEY_ATTACKER,
});

export const MODEL = "llama-3.3-70b-versatile";
