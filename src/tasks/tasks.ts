export type TaskResults = {
  success: boolean,
  output?: string,
  error?: string,
  taskId: string,
};

export interface Task {
  /**
   * This task's ID
   */
  id: string;
  /**
   * The IDs of the tasks which must be executed before this one is
   */
  dependencies: string[];
  /**
   * Spawn this task
   */
  spawn(): Promise<TaskResults>;
}

type ModelProvider = "opencode" | "openclaw";

export interface AgenticTask extends Task {
  model: string;
  provider: ModelProvider;
  role: string;
  prompt: string;
  skills: string[];
}

import { exec } from "node:child_process";
import { promisify } from "node:util";
import { env } from 'process';
const execAsync = promisify(exec);

export class ShellRunTask implements Task {
  command: string;
  cwd?: string;
  environ?: object;
  id: string;
  dependencies: string[];

  constructor(id: string, command: string, deps: string[]) {
    this.id = id;
    this.command = command;
    this.dependencies = deps ?? [];
  }

  async spawn(): Promise<TaskResults> {
    try {
      const { stdout, stderr } = await execAsync(this.command, {
        cwd: this.cwd,
        env: {
          ...env,
          ...this.environ,
        }
      });
      return {
        success: (stderr) ? false : true,
        output: stdout,
        error: stderr,
        taskId: this.id,
      };
    } catch (error) {
      return {
        success: false,
        error,
        taskId: this.id,
      };
    }
  }
}
