/**
 * Seed Script for Stream Microblog
 * 
 * Creates demo users (Alice and Bob) and sets up initial follows
 * Run with: npm run seed
 */

require('dotenv').config();
const stream = require('getstream');
const { StreamChat } = require('stream-chat');

// Environment variables
const STREAM_API_KEY = process.env.STREAM_API_KEY;
const STREAM_API_SECRET = process.env.STREAM_API_SECRET;
const STREAM_APP_ID = process.env.STREAM_APP_ID;

// Validate environment
if (!STREAM_API_KEY || !STREAM_API_SECRET || !STREAM_APP_ID) {
  console.error('❌ Missing required environment variables!');
  console.error('Please ensure .env file contains:');
  console.error('  - STREAM_API_KEY');
  console.error('  - STREAM_API_SECRET');
  console.error('  - STREAM_APP_ID');
  process.exit(1);
}

// Initialize Stream clients
const feedClient = stream.connect(STREAM_API_KEY, STREAM_API_SECRET, STREAM_APP_ID);
const chatClient = StreamChat.getInstance(STREAM_API_KEY, STREAM_API_SECRET);

// Demo users configuration
const DEMO_USERS = [
  {
    id: 'alice',
    name: 'Alice',
    bio: 'Hello, I am Alice! 👋 Tech enthusiast and coffee lover.',
    profileImage: 'https://ui-avatars.com/api/?name=Alice&background=FF6B6B&color=fff&size=200',
    location: 'San Francisco, CA'
  },
  {
    id: 'bob',
    name: 'Bob',
    bio: 'Hey there, I am Bob! 🚀 Developer by day, gamer by night.',
    profileImage: 'https://ui-avatars.com/api/?name=Bob&background=4ECDC4&color=fff&size=200',
    location: 'New York, NY'
  }
];

// Sample posts for each user
const SAMPLE_POSTS = {
  alice: [
    'Hello from Alice! This is my first post on Stream Microblog! 🎉',
    'Just discovered this amazing new coffee shop downtown ☕',
    'Working on some exciting new features today! #coding #tech'
  ],
  bob: [
    'Hey everyone! Bob here. Nice to meet you all! 👋',
    'Just finished an epic gaming session. New high score! 🎮',
    'Beautiful weather today. Perfect for a walk in the park 🌳'
  ]
};

/**
 * Creates or updates a user in Stream Feeds and Chat
 */
async function createUser(userData) {
  console.log(`📝 Creating user: ${userData.id}`);

  try {
    // Create user in Stream Feeds
    const feedUser = feedClient.user(userData.id);
    await feedUser.getOrCreate({
      name: userData.name,
      bio: userData.bio,
      profileImage: userData.profileImage,
      location: userData.location
    });

    // Create user in Stream Chat
    await chatClient.upsertUser({
      id: userData.id,
      name: userData.name,
      image: userData.profileImage,
      bio: userData.bio
    });

    console.log(`✅ User created: ${userData.id}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to create user ${userData.id}:`, error.message);
    return false;
  }
}

/**
 * Creates sample posts for a user
 */
async function createPosts(userId, posts) {
  console.log(`📝 Creating ${posts.length} posts for ${userId}`);

  try {
    const userFeed = feedClient.feed('user', userId);

    for (let i = 0; i < posts.length; i++) {
      const text = posts[i];
      
      // Add slight delay between posts for different timestamps
      const time = new Date(Date.now() - (posts.length - i) * 60000).toISOString();

      await userFeed.addActivity({
        actor: userId,
        verb: 'post',
        object: text,
        text: text,
        time: time
      });

      console.log(`  ✅ Post ${i + 1}/${posts.length} created`);
    }

    return true;
  } catch (error) {
    console.error(`❌ Failed to create posts for ${userId}:`, error.message);
    return false;
  }
}

/**
 * Sets up follow relationships
 */
async function setupFollows() {
  console.log('📝 Setting up follow relationships');

  try {
    // Alice follows Bob
    const aliceTimeline = feedClient.feed('timeline', 'alice');
    await aliceTimeline.follow('user', 'bob');
    console.log('  ✅ Alice now follows Bob');

    // Bob follows Alice
    const bobTimeline = feedClient.feed('timeline', 'bob');
    await bobTimeline.follow('user', 'alice');
    console.log('  ✅ Bob now follows Alice');

    return true;
  } catch (error) {
    console.error('❌ Failed to setup follows:', error.message);
    return false;
  }
}

/**
 * Main seed function
 */
async function seed() {
  console.log('🌱 Starting seed process...\n');
  console.log('Stream App ID:', STREAM_APP_ID);
  console.log('-----------------------------------\n');

  let success = true;

  // Create users
  console.log('👥 Creating demo users...\n');
  for (const user of DEMO_USERS) {
    const result = await createUser(user);
    if (!result) success = false;
  }
  console.log('');

  // Create sample posts
  console.log('📮 Creating sample posts...\n');
  for (const user of DEMO_USERS) {
    const posts = SAMPLE_POSTS[user.id] || [];
    if (posts.length > 0) {
      const result = await createPosts(user.id, posts);
      if (!result) success = false;
    }
  }
  console.log('');

  // Setup follows
  console.log('🔗 Setting up follows...\n');
  const followResult = await setupFollows();
  if (!followResult) success = false;
  console.log('');

  // Summary
  console.log('-----------------------------------');
  if (success) {
    console.log('✅ Seed completed successfully!\n');
    console.log('Demo users created:');
    console.log('  - alice (password: any)');
    console.log('  - bob (password: any)');
    console.log('\nRelationships:');
    console.log('  - Alice follows Bob');
    console.log('  - Bob follows Alice');
    console.log('\nYou can now start the server and log in as either user.');
  } else {
    console.log('⚠️  Seed completed with some errors.');
    console.log('Check the logs above for details.');
  }

  // Disconnect chat client
  await chatClient.disconnectUser();
  process.exit(success ? 0 : 1);
}

// Run seed
seed().catch((error) => {
  console.error('❌ Seed failed:', error);
  process.exit(1);
});
