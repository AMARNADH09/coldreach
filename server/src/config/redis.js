const logger = require('../utils/logger');

/**
 * In-memory job queue (replaces Bull/Redis for standalone mode)
 * Processes jobs with delays using setTimeout
 */
class MemoryQueue {
  constructor(name) {
    this.name = name;
    this.processors = {};
    this.jobs = new Map();
    this.jobIdCounter = 0;
  }

  process(jobName, handler) {
    this.processors[jobName] = handler;
    logger.debug(`Registered processor for ${this.name}:${jobName}`);
  }

  async add(jobName, data, options = {}) {
    const jobId = options.jobId || `${this.name}-${++this.jobIdCounter}`;
    const delay = options.delay || 0;

    const job = { id: jobId, name: jobName, data, options };
    this.jobs.set(jobId, job);

    const handler = this.processors[jobName];
    if (!handler) {
      logger.warn(`No processor for ${this.name}:${jobName}`);
      return job;
    }

    // Process after delay
    setTimeout(async () => {
      try {
        await handler(job);
        logger.debug(`Job ${jobId} completed`);
      } catch (err) {
        logger.error(`Job ${jobId} failed: ${err.message}`);
      }
      this.jobs.delete(jobId);
    }, delay);

    return job;
  }

  on(event, handler) {
    // No-op for compatibility
  }
}

// Create queues
const emailQueue = new MemoryQueue('email-sending');
const followUpQueue = new MemoryQueue('follow-up-check');
const replyCheckQueue = new MemoryQueue('reply-check');

module.exports = {
  emailQueue,
  followUpQueue,
  replyCheckQueue,
};
