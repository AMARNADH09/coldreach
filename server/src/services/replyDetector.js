const Imap = require('imap');
const { simpleParser } = require('mailparser');
const prisma = require('../config/database');
const TrackingService = require('./trackingService');
const FollowUpEngine = require('./followUpEngine');
const logger = require('../utils/logger');

class ReplyDetector {
  constructor() {
    this.imap = null;
    this.isConnected = false;
  }

  connect() {
    return new Promise((resolve, reject) => {
      // Don't connect if no credentials
      if (!process.env.IMAP_USER || !process.env.IMAP_PASS ||
          process.env.IMAP_USER === 'your_email@gmail.com') {
        reject(new Error('IMAP credentials not configured'));
        return;
      }

      this.imap = new Imap({
        user: process.env.IMAP_USER,
        password: process.env.IMAP_PASS,
        host: process.env.IMAP_HOST || 'imap.gmail.com',
        port: parseInt(process.env.IMAP_PORT || '993'),
        tls: true,
        tlsOptions: { rejectUnauthorized: false },
        connTimeout: 10000,
        authTimeout: 10000,
      });

      this.imap.once('ready', () => {
        this.isConnected = true;
        logger.info('📬 IMAP connected for reply detection');
        resolve();
      });

      this.imap.once('error', (err) => {
        logger.error('IMAP error:', { error: err.message });
        this.isConnected = false;
        reject(err);
      });

      this.imap.once('end', () => {
        this.isConnected = false;
      });

      this.imap.connect();
    });
  }

  async checkReplies() {
    try {
      if (!this.isConnected) await this.connect();

      return new Promise((resolve, reject) => {
        this.imap.openBox('INBOX', false, (err, box) => {
          if (err) { reject(err); return; }

          // Search for recent messages from last 7 days
          const since = new Date();
          since.setDate(since.getDate() - 7);

          this.imap.search([['SINCE', since]], (err, results) => {
            if (err) { reject(err); return; }
            if (!results || results.length === 0) {
              logger.info('No recent emails found in inbox');
              resolve(0);
              return;
            }

            logger.info(`Found ${results.length} recent emails to check for replies`);

            let processed = 0;
            let pending = 0;
            const f = this.imap.fetch(results, { bodies: '', markSeen: false });

            f.on('message', (msg) => {
              pending++;
              msg.on('body', (stream) => {
                simpleParser(stream, async (err, parsed) => {
                  pending--;
                  if (err) {
                    if (pending === 0) resolve(processed);
                    return;
                  }
                  try {
                    const matched = await this.matchReply(parsed);
                    if (matched) processed++;
                  } catch (e) {
                    logger.error('Error processing reply:', { error: e.message });
                  }
                  if (pending === 0) resolve(processed);
                });
              });
            });

            f.once('end', () => {
              // If no messages had body events, resolve
              if (pending === 0) resolve(processed);
            });
            f.once('error', (err) => {
              logger.error('Fetch error:', { error: err.message });
              resolve(processed);
            });
          });
        });
      });
    } catch (error) {
      logger.error('Error checking replies:', { error: error.message });
      return 0;
    }
  }

  async matchReply(parsed) {
    try {
      const fromEmail = parsed.from?.value?.[0]?.address?.toLowerCase();
      const inReplyTo = parsed.inReplyTo;
      const references = parsed.references;
      const subject = parsed.subject || '';
      const date = parsed.date;

      if (!fromEmail) return false;

      // Skip emails from ourselves
      const myEmail = (process.env.SMTP_FROM_EMAIL || '').toLowerCase();
      if (fromEmail === myEmail) return false;

      logger.debug(`Checking email from: ${fromEmail}, subject: ${subject}`);

      // Method 1: Match by In-Reply-To header (most reliable)
      if (inReplyTo) {
        const cleanId = inReplyTo.replace(/[<>]/g, '');
        const email = await prisma.email.findFirst({
          where: { messageId: { contains: cleanId } },
          include: { contact: true },
        });
        if (email && email.status !== 'REPLIED') {
          await TrackingService.recordReply(email.id, {
            from: fromEmail, subject, matchMethod: 'inReplyTo', date: date?.toISOString()
          });
          await FollowUpEngine.cancelFollowUps(email.campaignId, email.contactId);
          logger.info(`💬 Reply matched via In-Reply-To from ${fromEmail}`);
          return true;
        }
      }

      // Method 2: Match by References header
      if (references) {
        const refs = Array.isArray(references) ? references : [references];
        for (const ref of refs) {
          const cleanRef = ref.replace(/[<>]/g, '');
          const email = await prisma.email.findFirst({
            where: { messageId: { contains: cleanRef } },
            include: { contact: true },
          });
          if (email && email.status !== 'REPLIED') {
            await TrackingService.recordReply(email.id, {
              from: fromEmail, subject, matchMethod: 'references', date: date?.toISOString()
            });
            await FollowUpEngine.cancelFollowUps(email.campaignId, email.contactId);
            logger.info(`💬 Reply matched via References from ${fromEmail}`);
            return true;
          }
        }
      }

      // Method 3: Match by sender email address
      const contacts = await prisma.contact.findMany({
        where: { email: fromEmail },
      });

      for (const contact of contacts) {
        const sentEmail = await prisma.email.findFirst({
          where: {
            contactId: contact.id,
            sentAt: { not: null },
            status: { not: 'REPLIED' },
          },
          orderBy: { sentAt: 'desc' },
        });
        if (sentEmail) {
          // Extra check: is this reply after we sent the email?
          if (!date || !sentEmail.sentAt || date >= sentEmail.sentAt) {
            await TrackingService.recordReply(sentEmail.id, {
              from: fromEmail, subject, matchMethod: 'senderMatch', date: date?.toISOString()
            });
            await FollowUpEngine.cancelFollowUps(sentEmail.campaignId, sentEmail.contactId);
            logger.info(`💬 Reply matched via sender from ${fromEmail}`);
            return true;
          }
        }
      }

      return false;
    } catch (error) {
      logger.error('Error matching reply:', { error: error.message });
      return false;
    }
  }

  disconnect() {
    try {
      if (this.imap && this.isConnected) {
        this.imap.end();
        this.isConnected = false;
      }
    } catch (e) {
      // ignore disconnect errors
    }
  }
}

module.exports = ReplyDetector;
