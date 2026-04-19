const { createTransporter } = require('../config/email');
const prisma = require('../config/database');
const logger = require('../utils/logger');
const TemplateEngine = require('./templateEngine');
const { v4: uuidv4 } = require('uuid');

let transporter = null;

/**
 * Get or create email transporter
 */
function getTransporter() {
  if (!transporter) {
    transporter = createTransporter();
  }
  return transporter;
}

/**
 * Send a single email
 * @param {object} emailRecord - Email record from database
 * @returns {object} Send result
 */
async function sendEmail(emailRecord) {
  const transport = getTransporter();

  try {
    // Update status to SENDING
    await prisma.email.update({
      where: { id: emailRecord.id },
      data: { status: 'SENDING' },
    });

    await prisma.emailEvent.create({
      data: {
        emailId: emailRecord.id,
        type: 'SENDING',
      },
    });

    // Add tracking pixel to HTML body
    const backendUrl = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`;
    const trackingPixelUrl = `${backendUrl}/api/track/open/${emailRecord.trackingId}`;
    const bodyWithTracking = emailRecord.bodyHtml +
      `<img src="${trackingPixelUrl}" width="1" height="1" style="display:none" alt="" />`;

    // Compose email
    const mailOptions = {
      from: `"${process.env.SMTP_FROM_NAME || 'Your Name'}" <${process.env.SMTP_FROM_EMAIL}>`,
      to: emailRecord.contact?.email || emailRecord.to,
      subject: emailRecord.subject,
      html: bodyWithTracking,
      text: emailRecord.bodyText,
      headers: {
        'X-Tracking-Id': emailRecord.trackingId,
        'X-Campaign-Id': emailRecord.campaignId,
      },
    };

    // Send email
    const info = await transport.sendMail(mailOptions);

    // Update record with success
    const now = new Date();
    await prisma.email.update({
      where: { id: emailRecord.id },
      data: {
        status: 'SENT',
        messageId: info.messageId,
        sentAt: now,
      },
    });

    await prisma.emailEvent.create({
      data: {
        emailId: emailRecord.id,
        type: 'SENT',
        metadata: JSON.stringify({
          messageId: info.messageId,
          response: info.response,
        }),
      },
    });

    logger.info(`📧 Email sent successfully`, {
      emailId: emailRecord.id,
      to: mailOptions.to,
      messageId: info.messageId,
    });

    return { success: true, messageId: info.messageId };
  } catch (error) {
    // Update record with failure
    await prisma.email.update({
      where: { id: emailRecord.id },
      data: {
        status: 'FAILED',
        errorMessage: error.message,
        retryCount: { increment: 1 },
      },
    });

    await prisma.emailEvent.create({
      data: {
        emailId: emailRecord.id,
        type: 'FAILED',
        metadata: JSON.stringify({ error: error.message }),
      },
    });

    logger.error(`❌ Email send failed`, {
      emailId: emailRecord.id,
      error: error.message,
    });

    throw error;
  }
}

/**
 * Queue emails for a campaign
 * @param {string} campaignId - Campaign ID
 */
async function queueCampaignEmails(campaignId) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      template: true,
      emails: {
        where: { status: 'PENDING' },
        include: { contact: true },
      },
    },
  });

  if (!campaign) {
    throw new Error('Campaign not found');
  }

  if (!campaign.template) {
    throw new Error('Campaign has no template assigned');
  }

  const { emailQueue } = require('../config/redis');
  const delayMin = (campaign.delayMinSeconds || 30) * 1000;
  const delayMax = (campaign.delayMaxSeconds || 90) * 1000;

  let delay = 0;

  for (const email of campaign.emails) {
    // Add random delay between emails
    delay += Math.floor(Math.random() * (delayMax - delayMin) + delayMin);

    await emailQueue.add(
      'send-email',
      {
        emailId: email.id,
        campaignId: campaign.id,
      },
      {
        delay,
        jobId: `email-${email.id}`,
        attempts: 3,
        backoff: { type: 'exponential', delay: 60000 },
      }
    );

    // Update email status to QUEUED
    await prisma.email.update({
      where: { id: email.id },
      data: {
        status: 'QUEUED',
        scheduledAt: new Date(Date.now() + delay),
      },
    });

    await prisma.emailEvent.create({
      data: {
        emailId: email.id,
        type: 'QUEUED',
        metadata: JSON.stringify({ scheduledDelay: delay }),
      },
    });
  }

  // Update campaign status
  await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: 'RUNNING',
      startedAt: new Date(),
    },
  });

  logger.info(`📬 Queued ${campaign.emails.length} emails for campaign ${campaignId}`);

  return { queued: campaign.emails.length, estimatedDuration: delay };
}

/**
 * Create email records for a campaign from its contacts
 */
async function createCampaignEmails(campaignId, contactIds, customVars = {}) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: { template: true },
  });

  if (!campaign || !campaign.template) {
    throw new Error('Campaign or template not found');
  }

  const contacts = await prisma.contact.findMany({
    where: { id: { in: contactIds } },
  });

  const emails = [];

  for (const contact of contacts) {
    // Render email content
    let { subject, bodyHtml, bodyText } = TemplateEngine.renderEmail(
      campaign.template,
      contact,
      customVars
    );

    // Add slight variation for anti-spam
    bodyText = TemplateEngine.addVariation(bodyText);

    const trackingId = uuidv4();

    const email = await prisma.email.create({
      data: {
        subject,
        bodyHtml,
        bodyText,
        trackingId,
        type: 'INITIAL',
        followUpNumber: 0,
        campaignId: campaign.id,
        contactId: contact.id,
        nextFollowUpAt: campaign.followUpEnabled
          ? new Date(Date.now() + campaign.followUpDays * 24 * 60 * 60 * 1000)
          : null,
      },
    });

    emails.push(email);
  }

  logger.info(`Created ${emails.length} email records for campaign ${campaignId}`);
  return emails;
}

module.exports = {
  sendEmail,
  queueCampaignEmails,
  createCampaignEmails,
  getTransporter,
};
