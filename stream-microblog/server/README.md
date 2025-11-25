# Stream Microblog - Server

Express backend for the Stream Microblog application.

## Features

- User session management with Stream tokens
- Post creation and management
- Follow/unfollow functionality
- Reaction handling (likes, comments)
- Webhook support for moderation
- Demo user seeding

## Prerequisites

- Node.js v16 or higher
- npm or yarn
- Stream account with Feeds API enabled

## Installation

```bash
# Install dependencies
npm install
```

## Environment Variables

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` with your Stream credentials:
   ```
   STREAM_API_KEY=your_stream_api_key
   STREAM_API_SECRET=your_stream_api_secret
   STREAM_APP_ID=your_stream_app_id
   PORT=5000
   ```

### Getting Stream Credentials

1. Go to [Stream Dashboard](https://dashboard.getstream.io/)
2. Create a new app or select existing one
3. Navigate to the app settings
4. Copy the API Key, API Secret, and App ID

## Running the Server

### Development Mode

```bash
npm run dev
```

This uses nodemon for auto-reloading on file changes.

### Production Mode

```bash
npm start
```

Server runs on `http://localhost:5000` by default.

## Seeding Demo Users

Create demo users (Alice and Bob) with sample posts:

```bash
npm run seed
```

This will:
- Create user `alice`
- Create user `bob`
- Set up Alice to follow Bob
- Set up Bob to follow Alice
- Create sample posts for both users

## API Endpoints

### Health Check

```
GET /
```

Returns server status.

### Session Management

```
POST /session
Body: { "userId": "alice" }
Response: { "token": "...", "apiKey": "...", "appId": "...", "userId": "alice" }
```

Creates a session and returns Stream credentials.

```
POST /session/renew
Body: { "userId": "alice" }
Response: { "token": "...", "apiKey": "...", "appId": "...", "userId": "alice" }
```

Renews an existing session token.

### Posts

```
POST /post
Body: { "userId": "alice", "text": "Hello world!" }
Response: { "success": true, "activity": {...} }
```

Creates a new post.

```
DELETE /post/:activityId
Body: { "userId": "alice" }
Response: { "success": true }
```

Deletes a post.

```
POST /posts/batch
Body: { "userId": "alice", "posts": [{ "text": "Post 1" }, { "text": "Post 2" }] }
Response: { "success": true, "activities": [...] }
```

Creates multiple posts at once.

### Timeline & Feed

```
GET /timeline/:userId?limit=25&offset=0
Response: { "results": [...], "next": "..." }
```

Gets a user's timeline (posts from followed users).

```
GET /posts/:userId?limit=25&offset=0
Response: { "results": [...], "next": "..." }
```

Gets a user's own posts.

### Follow/Unfollow

```
POST /follow
Body: { "userId": "alice", "targetUserId": "bob" }
Response: { "success": true, "message": "alice is now following bob" }
```

Follow a user.

```
POST /unfollow
Body: { "userId": "alice", "targetUserId": "bob" }
Response: { "success": true, "message": "alice has unfollowed bob" }
```

Unfollow a user.

```
GET /followers/:userId
Response: { "results": [...] }
```

Get a user's followers.

```
GET /following/:userId
Response: { "results": [...] }
```

Get users that a user is following.

### Reactions

```
POST /reaction
Body: { "userId": "alice", "activityId": "...", "kind": "like" }
Response: { "success": true, "reaction": {...} }
```

Add a reaction to a post.

```
DELETE /reaction/:reactionId
Response: { "success": true }
```

Remove a reaction.

### Seeding

```
POST /seed
Response: { "success": true, "users": ["alice", "bob"] }
```

Seeds demo users via API.

### Webhooks

```
POST /webhook/stream
```

Receives webhook events from Stream for moderation and analytics.

## LAN Access for Physical Devices

To access the server from a physical device on the same network:

1. Find your computer's LAN IP:
   - **Windows**: `ipconfig` (look for IPv4 Address)
   - **macOS/Linux**: `ifconfig` or `ip addr`

2. Start the server (it binds to all interfaces by default)

3. Access from device: `http://YOUR_LAN_IP:5000`

4. Update the client's `API_URL` to use your LAN IP

### Firewall Configuration

Ensure port 5000 is open in your firewall:

**Windows:**
```powershell
netsh advfirewall firewall add rule name="Stream Microblog" dir=in action=allow protocol=TCP localport=5000
```

**macOS:**
Port 5000 should be accessible by default.

**Linux:**
```bash
sudo ufw allow 5000/tcp
```

## Project Structure

```
server/
├── index.js           # Main Express server
├── auth-middleware.js # Authentication middleware
├── seed.js           # Database seeding script
├── webhook.js        # Stream webhook handlers
├── package.json      # Dependencies
├── .env.example      # Environment template
└── README.md         # This file
```

## Error Handling

All endpoints return consistent error responses:

```json
{
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

Common error codes:
- `MISSING_AUTH_HEADER` - Authorization header required
- `INVALID_TOKEN` - Token validation failed
- `RATE_LIMITED` - Too many requests

## Logging

The server uses structured JSON logging:

```json
{
  "level": "info",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "message": "Log message",
  "data": {}
}
```

## License

MIT
