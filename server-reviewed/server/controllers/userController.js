import sql from '../configs/db.js';
import { clerkClient } from '@clerk/express';

export const getUserCreations = async (req, res) => {
  try {
    const userId = req.userId || req.auth?.()?.userId;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const creations = await sql`
      SELECT * FROM creations 
      WHERE user_id = ${userId} 
      ORDER BY created_at DESC
    `;

    return res.json({ 
      success: true, 
      creations,
      plan: req.plan || 'free',
      free_usage: req.free_usage ?? 0
    });
  } catch (error) {
    console.error('Get User Creations Error:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getPublishedCreations = async (req, res) => {
  try {
    const creations = await sql`
      SELECT * FROM creations 
      WHERE publish = true 
      ORDER BY created_at DESC
    `;
    return res.json({ success: true, creations });
  } catch (error) {
    console.error('Get Published Creations Error:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleLikeCreation = async (req, res) => {
  try {
    const userId = req.userId || req.auth?.()?.userId;
    const { id } = req.body;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    if (!id || !Number.isInteger(Number(id))) {
      return res.status(400).json({ success: false, message: 'A valid creation id is required.' });
    }

    const userIdStr = userId.toString();

    const [updated] = await sql`
      UPDATE creations
      SET likes = CASE
        WHEN ${userIdStr} = ANY(likes) THEN array_remove(likes, ${userIdStr})
        ELSE array_append(likes, ${userIdStr})
      END
      WHERE id = ${id}
      RETURNING likes
    `;

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Creation not found' });
    }

    const message = updated.likes.includes(userIdStr) ? 'Creation liked' : 'Creation unliked';
    return res.json({ success: true, message });
  } catch (error) {
    console.error('Toggle Like Error:', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const upgradeUserPlan = async (req, res) => {
  const userId = req.userId || req.auth?.()?.userId;
  const { plan = 'premium' } = req.body;
  
  const normalizedPlan = ['premium', 'free'].includes(String(plan).trim().toLowerCase())
    ? String(plan).trim().toLowerCase()
    : 'premium';

  const logAttempt = async (status, source, reason = null) => {
    try {
      await sql`
        INSERT INTO subscription_events (user_id, plan, status, source, reason)
        VALUES (${userId || 'unknown'}, ${normalizedPlan}, ${status}, ${source}, ${reason})
      `;
    } catch (logErr) {
      console.warn(`[Subscription Audit Log Notice]: ${logErr.message}`);
    }
  };

  try {
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized: No active session' });
    }

    const webhookSecret = req.headers['x-billing-webhook-secret'];
    const isVerifiedWebhook = Boolean(process.env.BILLING_WEBHOOK_SECRET) && webhookSecret === process.env.BILLING_WEBHOOK_SECRET;
    const upgradeSource = isVerifiedWebhook ? 'billing_webhook' : 'client_upgrade';

    
    await clerkClient.users.updateUserMetadata(userId, {
      publicMetadata: {
        plan: normalizedPlan
      },
      privateMetadata: {
        plan: normalizedPlan,
        free_usage: 0 // Reset usage counter on upgrade
      }
    });

    // 2. Safe asynchronous audit log (never fails the response)
    await logAttempt('applied', upgradeSource);

    console.log(`🎉 [Subscription] User ${userId} updated to plan: ${normalizedPlan}`);

    return res.json({
      success: true,
      message: `Plan updated to ${normalizedPlan} successfully.`,
      plan: normalizedPlan
    });
  } catch (error) {
    console.error('Upgrade User Plan Error:', error.message);
    await logAttempt('error', 'exception', error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};