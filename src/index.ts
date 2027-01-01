import { load as parseYaml } from 'js-yaml';
import { readFileSync } from 'node:fs';
import { exit } from 'node:process';
import { z } from 'zod';
import chalk from 'chalk';

const configPath = "./relay.yml";

const fatal = (message: string): never => {
  console.error(chalk.redBright("fatal: ") + message);
  exit(1);
};

const AgentConfigSchema = z.object({
  backend: z.enum(["opencode", "openclaw"]),
  model: z.string(),
});

const ConfigSchema = z.object({
  max_concurrency: z.number().positive().int().optional(),
  defaults: z.object({
    agent: AgentConfigSchema.optional(),
  }).optional(),
  tasks: z.object({
    id: z.string(),
    kind: z.enum(["shell", "agentic"]),
    input: z.string(),
    dependsOn: z.string().array().optional(),
    agent: AgentConfigSchema.optional()
  }).array()
});

type RelayConfig = z.infer<typeof ConfigSchema>;

const readConfigFile = (path: string): RelayConfig => {
  let text: string;
  let yml: unknown;
  try {
    text = readFileSync(path).toString();
    if (text == undefined) throw new Error("Unknown error");
    yml = parseYaml(text);
  } catch (err) {
    fatal(`could not read relay.yml due to "${err}"`);
  }
  const result = ConfigSchema.safeParse(yml);
  if (!result.success) {
    fatal(`could not read relay.yml due to "${result.error}"`);
  }
  return result.data;
};

const main = () => {
  const config = readConfigFile(configPath);
  config.tasks.forEach(task => {
    console.log(`found task: ${task.id}`);
  });
};

main();
