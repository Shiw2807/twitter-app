require('dotenv').config();
const express = require('express');
const cors = require('cors');
const stream = require('getstream');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Environment variables
const STREAM_API_KEY = process.env.STREAM_API_KEY;
const STREAM_API_SECRET = process.env.STREAM_API_SECRET;
const STREAM_APP_ID = process.env.STREAM_APP_ID;
const PORT = process.env.PORT || 5000;

console.log('Starting server with config:', {
  apiKey: STREAM_API_KEY ? `${STREAM_API_KEY.substring(0, 4)}...` : 'NOT SET',
  appId: STREAM_APP_ID || 'NOT SET',
  port: PORT
});

// Initialize Stream Feeds client
let feedClient;
try {
  feedClient = stream.connect(STREAM_API_KEY, STREAM_API_SECRET, STREAM_APP_ID);
  console.log('Stream Feeds client initialized successfully');
} catch (error) {
  console.error('Failed to initialize Stream client:', error.message);
}

// ============================================
// HELPER FUNCTIONS
// ============================================

async function ensureUser(userId, userData = {}) {
  const defaultData = {
    name: userId.charAt(0).toUpperCase() + userId.slice(1),
    profileImage: `https://ui-avatars.com/api/?name=${userId}&background=random`,
    ...userData
  };

  try {
    const feedUser = feedClient.user(userId);
    await feedUser.getOrCreate(defaultData);
    console.log('User ensured:', userId);
    return { userId, ...defaultData };
  } catch (error) {
    console.error('Failed to ensure user:', userId, error.message);
    throw error;
  }
}

// ============================================
// ROUTES
// ============================================

// Health check
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Stream Microblog API is running',
    timestamp: new Date().toISOString(),
    config: {
      apiKeySet: !!STREAM_API_KEY,
      appIdSet: !!STREAM_APP_ID
    }
  });
});

// Create session and return Stream token
app.post('/session', async (req, res) => {
  console.log('POST /session - Request body:', req.body);
  
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    if (!STREAM_API_KEY || !STREAM_API_SECRET || !STREAM_APP_ID) {
      console.error('Stream credentials not configured');
      return res.status(500).json({ error: 'Server not configured properly - missing Stream credentials' });
    }

    // Ensure user exists in Stream
    await ensureUser(userId);

    // Generate Stream token
    const token = feedClient.createUserToken(userId);
    
    console.log('Session created for:', userId);

    res.json({
      token,
      apiKey: STREAM_API_KEY,
      appId: STREAM_APP_ID,
      userId
    });
  } catch (error) {
    console.error('Failed to create session:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to create session', details: error.message });
  }
});

// Create a post
app.post('/post', async (req, res) => {
  console.log('POST /post - Request body:', req.body);
  
  try {
    const { userId, text } = req.body;

    if (!userId || !text) {
      return res.status(400).json({ error: 'userId and text are required' });
    }

    // Ensure user exists
    await ensureUser(userId);

    // Get user's feed
    const userFeed = feedClient.feed('user', userId);

    // Create activity
    const activity = {
      actor: userId,
      verb: 'post',
      object: text,
      text: text,
      time: new Date().toISOString()
    };

    const response = await userFeed.addActivity(activity);
    console.log('Post created:', response.id);

    res.json({
      success: true,
      activity: response
    });
  } catch (error) {
    console.error('Failed to create post:', error.message);
    res.status(500).json({ error: 'Failed to create post', details: error.message });
  }
});

// Follow a user
app.post('/follow', async (req, res) => {
  console.log('POST /follow - Request body:', req.body);
  
  try {
    const { userId, targetUserId } = req.body;

    if (!userId || !targetUserId) {
      return res.status(400).json({ error: 'userId and targetUserId are required' });
    }

    if (userId === targetUserId) {
      return res.status(400).json({ error: 'Cannot follow yourself' });
    }

    // Ensure both users exist
    await ensureUser(userId);
    await ensureUser(targetUserId);

    // User's timeline follows target's user feed
    const timelineFeed = feedClient.feed('timeline', userId);
    await timelineFeed.follow('user', targetUserId);

    console.log('Follow created:', userId, '->', targetUserId);

    res.json({
      success: true,
      message: `${userId} is now following ${targetUserId}`
    });
  } catch (error) {
    console.error('Failed to follow user:', error.message);
    res.status(500).json({ error: 'Failed to follow user', details: error.message });
  }
});

// Unfollow a user
app.post('/unfollow', async (req, res) => {
  console.log('POST /unfollow - Request body:', req.body);
  
  try {
    const { userId, targetUserId } = req.body;

    if (!userId || !targetUserId) {
      return res.status(400).json({ error: 'userId and targetUserId are required' });
    }

    const timelineFeed = feedClient.feed('timeline', userId);
    await timelineFeed.unfollow('user', targetUserId);

    console.log('Unfollow:', userId, '-X->', targetUserId);

    res.json({
      success: true,
      message: `${userId} has unfollowed ${targetUserId}`
    });
  } catch (error) {
    console.error('Failed to unfollow user:', error.message);
    res.status(500).json({ error: 'Failed to unfollow user', details: error.message });
  }
});

// Get user's timeline (posts from people they follow + their own posts)
app.get('/timeline/:userId', async (req, res) => {
  console.log('GET /timeline/:userId -', req.params.userId);
  
  try {
    const { userId } = req.params;
    const { limit = 25, offset = 0 } = req.query;

    // Ensure user exists
    await ensureUser(userId);

    // Get timeline feed (posts from followed users)
    const timelineFeed = feedClient.feed('timeline', userId);
    const timelineActivities = await timelineFeed.get({
      limit: parseInt(limit),
      offset: parseInt(offset),
      withRecentReactions: true,
      withReactionCounts: true
    });

    // Also get user's own posts
    const userFeed = feedClient.feed('user', userId);
    const userActivities = await userFeed.get({
      limit: parseInt(limit),
      offset: parseInt(offset),
      withRecentReactions: true,
      withReactionCounts: true
    });

    // Combine and sort by time
    const allActivities = [...(timelineActivities.results || []), ...(userActivities.results || [])];
    
    // Remove duplicates and sort by time
    const uniqueActivities = allActivities.reduce((acc, activity) => {
      if (!acc.find(a => a.id === activity.id)) {
        acc.push(activity);
      }
      return acc;
    }, []);
    
    uniqueActivities.sort((a, b) => new Date(b.time) - new Date(a.time));

    console.log('Timeline fetched:', uniqueActivities.length, 'activities');

    res.json({
      results: uniqueActivities.slice(0, parseInt(limit)),
      next: '',
      duration: '0ms'
    });
  } catch (error) {
    console.error('Failed to get timeline:', error.message);
    res.status(500).json({ error: 'Failed to get timeline', details: error.message });
  }
});

// Get user's own posts
app.get('/posts/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 25, offset = 0 } = req.query;

    const userFeed = feedClient.feed('user', userId);
    const activities = await userFeed.get({
      limit: parseInt(limit),
      offset: parseInt(offset),
      withRecentReactions: true,
      withReactionCounts: true
    });

    res.json(activities);
  } catch (error) {
    console.error('Failed to get user posts:', error.message);
    res.status(500).json({ error: 'Failed to get user posts', details: error.message });
  }
});

// Add reaction
app.post('/reaction', async (req, res) => {
  try {
    const { userId, activityId, kind, data } = req.body;

    if (!userId || !activityId || !kind) {
      return res.status(400).json({ error: 'userId, activityId, and kind are required' });
    }

    const reaction = await feedClient.reactions.add(kind, activityId, data || {}, { userId });

    res.json({
      success: true,
      reaction
    });
  } catch (error) {
    console.error('Failed to add reaction:', error.message);
    res.status(500).json({ error: 'Failed to add reaction', details: error.message });
  }
});

// Remove reaction
app.delete('/reaction/:reactionId', async (req, res) => {
  try {
    const { reactionId } = req.params;

    if (!reactionId) {
      return res.status(400).json({ error: 'reactionId is required' });
    }

    await feedClient.reactions.delete(reactionId);

    res.json({
      success: true,
      message: 'Reaction removed'
    });
  } catch (error) {
    console.error('Failed to remove reaction:', error.message);
    res.status(500).json({ error: 'Failed to remove reaction', details: error.message });
  }
});

// Seed demo users
app.post('/seed', async (req, res) => {
  console.log('POST /seed - Seeding demo users');
  
  try {
    // Create Alice
    await ensureUser('alice', {
      name: 'Alice',
      bio: 'Hello, I am Alice!',
      profileImage: 'https://ui-avatars.com/api/?name=Alice&background=FF6B6B&color=fff'
    });

    // Create Bob
    await ensureUser('bob', {
      name: 'Bob',
      bio: 'Hey there, I am Bob!',
      profileImage: 'https://ui-avatars.com/api/?name=Bob&background=4ECDC4&color=fff'
    });

    // Create sample posts for Alice
    const aliceFeed = feedClient.feed('user', 'alice');
    await aliceFeed.addActivity({
      actor: 'alice',
      verb: 'post',
      object: 'Hello from Alice! This is my first post. 🎉',
      text: 'Hello from Alice! This is my first post. 🎉',
      time: new Date(Date.now() - 60000).toISOString() // 1 minute ago
    });

    // Create sample posts for Bob
    const bobFeed = feedClient.feed('user', 'bob');
    await bobFeed.addActivity({
      actor: 'bob',
      verb: 'post',
      object: 'Hey everyone! Bob here. Nice to meet you all! 👋',
      text: 'Hey everyone! Bob here. Nice to meet you all! 👋',
      time: new Date(Date.now() - 30000).toISOString() // 30 seconds ago
    });

    // Set up follows - Alice follows Bob, Bob follows Alice
    const aliceTimeline = feedClient.feed('timeline', 'alice');
    await aliceTimeline.follow('user', 'bob');
    
    const bobTimeline = feedClient.feed('timeline', 'bob');
    await bobTimeline.follow('user', 'alice');

    console.log('Seed completed successfully');

    res.json({
      success: true,
      message: 'Demo users created: alice and bob. They follow each other and have sample posts.',
      users: ['alice', 'bob']
    });
  } catch (error) {
    console.error('Failed to seed users:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to seed users', details: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Stream Microblog API running on http://localhost:${PORT}`);
  console.log('Available endpoints:');
  console.log('  GET  /           - Health check');
  console.log('  POST /session    - Create user session');
  console.log('  POST /post       - Create a post');
  console.log('  POST /follow     - Follow a user');
  console.log('  POST /unfollow   - Unfollow a user');
  console.log('  GET  /timeline/:userId - Get user timeline');
  console.log('  GET  /posts/:userId    - Get user posts');
  console.log('  POST /seed       - Seed demo users');
});

module.exports = app;
