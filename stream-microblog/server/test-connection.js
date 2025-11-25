require('dotenv').config();
const stream = require('getstream');

const STREAM_API_KEY = process.env.STREAM_API_KEY;
const STREAM_API_SECRET = process.env.STREAM_API_SECRET;
const STREAM_APP_ID = process.env.STREAM_APP_ID;

console.log('Testing Stream connection...');
console.log('API Key:', STREAM_API_KEY);
console.log('App ID:', STREAM_APP_ID);
console.log('Secret length:', STREAM_API_SECRET ? STREAM_API_SECRET.length : 0);

async function test() {
  try {
    console.log('\n1. Connecting to Stream...');
    const client = stream.connect(STREAM_API_KEY, STREAM_API_SECRET, STREAM_APP_ID);
    console.log('   Client created successfully');

    console.log('\n2. Creating user token...');
    const token = client.createUserToken('testuser');
    console.log('   Token created:', token.substring(0, 50) + '...');

    console.log('\n3. Getting/creating user...');
    const user = client.user('testuser');
    const result = await user.getOrCreate({ name: 'Test User' });
    console.log('   User result:', result);

    console.log('\n✅ All tests passed! Stream connection is working.');
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error('Full error:', error);
  }
}

test();
