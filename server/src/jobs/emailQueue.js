const { emailQueue, followUpQueue, replyCheckQueue } = require('../config/redis');
const prisma = require('../config/database');
const { sendEmail } = require('../services/emailSender');
const FollowUpEngine = require('../services/followUpEngine');
const ReplyDetector = require('../services/replyDetector');
const logger = require('../utils/logger');

/**
 * Initialize all job processors
 */
function initializeJobs() {
  // Process email sending jobs
  emailQueue.process('send-email', async (job) => {
    const { emailId } = job.data;
    logger.info(`Processing email job: ${emailId}`);

    const emailRecord = await prisma.email.findUnique({
      where: { id: emailId },
      include: { contact: true },
    });

    if (!emailRecord) throw new Error(`Email ${emailId} not found`);
    if (emailRecord.status === 'SENT' || emailRecord.status === 'REPLIED') {
      logger.info(`Email ${emailId} already processed, skipping`);
      return { skipped: true };
    }

    const result = await sendEmail(emailRecord);
    return result;
  });

  // Process follow-up checks (runs periodically)
  followUpQueue.process('check-followups', async () => {
    logger.info('Running follow-up check...');
    const count = await FollowUpEngine.processFollowUps();
    return { processed: count };
  });

  // Process reply checks (runs periodically)
  replyCheckQueue.process('check-replies', async () => {
    logger.info('Running reply check...');
    const detector = new ReplyDetector();
    try {
      const count = await detector.checkReplies();
      return { found: count };
    } finally {
      detector.disconnect();
    }
  });

  // Schedule recurring jobs
  followUpQueue.add('check-followups', {}, {
    repeat: { every: 30 * 60 * 1000 }, // Every 30 minutes
    jobId: 'recurring-followup-check',
  });

  replyCheckQueue.add('check-replies', {}, {
    repeat: { every: 15 * 60 * 1000 }, // Every 15 minutes
    jobId: 'recurring-reply-check',
  });

  logger.info('Job processors initialized');
}

module.exports = { initializeJobs };
