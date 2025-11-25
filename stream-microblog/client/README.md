# Stream Microblog - Client

React Native (Expo) frontend for the Stream Microblog application.

## Features

- Sign in as demo users (Alice or Bob)
- Create and post tweets
- View real-time timeline feed
- Like posts with reactions
- Follow/unfollow other users
- Pull-to-refresh functionality
- Infinite scroll pagination

## Prerequisites

- Node.js v16 or higher
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Expo Go app on your mobile device (for testing on physical devices)

## Installation

```bash
# Install dependencies
npm install
```

## Configuration

### API URL Configuration

The client needs to connect to the backend server. Update the `API_URL` in `App.js`:

```javascript
// For local development (iOS Simulator)
const API_URL = 'http://localhost:5000';

// For Android Emulator
const API_URL = 'http://10.0.2.2:5000';

// For physical device (use your computer's LAN IP)
const API_URL = 'http://192.168.1.100:5000';
```

### Finding Your LAN IP

**Windows:**
```bash
ipconfig
```
Look for "IPv4 Address" under your active network adapter (usually WiFi or Ethernet).

**macOS:**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

**Linux:**
```bash
ip addr show | grep "inet " | grep -v 127.0.0.1
```

## Running the App

### Start Expo Development Server

```bash
npm start
# or
npx expo start
```

This will open the Expo DevTools in your browser.

### Running on Different Platforms

**iOS Simulator:**
```bash
npm run ios
# or press 'i' in the Expo DevTools
```

**Android Emulator:**
```bash
npm run android
# or press 'a' in the Expo DevTools
```

**Web Browser:**
```bash
npm run web
# or press 'w' in the Expo DevTools
```

**Physical Device:**
1. Install Expo Go from App Store (iOS) or Play Store (Android)
2. Scan the QR code shown in Expo DevTools
3. Make sure your phone and computer are on the same WiFi network

### Tunnel Mode (For Network Issues)

If you have trouble connecting from a physical device:

```bash
npx expo start --tunnel
```

This routes traffic through Expo's servers, bypassing local network issues.

## Project Structure

```
client/
├── App.js              # Main app component with sign-in logic
├── components/
│   ├── Feed.js         # Timeline feed with activity cards
│   └── PostComposer.js # Tweet composition input
├── app.json            # Expo configuration
├── package.json        # Dependencies
└── README.md           # This file
```

## Components

### App.js

Main application component that handles:
- User authentication (sign-in screen)
- Stream SDK initialization
- Session management
- Navigation between sign-in and main app

### PostComposer.js

Tweet composition component with:
- Multi-line text input
- Character count (280 limit)
- Submit button with loading state
- Keyboard handling

### Feed.js

Timeline feed component featuring:
- Custom activity card rendering
- Like reactions via Stream API
- Follow/unfollow buttons
- Pull-to-refresh
- Infinite scroll pagination
- Loading and error states

## Usage

1. **Start the server** (from the server directory):
   ```bash
   cd ../server
   npm start
   ```

2. **Start the client**:
   ```bash
   npm start
   ```

3. **Sign in** as either Alice or Bob

4. **Create posts** using the composer at the top

5. **Interact** with the feed:
   - Pull down to refresh
   - Tap ❤️ to like posts
   - Tap "Follow" to follow other users
   - Scroll down to load more posts

## Troubleshooting

### "Network Error" or "Cannot connect to server"

1. Ensure the server is running on port 5000
2. Check that `API_URL` in `App.js` is correct
3. For physical devices, use your LAN IP instead of `localhost`
4. Check firewall settings

### "Invalid session response"

1. Verify Stream credentials are set in server's `.env`
2. Check server logs for errors
3. Try running the seed script: `cd ../server && npm run seed`

### Expo Go not connecting

1. Ensure phone and computer are on same WiFi
2. Try tunnel mode: `npx expo start --tunnel`
3. Restart Expo Go app
4. Clear Expo Go cache

### Feed not loading

1. Check server is running and accessible
2. Verify demo users are seeded
3. Check browser console/terminal for errors

## Dependencies

- **expo**: Expo SDK for React Native
- **react-native-activity-feed**: Stream Activity Feed components
- **getstream**: Stream JavaScript client
- **axios**: HTTP client for API calls
- **expo-image-picker**: Image selection (optional feature)

## License

MIT
