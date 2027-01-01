import { load as parseYaml } from 'js-yaml';
import { readFileSync } from 'node:fs';
import { exit } from 'node:process';
import { z } from 'zod';
import chalk from 'chalk';
import { OpenCodeTask } from './tasks/OpenCode.js';
import { Task, TaskResults, ShellRunTask } from './tasks/tasks.js';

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
  default: z.object({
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

const getTaskMapFromConfig = (config: RelayConfig): Map<string, Task> => {
  const defaultAgent = config.default.agent;

  const map = new Map<string, Task>();
  config.tasks.forEach(task => {
    switch (task.kind) {
      case 'shell':
        const shellTask = new ShellRunTask(task.id, task.input, task.dependsOn);
        if (map.has(task.id))
          fatal("config contains duplicate task IDs '" + task.id + "'");
        map.set(task.id, shellTask);
        break;
      case 'agentic':
        // all agents will use opencode for now
        // TODO replace this with some sort of factory or builder pattern
        const ocTask = new OpenCodeTask();
        ocTask.dependencies = task.dependsOn ?? [];
        ocTask.id = task.id;
        ocTask.prompt = task.input;
        ocTask.skills = [];
        if (!task.agent)
          task.agent = defaultAgent;
        ocTask.model = task.agent.model;
        ocTask.provider = 'opencode';
        if (map.has(task.id))
          fatal("config contains duplicate task IDs '" + task.id + "'");
        map.set(task.id, ocTask);
        break;
    }
  });
  return map;
}

const taskDidFinish = (results: TaskResults) => {
  console.log(chalk.greenBright(`Task '${results.taskId}' Finished: `) + results.output);
};

const main = () => {
  const config = readConfigFile(configPath);
  const poolSize = config.max_concurrency ?? 256;

  const taskQueue: string[] = [];
  const taskPool: Promise<TaskResults>[] = [];
  const taskMap = getTaskMapFromConfig(config);

  // fill task queue
  taskMap.values().toArray().forEach(task => {
    if (task.dependencies.length === 0)
      taskQueue.push(task.id);
  });

  // start filling pool with tasks
  while (taskPool.length < poolSize && taskQueue.length > 0) {
    const taskId = taskQueue.pop();
    const task = taskMap.get(taskId);

    const prom = task.spawn();
    prom.then(taskDidFinish);
    taskPool.push(prom);
  }
};

main();
