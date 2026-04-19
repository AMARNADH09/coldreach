const prisma = require('../config/database');
const logger = require('../utils/logger');
const TemplateEngine = require('./templateEngine');
const { emailQueue } = require('../config/redis');
const { v4: uuidv4 } = require('uuid');

class FollowUpEngine {
  static async processFollowUps() {
    try {
      const now = new Date();
      const dueEmails = await prisma.email.findMany({
        where: {
          nextFollowUpAt: { lte: now },
          status: { in: ['SENT', 'DELIVERED', 'OPENED'] },
          followUpNumber: { lt: 3 },
        },
        include: {
          contact: true,
          campaign: { include: { template: true } },
        },
      });

      logger.info(`Found ${dueEmails.length} emails due for follow-up`);
      for (const email of dueEmails) {
        await FollowUpEngine.scheduleFollowUp(email);
      }
      return dueEmails.length;
    } catch (error) {
      logger.error('Error processing follow-ups:', { error: error.message });
      throw error;
    }
  }

  static async scheduleFollowUp(originalEmail) {
    const { campaign, contact } = originalEmail;
    if (!campaign.followUpEnabled) return;
    if (originalEmail.followUpNumber >= campaign.maxFollowUps) {
      await prisma.email.update({
        where: { id: originalEmail.id },
        data: { nextFollowUpAt: null },
      });
      return;
    }

    const nextNum = originalEmail.followUpNumber + 1;
    const template = campaign.template;
    if (!template) return;

    const { subject, bodyHtml, bodyText } = TemplateEngine.renderEmail(template, contact, {}, nextNum);
    const followUpTypes = ['INITIAL', 'FOLLOW_UP_1', 'FOLLOW_UP_2', 'FOLLOW_UP_3'];

    const followUpEmail = await prisma.email.create({
      data: {
        subject, bodyHtml, bodyText,
        trackingId: uuidv4(),
        type: followUpTypes[nextNum] || 'FOLLOW_UP_3',
        followUpNumber: nextNum,
        campaignId: campaign.id,
        contactId: contact.id,
        nextFollowUpAt: nextNum < campaign.maxFollowUps
          ? new Date(Date.now() + campaign.followUpDays * 86400000)
          : null,
      },
    });

    const delay = Math.floor(Math.random() * 300000) + 60000;
    await emailQueue.add('send-email', { emailId: followUpEmail.id, campaignId: campaign.id, isFollowUp: true }, { delay, jobId: `followup-${followUpEmail.id}` });

    await prisma.email.update({ where: { id: originalEmail.id }, data: { nextFollowUpAt: null } });
    await prisma.emailEvent.create({ data: { emailId: followUpEmail.id, type: 'FOLLOW_UP_SCHEDULED', metadata: JSON.stringify({ originalEmailId: originalEmail.id, followUpNumber: nextNum }) } });

    logger.info(`Follow-up ${nextNum} scheduled`, { originalEmailId: originalEmail.id, followUpEmailId: followUpEmail.id });
    return followUpEmail;
  }

  static async cancelFollowUps(campaignId, contactId) {
    const updated = await prisma.email.updateMany({
      where: { campaignId, contactId, status: { in: ['PENDING', 'QUEUED'] }, followUpNumber: { gt: 0 } },
      data: { nextFollowUpAt: null },
    });
    await prisma.email.updateMany({
      where: { campaignId, contactId, nextFollowUpAt: { not: null } },
      data: { nextFollowUpAt: null },
    });
    return updated.count;
  }
}

module.exports = FollowUpEngine;
