import { verifyToken } from '@clerk/backend';
import { clerkClient } from '@clerk/express';

export const auth = async (req, res, next) => {
  if (req.method === 'OPTIONS') {
    return next();
  }

  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Unauthorized: Missing authentication token.' });
    }

    const token = authHeader.split(' ')[1];

    if (!token || token === 'undefined' || token === 'null') {
      return res.status(401).json({ success: false, message: 'Unauthorized: Invalid session token.' });
    }

    const verifiedToken = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
      jwtKey: process.env.CLERK_JWT_KEY,
      clockSkewInMs: 60000
    });

    const userId = verifiedToken?.sub;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized: User session expired.' });
    }

    req.userId = userId;

    try {
      const user = await clerkClient.users.getUser(userId);

      // Check all possible metadata locations and normalize to lowercase
      const detectedPlan = 
        user?.publicMetadata?.plan || 
        user?.privateMetadata?.plan || 
        user?.unsafeMetadata?.plan || 
        'free';

      req.plan = String(detectedPlan).toLowerCase();
      req.free_usage = user?.privateMetadata?.free_usage ?? user?.publicMetadata?.free_usage ?? 0;

      console.log(`✅ [Auth] User ${userId} authenticated with plan: ${req.plan}`);
    } catch (err) {
      console.warn(`⚠️ [Auth] Failed to fetch user metadata for ${userId}: ${err.message}`);
      req.free_usage = 0;
      req.plan = 'free';
    }

    next();
  } catch (error) {
    console.error('❌ [Auth Error]:', error.message);
    return res.status(401).json({ success: false, message: `Unauthorized: ${error.message}` });
  }
};