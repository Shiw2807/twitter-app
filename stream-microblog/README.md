# Stream Microblog

A full Twitter-style microblog application using React Native (Expo), Stream Feeds API, and Express backend.

## Features

- **Posting**: Create and share posts with your followers
- **Follow/Unfollow**: Follow other users to see their posts in your timeline
- **Reactions**: Like and comment on posts
- **Real-time Timelines**: See updates in real-time as they happen
- **Demo Users**: Pre-configured Alice and Bob users for testing

## Project Structure

```
stream-microblog/
├── server/           # Express backend
│   ├── index.js      # Main server file
│   ├── auth-middleware.js
│   ├── seed.js       # Database seeding
│   ├── webhook.js    # Stream webhook handler
│   └── package.json
├── client/           # React Native (Expo) frontend
│   ├── App.js        # Main app component
│   ├── components/
│   │   ├── Feed.js
│   ���   └── PostComposer.js
│   └── package.json
└── package.json      # Root package.json with dev script
```

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Stream account with Feeds API enabled

## Installation

### 1. Clone and Install Dependencies

```bash
# Install all dependencies (root, server, and client)
npm run install:all
```

Or install individually:

```bash
# Root dependencies
npm install

# Server dependencies
cd server
npm install

# Client dependencies
cd ../client
npm install
```

### 2. Environment Variables Setup

#### Server Environment

1. Copy the example environment file:
   ```bash
   cd server
   cp .env.example .env
   ```

2. Edit `.env` with your Stream credentials:
   ```
   STREAM_API_KEY=your_stream_api_key
   STREAM_API_SECRET=your_stream_api_secret
   STREAM_APP_ID=your_stream_app_id
   PORT=5000
   ```

   Get your credentials from [Stream Dashboard](https://dashboard.getstream.io/)

#### Client Environment

Update the `API_URL` in `client/App.js` if your server runs on a different port or host.

### 3. Seed Demo Users

```bash
npm run seed
# or
cd server && npm run seed
```

This creates:
- User: `alice`
- User: `bob`
- Alice follows Bob

## Running the Application

### Development Mode (Both Server and Client)

```bash
npm run dev
```

### Run Server Only

```bash
npm run start:server
# or
cd server && npm start
```

Server runs on `http://localhost:5000`

### Run Client Only

```bash
npm run start:client
# or
cd client && npm start
```

## Running on Physical Devices

### Finding Your LAN IP

**Windows:**
```bash
ipconfig
```
Look for "IPv4 Address" under your active network adapter.

**macOS/Linux:**
```bash
ifconfig | grep "inet "
# or
ip addr show
```

### Configuring for LAN Access

1. Update `API_URL` in `client/App.js`:
   ```javascript
   const API_URL = 'http://YOUR_LAN_IP:5000';
   ```

2. Start the Expo development server:
   ```bash
   cd client
   npx expo start
   ```

3. Scan the QR code with:
   - **iOS**: Camera app or Expo Go
   - **Android**: Expo Go app

### Troubleshooting Physical Device Connection

1. Ensure your computer and phone are on the same WiFi network
2. Check firewall settings allow connections on port 5000
3. Try using tunnel mode: `npx expo start --tunnel`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check |
| POST | `/session` | Create user session and get Stream token |
| POST | `/session/renew` | Renew Stream token |
| POST | `/post` | Create a new post |
| POST | `/follow` | Follow a user |
| POST | `/unfollow` | Unfollow a user |
| POST | `/seed` | Seed demo users (Alice & Bob) |
| POST | `/webhook/stream` | Stream moderation webhook |

## Usage

1. Start the application with `npm run dev`
2. Open the Expo app on your device or use the web/simulator
3. Sign in as either "Alice" or "Bob"
4. Create posts using the composer at the top
5. View the feed with real-time updates
6. Like posts and follow/unfollow users

## License

MIT
