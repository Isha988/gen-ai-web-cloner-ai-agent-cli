import "dotenv/config";
import OpenAI from "openai";
import readlineSync from "readline-sync";
import chalk from "chalk";

export async function runAgentChat(): Promise<void> {
  const prompt = readlineSync.question("Enter your prompt: ");
  if (!prompt.trim()) {
    console.log(chalk.yellow("No input received. Exiting."));
    return;
  }

  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) {
    console.error(chalk.red("Missing api key in environment."));
    return;
  }

  const client = new OpenAI({
    apiKey: GEMINI_API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
  });

  try {
    const completion = await client.chat.completions.create({
      model: "gemini-2.5-pro",
      messages: [
        {
          role: "system",
          content:
            "You are a helpful website cloning assistant. Keep answers concise.",
        },
        { role: "user", content: prompt },
      ],
    });

    const text = completion.choices?.[0]?.message?.content ?? "(no response)";
    console.log(chalk.green("Assistant:"));
    console.log(text);
  } catch (error: unknown) {
    const err = error as Error & { status?: number; code?: string };
    console.error(chalk.red("AI request failed:"), err.message);
  }
}
