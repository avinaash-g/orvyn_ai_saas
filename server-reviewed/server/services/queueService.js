import sql from "../configs/db.js";
import { runContentAgent } from "../agents/contentAgent.js";

class AgentJobQueue {
  constructor(maxConcurrency = 2) {
    this.maxConcurrency = maxConcurrency;
    this.activeJobs = 0;
    this.queue = [];
  }

  async enqueue(job) {
    this.queue.push(job);
    console.log(`📥 [Queue Manager]: Enqueued Job #${job.runId} (Queue Depth: ${this.queue.length}, Active: ${this.activeJobs})`);
    this.processNext();
  }

  async processNext() {
    if (this.activeJobs >= this.maxConcurrency || this.queue.length === 0) {
      return;
    }

    const job = this.queue.shift();
    this.activeJobs++;

    console.log(`▶ [Queue Manager]: Starting Execution of Job #${job.runId} (Active Slots: ${this.activeJobs}/${this.maxConcurrency})`);

    try {
      await sql`
        UPDATE agent_runs 
        SET status = 'running', updated_at = NOW() 
        WHERE id = ${job.runId}
      `;

      if (job.type === "content_studio") {
        await runContentAgent(job.runId, job.userId, job.topic);
      }
    } catch (err) {
      console.error(`❌ [Queue Manager]: Job #${job.runId} failed:`, err.message);

      try {
        await sql`
          UPDATE agent_runs 
          SET status = 'failed', error = ${err.message}, updated_at = NOW() 
          WHERE id = ${job.runId}
        `;
      } catch {}
    } finally {
      this.activeJobs--;
      console.log(`✅ [Queue Manager]: Job #${job.runId} finished. Active Slots: ${this.activeJobs}/${this.maxConcurrency}`);
      this.processNext();
    }
  }

  getStats() {
    return {
      activeJobs: this.activeJobs,
      queuedJobs: this.queue.length,
      maxConcurrency: this.maxConcurrency
    };
  }
}

export const agentQueue = new AgentJobQueue(2);