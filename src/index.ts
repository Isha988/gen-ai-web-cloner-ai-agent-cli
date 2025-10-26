#!/usr/bin/env node
import { Command } from "commander";
import chalk from "chalk";
import readlineSync from "readline-sync";

const program = new Command();

program
  .name("website-cloner")
  .description("CLI AI agent to clone websites based on a URL")
  .version("0.1.0");

program
  .command("hello")
  .description("Sanity command to verify CLI works")
  .action(() => {
    const msg = `${chalk.green("✅ Success:")} CLI is working!`;
    console.log(msg);
  });

program
  .command("chat")
  .description("Let's chat with the AI")
  .action(() => {
    console.log(chalk.cyan.bold("Welcome to Website Cloner CLI"));
    const userInput = readlineSync.question("What do you want to chat about?");
    console.log(chalk.gray("You entered:"), chalk.whiteBright(userInput));
  });

program.parseAsync(process.argv);
