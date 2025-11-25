/**
 * Authentication Middleware for Stream Microblog
 * 
 * This middleware handles token validation and user authentication
 * for protected routes.
 */

/**
 * Validates an application session token
 * This is a stub implementation - replace with your actual token validation logic
 * 
 * @param {string} token - The bearer token to validate
 * @returns {Promise<object|null>} - Returns user data if valid, null otherwise
 */
async function validateAppSession(token) {
  // Stub implementation
  // In production, you would:
  // 1. Verify the JWT signature
  // 2. Check token expiration
  // 3. Validate against your user database
  // 4. Return user data or null
  
  if (!token) {
    return null;
  }

  // For demo purposes, we'll accept tokens in format: "user_<userId>"
  // In production, use proper JWT validation
  if (token.startsWith('user_')) {
    const userId = token.replace('user_', '');
    return {
      userId,
      isValid: true,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    };
  }

  // For demo, also accept simple userId tokens
  if (token.length > 0 && !token.includes(' ')) {
    return {
      userId: token,
      isValid: true,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
    };
  }

  return null;
}

/**
 * Express middleware for authentication
 * Reads Authorization header and validates the bearer token
 * 
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 * @param {function} next - Express next function
 */
async function authMiddleware(req, res, next) {
  try {
    // Get authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        error: 'Authorization header is required',
        code: 'MISSING_AUTH_HEADER'
      });
    }

    // Check for Bearer token format
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Invalid authorization format. Use: Bearer <token>',
        code: 'INVALID_AUTH_FORMAT'
      });
    }

    // Extract token
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    if (!token || token.trim() === '') {
      return res.status(401).json({
        error: 'Token is required',
        code: 'MISSING_TOKEN'
      });
    }

    // Validate token
    const session = await validateAppSession(token);

    if (!session || !session.isValid) {
      return res.status(401).json({
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    }

    // Check token expiration
    if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
      return res.status(401).json({
        error: 'Token has expired',
        code: 'TOKEN_EXPIRED'
      });
    }

    // Attach user info to request
    req.userId = session.userId;
    req.session = session;

    // Continue to next middleware/route
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      error: 'Authentication failed',
      code: 'AUTH_ERROR'
    });
  }
}

/**
 * Optional authentication middleware
 * Attaches user info if token is present, but doesn't require it
 * 
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 * @param {function} next - Express next function
 */
async function optionalAuthMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const session = await validateAppSession(token);

      if (session && session.isValid) {
        req.userId = session.userId;
        req.session = session;
      }
    }

    next();
  } catch (error) {
    // Don't fail on optional auth errors, just continue
    console.warn('Optional auth warning:', error.message);
    next();
  }
}

/**
 * Middleware to check if user owns a resource
 * Use after authMiddleware
 * 
 * @param {function} getResourceUserId - Function to extract resource owner ID from request
 * @returns {function} Express middleware function
 */
function requireOwnership(getResourceUserId) {
  return (req, res, next) => {
    const resourceUserId = getResourceUserId(req);
    
    if (!req.userId) {
      return res.status(401).json({
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }

    if (req.userId !== resourceUserId) {
      return res.status(403).json({
        error: 'You do not have permission to access this resource',
        code: 'FORBIDDEN'
      });
    }

    next();
  };
}

/**
 * Rate limiting helper (simple in-memory implementation)
 * For production, use Redis or similar
 */
const rateLimitStore = new Map();

function rateLimit(options = {}) {
  const {
    windowMs = 60 * 1000, // 1 minute
    maxRequests = 100,
    keyGenerator = (req) => req.ip || req.userId || 'anonymous'
  } = options;

  return (req, res, next) => {
    const key = keyGenerator(req);
    const now = Date.now();
    
    // Get or create rate limit entry
    let entry = rateLimitStore.get(key);
    
    if (!entry || now - entry.windowStart > windowMs) {
      entry = {
        windowStart: now,
        count: 0
      };
    }

    entry.count++;
    rateLimitStore.set(key, entry);

    // Check if over limit
    if (entry.count > maxRequests) {
      return res.status(429).json({
        error: 'Too many requests, please try again later',
        code: 'RATE_LIMITED',
        retryAfter: Math.ceil((entry.windowStart + windowMs - now) / 1000)
      });
    }

    // Add rate limit headers
    res.set({
      'X-RateLimit-Limit': maxRequests,
      'X-RateLimit-Remaining': Math.max(0, maxRequests - entry.count),
      'X-RateLimit-Reset': Math.ceil((entry.windowStart + windowMs) / 1000)
    });

    next();
  };
}

// Clean up old rate limit entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now - entry.windowStart > 5 * 60 * 1000) { // 5 minutes
      rateLimitStore.delete(key);
    }
  }
}, 60 * 1000); // Every minute

module.exports = {
  authMiddleware,
  optionalAuthMiddleware,
  requireOwnership,
  validateAppSession,
  rateLimit
};
