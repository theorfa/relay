import { AgenticTask, TaskResults } from './tasks';
import { OpenCode } from '@opencode/sdk';
import { cwd } from 'node:process';

await using opencode = await OpenCode.create();

export class OpenCodeTask implements AgenticTask {
  model: string;
  provider: 'opencode' | 'openclaw';
  role: string;
  id: string;
  dependencies: string[];
  skills: string[];
  private session;
  prompt: string;

  async spawn(): Promise<TaskResults> {
    this.session = await opencode.sessions.create({
      location: {
        directory: cwd()
      }
    });
    const result = await opencode.sessions.prompt({
      sessionID: this.session.id,
      text: this.prompt,
    });
    return {
      success: true,
      output: result.payload.text,
      taskId: this.id,
    };
  }
}
