import "dotenv/config";
import OpenAI from "openai";
import readlineSync from "readline-sync";
import chalk from "chalk";
import { SYSTEM_PROMPT } from "./systemPrompt.js";
import { TOOL_MAP } from "./tools.js";

type Message = {
  role: "system" | "user" | "assistant" | "developer";
  content: string;
};

export async function runAgentChat(): Promise<void> {
  const prompt = readlineSync.question("Enter your prompt: ");
  if (!prompt.trim()) {
    console.log(chalk.yellow("No input received. Exiting."));
    return;
  }


  const client = new OpenAI();

  const messages: Message[] = [
    {
      role: "system",
      content: SYSTEM_PROMPT,
    },
    {
      role: "user",
      content: prompt,
    },
  ];

  while (true) {
    const response = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: messages,
    });

    const rawContent = response.choices[0].message.content;
    console.log(
      chalk.green("------------------Start of Response------------------")
    );
    console.log(rawContent);
    console.log(
      chalk.green("------------------End of Response------------------\n\n")
    );
    const parsedContent = JSON.parse(rawContent ?? "");

    messages.push({
      role: "assistant",
      content: JSON.stringify(parsedContent),
    });

    if (parsedContent.step === "START") {
      console.log(`🔥`, parsedContent.content);
      continue;
    }

    if (parsedContent.step === "THINK") {
      console.log(`\t🧠`, parsedContent.content);
      continue;
    }

    if (parsedContent.step === "TOOL") {
      const toolToCall = parsedContent.tool_name;
      if (!TOOL_MAP[toolToCall]) {
        messages.push({
          role: "developer",
          content: `There is no such tool as ${toolToCall}`,
        });
        continue;
      }

      const responseFromTool = await TOOL_MAP[toolToCall](parsedContent.input);
      console.log(
        `🛠️: ${toolToCall}(${parsedContent.input}) = `,
        responseFromTool
      );
      messages.push({
        role: "developer",
        content: JSON.stringify({ step: "OBSERVE", content: responseFromTool }),
      });
      continue;
    }

    if (parsedContent.step === "OUTPUT") {
      console.log(`🤖`, parsedContent.content);
      break;
    }
  }

  console.log("Done...");
}
