const prisma = require('../config/database');
const logger = require('../utils/logger');

/**
 * Tracking Service — Handles email open tracking via pixel
 */
class TrackingService {
  /**
   * Record an email open event
   * @param {string} trackingId - The unique tracking ID from the pixel URL
   */
  static async recordOpen(trackingId) {
    try {
      const email = await prisma.email.findUnique({
        where: { trackingId },
      });

      if (!email) {
        logger.warn('Tracking pixel hit for unknown ID:', { trackingId });
        return null;
      }

      // Only update if not already opened
      if (!email.openedAt) {
        await prisma.email.update({
          where: { id: email.id },
          data: {
            status: email.status === 'REPLIED' ? 'REPLIED' : 'OPENED',
            openedAt: new Date(),
          },
        });

        await prisma.emailEvent.create({
          data: {
            emailId: email.id,
            type: 'OPENED',
            metadata: JSON.stringify({
              firstOpen: true,
              timestamp: new Date().toISOString(),
            }),
          },
        });

        logger.info('📖 Email opened', {
          emailId: email.id,
          trackingId,
        });
      } else {
        // Log subsequent opens
        await prisma.emailEvent.create({
          data: {
            emailId: email.id,
            type: 'OPENED',
            metadata: JSON.stringify({
              firstOpen: false,
              reopenCount: await prisma.emailEvent.count({
                where: { emailId: email.id, type: 'OPENED' },
              }),
            }),
          },
        });
      }

      return email;
    } catch (error) {
      logger.error('Error recording open:', { trackingId, error: error.message });
      return null;
    }
  }

  /**
   * Record a reply
   */
  static async recordReply(emailId, metadata = {}) {
    try {
      const email = await prisma.email.update({
        where: { id: emailId },
        data: {
          status: 'REPLIED',
          repliedAt: new Date(),
          nextFollowUpAt: null, // Cancel follow-ups
        },
      });

      await prisma.emailEvent.create({
        data: {
          emailId: email.id,
          type: 'REPLIED',
          metadata: JSON.stringify(metadata),
        },
      });

      // Cancel follow-ups for all emails in same campaign to same contact
      await prisma.email.updateMany({
        where: {
          campaignId: email.campaignId,
          contactId: email.contactId,
          id: { not: email.id },
          status: { in: ['PENDING', 'QUEUED'] },
        },
        data: {
          status: 'PENDING',
          nextFollowUpAt: null,
        },
      });

      logger.info('💬 Reply recorded', { emailId });
      return email;
    } catch (error) {
      logger.error('Error recording reply:', { emailId, error: error.message });
      throw error;
    }
  }

  /**
   * Get 1x1 transparent tracking pixel
   */
  static getTrackingPixel() {
    // 1x1 transparent GIF
    return Buffer.from(
      'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
      'base64'
    );
  }

  /**
   * Get analytics for a campaign
   */
  static async getCampaignAnalytics(campaignId) {
    const emails = await prisma.email.findMany({
      where: { campaignId },
      select: {
        status: true,
        type: true,
        sentAt: true,
        openedAt: true,
        repliedAt: true,
        followUpNumber: true,
      },
    });

    const total = emails.length;
    const sent = emails.filter((e) => e.sentAt).length;
    const opened = emails.filter((e) => e.openedAt).length;
    const replied = emails.filter((e) => e.repliedAt).length;
    const initial = emails.filter((e) => e.followUpNumber === 0).length;
    const followUps = emails.filter((e) => e.followUpNumber > 0).length;
    const followUpReplies = emails.filter((e) => e.followUpNumber > 0 && e.repliedAt).length;

    return {
      total,
      sent,
      opened,
      replied,
      initial,
      followUps,
      openRate: sent > 0 ? ((opened / sent) * 100).toFixed(1) : 0,
      replyRate: sent > 0 ? ((replied / sent) * 100).toFixed(1) : 0,
      followUpSuccessRate: followUps > 0 ? ((followUpReplies / followUps) * 100).toFixed(1) : 0,
      statusBreakdown: {
        PENDING: emails.filter((e) => e.status === 'PENDING').length,
        QUEUED: emails.filter((e) => e.status === 'QUEUED').length,
        SENDING: emails.filter((e) => e.status === 'SENDING').length,
        SENT: emails.filter((e) => e.status === 'SENT').length,
        DELIVERED: emails.filter((e) => e.status === 'DELIVERED').length,
        OPENED: emails.filter((e) => e.status === 'OPENED').length,
        REPLIED: emails.filter((e) => e.status === 'REPLIED').length,
        BOUNCED: emails.filter((e) => e.status === 'BOUNCED').length,
        FAILED: emails.filter((e) => e.status === 'FAILED').length,
      },
    };
  }

  /**
   * Get overall system analytics
   */
  static async getOverallAnalytics(userId) {
    const campaigns = await prisma.campaign.findMany({
      where: { userId },
      include: {
        _count: {
          select: { emails: true },
        },
      },
    });

    const allEmails = await prisma.email.findMany({
      where: {
        campaign: { userId },
      },
      select: {
        status: true,
        sentAt: true,
        openedAt: true,
        repliedAt: true,
        followUpNumber: true,
        createdAt: true,
      },
    });

    const total = allEmails.length;
    const sent = allEmails.filter((e) => e.sentAt).length;
    const opened = allEmails.filter((e) => e.openedAt).length;
    const replied = allEmails.filter((e) => e.repliedAt).length;

    // Daily send data (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailySends = {};
    allEmails
      .filter((e) => e.sentAt && e.sentAt >= thirtyDaysAgo)
      .forEach((e) => {
        const day = e.sentAt.toISOString().split('T')[0];
        dailySends[day] = (dailySends[day] || 0) + 1;
      });

    return {
      totalCampaigns: campaigns.length,
      activeCampaigns: campaigns.filter((c) => c.status === 'RUNNING').length,
      totalEmails: total,
      totalSent: sent,
      totalOpened: opened,
      totalReplied: replied,
      openRate: sent > 0 ? ((opened / sent) * 100).toFixed(1) : '0.0',
      replyRate: sent > 0 ? ((replied / sent) * 100).toFixed(1) : '0.0',
      dailySends,
    };
  }
}

module.exports = TrackingService;
