import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Alert,
  Image,
  Platform,
} from 'react-native';
import axios from 'axios';
import Feed from './components/Feed';
import PostComposer from './components/PostComposer';

// Configuration - Update this to your server's IP for physical devices
const API_URL = 'http://localhost:5000';

// Demo users
const DEMO_USERS = [
  {
    id: 'alice',
    name: 'Alice',
    avatar: 'https://ui-avatars.com/api/?name=Alice&background=FF6B6B&color=fff&size=100',
  },
  {
    id: 'bob',
    name: 'Bob',
    avatar: 'https://ui-avatars.com/api/?name=Bob&background=4ECDC4&color=fff&size=100',
  },
];

// Sign In Screen Component
function SignInScreen({ onSignIn, loading }) {
  return (
    <SafeAreaView style={styles.signInContainer}>
      <StatusBar barStyle="light-content" backgroundColor="#1DA1F2" />
      
      <View style={styles.signInHeader}>
        <Text style={styles.logoText}>🐦</Text>
        <Text style={styles.appTitle}>Stream Microblog</Text>
        <Text style={styles.appSubtitle}>A Twitter-style microblog demo</Text>
      </View>

      <View style={styles.signInContent}>
        <Text style={styles.signInTitle}>Choose a demo user</Text>
        <Text style={styles.signInSubtitle}>
          Select a user to sign in and explore the app
        </Text>

        <View style={styles.userButtonsContainer}>
          {DEMO_USERS.map((user) => (
            <TouchableOpacity
              key={user.id}
              style={styles.userButton}
              onPress={() => onSignIn(user.id)}
              disabled={loading}
            >
              <Image source={{ uri: user.avatar }} style={styles.userAvatar} />
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{user.name}</Text>
                <Text style={styles.userId}>@{user.id}</Text>
              </View>
              {loading ? (
                <ActivityIndicator color="#1DA1F2" />
              ) : (
                <Text style={styles.signInArrow}>→</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.signInFooter}>
        <Text style={styles.footerText}>
          Powered by Stream Feeds API
        </Text>
      </View>
    </SafeAreaView>
  );
}

// Main App Component
export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Sign in handler
  const handleSignIn = useCallback(async (userId) => {
    setLoading(true);
    setError(null);

    try {
      console.log('Signing in as:', userId);
      
      const response = await axios.post(`${API_URL}/session`, {
        userId,
      });

      const { token, apiKey, appId } = response.data;

      if (!token || !apiKey || !appId) {
        throw new Error('Invalid session response from server');
      }

      setSession({
        token,
        apiKey,
        appId,
        userId,
      });

      console.log('Sign in successful:', userId);
    } catch (err) {
      console.error('Sign in error:', err);
      
      let errorMessage = 'Failed to sign in. ';
      
      if (err.code === 'ECONNREFUSED' || err.message.includes('Network Error')) {
        errorMessage += 'Cannot connect to server. Make sure the server is running.';
      } else if (err.response?.data?.error) {
        errorMessage += err.response.data.error;
      } else {
        errorMessage += err.message;
      }

      setError(errorMessage);
      if (Platform.OS === 'web') {
        window.alert(errorMessage);
      } else {
        Alert.alert('Sign In Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Sign out handler
  const handleSignOut = useCallback(() => {
    const doSignOut = () => {
      setSession(null);
      setRefreshKey((prev) => prev + 1);
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to sign out?')) {
        doSignOut();
      }
    } else {
      Alert.alert(
        'Sign Out',
        'Are you sure you want to sign out?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign Out', style: 'destructive', onPress: doSignOut },
        ]
      );
    }
  }, []);

  // Create post handler
  const handleCreatePost = useCallback(async (text) => {
    if (!session) return;

    try {
      await axios.post(`${API_URL}/post`, {
        userId: session.userId,
        text,
      });

      // Trigger feed refresh
      setRefreshKey((prev) => prev + 1);
      
      return true;
    } catch (err) {
      console.error('Create post error:', err);
      const errorMsg = 'Failed to create post. Please try again.';
      if (Platform.OS === 'web') {
        window.alert(errorMsg);
      } else {
        Alert.alert('Error', errorMsg);
      }
      return false;
    }
  }, [session]);

  // Show sign in screen if not authenticated
  if (!session) {
    return <SignInScreen onSignIn={handleSignIn} loading={loading} />;
  }

  // Main app
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1DA1F2" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerLogo}>🐦</Text>
          <Text style={styles.headerTitle}>Home</Text>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.headerUser}>@{session.userId}</Text>
          <TouchableOpacity onPress={handleSignOut} style={styles.signOutButton}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Post Composer */}
      <PostComposer 
        onSubmit={handleCreatePost} 
        userId={session.userId}
      />

      {/* Feed */}
      <Feed 
        key={refreshKey}
        userId={session.userId}
        apiUrl={API_URL}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // Sign In Screen Styles
  signInContainer: {
    flex: 1,
    backgroundColor: '#1DA1F2',
  },
  signInHeader: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
  },
  logoText: {
    fontSize: 60,
    marginBottom: 16,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  appSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  signInContent: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  signInTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#14171A',
    marginBottom: 8,
  },
  signInSubtitle: {
    fontSize: 16,
    color: '#657786',
    marginBottom: 32,
  },
  userButtonsContainer: {
    gap: 16,
  },
  userButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F8FA',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  userAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#14171A',
  },
  userId: {
    fontSize: 14,
    color: '#657786',
    marginTop: 2,
  },
  signInArrow: {
    fontSize: 24,
    color: '#1DA1F2',
  },
  signInFooter: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#AAB8C2',
  },

  // Main App Styles
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1DA1F2',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerLogo: {
    fontSize: 24,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerUser: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginRight: 12,
  },
  signOutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  signOutText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
});
