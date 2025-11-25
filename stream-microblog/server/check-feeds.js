require('dotenv').config();
const stream = require('getstream');

const client = stream.connect(
  process.env.STREAM_API_KEY,
  process.env.STREAM_API_SECRET,
  process.env.STREAM_APP_ID
);

async function checkFeeds() {
  console.log('Checking available feed types...\n');
  
  const feedTypes = ['user', 'flat', 'timeline', 'notification', 'aggregated'];
  
  for (const feedType of feedTypes) {
    try {
      const feed = client.feed(feedType, 'test');
      await feed.get({ limit: 1 });
      console.log(`✅ ${feedType} - Available`);
    } catch (error) {
      if (error.message.includes('does not exist')) {
        console.log(`❌ ${feedType} - Not configured`);
      } else {
        console.log(`⚠️  ${feedType} - Error: ${error.message}`);
      }
    }
  }
  
  console.log('\n---');
  console.log('To add feed groups, go to your Stream Dashboard:');
  console.log('https://dashboard.getstream.io/');
  console.log('Navigate to your app -> Feed Groups -> Add Feed Group');
  console.log('\nRecommended feed groups to create:');
  console.log('  - "user" (type: flat) - for user posts');
  console.log('  - "timeline" (type: flat) - for following timeline');
}

checkFeeds();
