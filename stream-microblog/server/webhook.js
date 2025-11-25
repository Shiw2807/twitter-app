/**
 * Stream Webhook Handler
 * 
 * Handles webhook events from Stream for moderation and other purposes.
 * Configure your webhook URL in the Stream Dashboard:
 * https://dashboard.getstream.io/
 */

/**
 * Webhook event types from Stream
 */
const WEBHOOK_EVENTS = {
  // Activity events
  ACTIVITY_CREATED: 'activity.created',
  ACTIVITY_UPDATED: 'activity.updated',
  ACTIVITY_DELETED: 'activity.deleted',
  
  // Reaction events
  REACTION_CREATED: 'reaction.created',
  REACTION_UPDATED: 'reaction.updated',
  REACTION_DELETED: 'reaction.deleted',
  
  // Follow events
  FOLLOW_CREATED: 'follow.created',
  FOLLOW_DELETED: 'follow.deleted',
  
  // Moderation events
  FLAG_CREATED: 'flag.created',
  FLAG_REVIEWED: 'flag.reviewed',
  
  // User events
  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_DELETED: 'user.deleted'
};

/**
 * Moderation action types
 */
const MODERATION_ACTIONS = {
  APPROVE: 'approve',
  REJECT: 'reject',
  FLAG: 'flag',
  SHADOW_BAN: 'shadow_ban',
  BAN: 'ban'
};

/**
 * Process activity created event
 */
function handleActivityCreated(payload, logger) {
  const { activity, feed } = payload;
  
  logger.info('Activity created webhook received', {
    activityId: activity?.id,
    actor: activity?.actor,
    verb: activity?.verb,
    feed: feed
  });

  // Example: Auto-moderate content
  if (activity?.text) {
    const flaggedWords = ['spam', 'inappropriate']; // Add your flagged words
    const containsFlaggedContent = flaggedWords.some(word => 
      activity.text.toLowerCase().includes(word)
    );

    if (containsFlaggedContent) {
      logger.warn('Flagged content detected', {
        activityId: activity.id,
        reason: 'Contains flagged words'
      });
      // In production, you might want to:
      // - Flag the activity for review
      // - Notify moderators
      // - Auto-remove the activity
    }
  }
}

/**
 * Process reaction created event
 */
function handleReactionCreated(payload, logger) {
  const { reaction, activity } = payload;
  
  logger.info('Reaction created webhook received', {
    reactionId: reaction?.id,
    kind: reaction?.kind,
    activityId: activity?.id,
    userId: reaction?.user_id
  });

  // Example: Track engagement metrics
  // You could store this in your analytics system
}

/**
 * Process follow event
 */
function handleFollowCreated(payload, logger) {
  const { source, target } = payload;
  
  logger.info('Follow created webhook received', {
    source: source,
    target: target
  });

  // Example: Send notification to followed user
  // You could trigger a push notification here
}

/**
 * Process flag/moderation event
 */
function handleFlagCreated(payload, logger) {
  const { flag, activity, user } = payload;
  
  logger.warn('Content flagged for moderation', {
    flagId: flag?.id,
    reason: flag?.reason,
    activityId: activity?.id,
    reportedBy: user?.id
  });

  // Example: Notify moderators
  // In production, you might want to:
  // - Send email to moderation team
  // - Add to moderation queue
  // - Auto-hide content pending review
}

/**
 * Process user events
 */
function handleUserEvent(eventType, payload, logger) {
  const { user } = payload;
  
  logger.info(`User event: ${eventType}`, {
    userId: user?.id,
    eventType
  });

  // Example: Sync user data with your database
}

/**
 * Main webhook handler
 * 
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 * @param {object} logger - Logger instance
 */
function handleStreamWebhook(req, res, logger) {
  try {
    const payload = req.body;
    
    // Validate webhook payload
    if (!payload) {
      logger.warn('Empty webhook payload received');
      return res.status(400).json({ error: 'Empty payload' });
    }

    // Log incoming webhook
    logger.info('Webhook received', {
      type: payload.type || 'unknown',
      timestamp: new Date().toISOString()
    });

    // Route to appropriate handler based on event type
    const eventType = payload.type;

    switch (eventType) {
      case WEBHOOK_EVENTS.ACTIVITY_CREATED:
        handleActivityCreated(payload, logger);
        break;

      case WEBHOOK_EVENTS.ACTIVITY_UPDATED:
        logger.info('Activity updated', { activityId: payload.activity?.id });
        break;

      case WEBHOOK_EVENTS.ACTIVITY_DELETED:
        logger.info('Activity deleted', { activityId: payload.activity?.id });
        break;

      case WEBHOOK_EVENTS.REACTION_CREATED:
        handleReactionCreated(payload, logger);
        break;

      case WEBHOOK_EVENTS.REACTION_DELETED:
        logger.info('Reaction deleted', { reactionId: payload.reaction?.id });
        break;

      case WEBHOOK_EVENTS.FOLLOW_CREATED:
        handleFollowCreated(payload, logger);
        break;

      case WEBHOOK_EVENTS.FOLLOW_DELETED:
        logger.info('Unfollow event', { 
          source: payload.source, 
          target: payload.target 
        });
        break;

      case WEBHOOK_EVENTS.FLAG_CREATED:
        handleFlagCreated(payload, logger);
        break;

      case WEBHOOK_EVENTS.FLAG_REVIEWED:
        logger.info('Flag reviewed', { 
          flagId: payload.flag?.id,
          decision: payload.decision 
        });
        break;

      case WEBHOOK_EVENTS.USER_CREATED:
      case WEBHOOK_EVENTS.USER_UPDATED:
      case WEBHOOK_EVENTS.USER_DELETED:
        handleUserEvent(eventType, payload, logger);
        break;

      default:
        logger.info('Unhandled webhook event type', { eventType });
    }

    // Always respond with 200 to acknowledge receipt
    res.status(200).json({ 
      received: true,
      type: eventType,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    logger.error('Webhook processing error', error);
    
    // Still return 200 to prevent retries for processing errors
    // Return 500 only for critical failures
    res.status(200).json({ 
      received: true,
      error: 'Processing error',
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Verify webhook signature (for production use)
 * Stream signs webhooks with your API secret
 * 
 * @param {string} signature - X-Signature header from Stream
 * @param {string} body - Raw request body
 * @param {string} secret - Your Stream API secret
 * @returns {boolean} - Whether signature is valid
 */
function verifyWebhookSignature(signature, body, secret) {
  const crypto = require('crypto');
  
  if (!signature || !body || !secret) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

/**
 * Middleware to verify Stream webhook signatures
 */
function webhookSignatureMiddleware(secret) {
  return (req, res, next) => {
    const signature = req.headers['x-signature'];
    const rawBody = JSON.stringify(req.body);

    if (!verifyWebhookSignature(signature, rawBody, secret)) {
      console.warn('Invalid webhook signature');
      return res.status(401).json({ error: 'Invalid signature' });
    }

    next();
  };
}

module.exports = {
  handleStreamWebhook,
  verifyWebhookSignature,
  webhookSignatureMiddleware,
  WEBHOOK_EVENTS,
  MODERATION_ACTIONS
};
