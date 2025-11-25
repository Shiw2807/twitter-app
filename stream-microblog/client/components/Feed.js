import React, { useState, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import axios from 'axios';

// Custom Activity Card Component
function ActivityCard({ activity, userId, apiUrl, onReaction }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loadingFollow, setLoadingFollow] = useState(false);
  const [loadingLike, setLoadingLike] = useState(false);

  const actorId = typeof activity.actor === 'string' 
    ? activity.actor 
    : activity.actor?.id || activity.actor?.data?.id || 'unknown';
  
  const isOwnPost = actorId === userId;
  const actorName = actorId.charAt(0).toUpperCase() + actorId.slice(1);
  const avatarUrl = `https://ui-avatars.com/api/?name=${actorId}&background=${actorId === 'alice' ? 'FF6B6B' : '4ECDC4'}&color=fff&size=100`;

  // Initialize like state from activity
  useEffect(() => {
    const reactionCounts = activity.reaction_counts || {};
    const ownReactions = activity.own_reactions || {};
    
    setLikeCount(reactionCounts.like || 0);
    setLiked(ownReactions.like && ownReactions.like.length > 0);
  }, [activity]);

  // Format timestamp
  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    
    return date.toLocaleDateString();
  };

  // Show alert helper
  const showAlert = (title, message) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  // Handle like
  const handleLike = useCallback(async () => {
    if (loadingLike) return;
    
    setLoadingLike(true);
    const wasLiked = liked;
    
    // Optimistic update
    setLiked(!wasLiked);
    setLikeCount((prev) => wasLiked ? prev - 1 : prev + 1);

    try {
      if (wasLiked) {
        // Unlike - find and remove the reaction
        const ownReactions = activity.own_reactions || {};
        const likeReaction = ownReactions.like?.[0];
        
        if (likeReaction) {
          await axios.delete(`${apiUrl}/reaction/${likeReaction.id}`);
        }
      } else {
        // Like
        await axios.post(`${apiUrl}/reaction`, {
          userId,
          activityId: activity.id,
          kind: 'like',
        });
      }

      console.log('Reaction toggled:', { liked: !wasLiked, activityId: activity.id });
      
      if (onReaction) {
        onReaction(activity.id, 'like', !wasLiked);
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
      // Revert optimistic update
      setLiked(wasLiked);
      setLikeCount((prev) => wasLiked ? prev + 1 : prev - 1);
      showAlert('Error', 'Failed to update like. Please try again.');
    } finally {
      setLoadingLike(false);
    }
  }, [liked, loadingLike, activity, userId, apiUrl, onReaction]);

  // Handle follow/unfollow
  const handleFollowToggle = useCallback(async () => {
    if (loadingFollow || isOwnPost) return;

    setLoadingFollow(true);
    const wasFollowing = isFollowing;

    try {
      if (wasFollowing) {
        await axios.post(`${apiUrl}/unfollow`, {
          userId,
          targetUserId: actorId,
        });
        setIsFollowing(false);
        console.log('Unfollowed:', actorId);
      } else {
        await axios.post(`${apiUrl}/follow`, {
          userId,
          targetUserId: actorId,
        });
        setIsFollowing(true);
        console.log('Followed:', actorId);
      }
    } catch (error) {
      console.error('Failed to toggle follow:', error);
      showAlert('Error', 'Failed to update follow status. Please try again.');
    } finally {
      setLoadingFollow(false);
    }
  }, [isFollowing, loadingFollow, isOwnPost, userId, actorId, apiUrl]);

  return (
    <View style={styles.activityCard}>
      {/* Header Row */}
      <View style={styles.activityHeader}>
        <Image source={{ uri: avatarUrl }} style={styles.activityAvatar} />
        
        <View style={styles.activityHeaderInfo}>
          <View style={styles.activityNameRow}>
            <Text style={styles.activityName}>{actorName}</Text>
            <Text style={styles.activityHandle}>@{actorId}</Text>
            <Text style={styles.activityDot}>·</Text>
            <Text style={styles.activityTime}>{formatTime(activity.time)}</Text>
          </View>
        </View>

        {/* Follow Button (only for other users' posts) */}
        {!isOwnPost && (
          <TouchableOpacity
            style={[
              styles.followButton,
              isFollowing && styles.followingButton,
            ]}
            onPress={handleFollowToggle}
            disabled={loadingFollow}
          >
            {loadingFollow ? (
              <ActivityIndicator color={isFollowing ? '#1DA1F2' : '#FFFFFF'} size="small" />
            ) : (
              <Text
                style={[
                  styles.followButtonText,
                  isFollowing && styles.followingButtonText,
                ]}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Content */}
      <View style={styles.activityContent}>
        <Text style={styles.activityText}>
          {activity.text || activity.object || ''}
        </Text>
      </View>

      {/* Actions Row */}
      <View style={styles.activityActions}>
        {/* Comment Button */}
        <TouchableOpacity style={styles.actionButton}>
          <Text style={styles.actionIcon}>💬</Text>
          <Text style={styles.actionCount}>
            {activity.reaction_counts?.comment || 0}
          </Text>
        </TouchableOpacity>

        {/* Retweet Button */}
        <TouchableOpacity style={styles.actionButton}>
          <Text style={styles.actionIcon}>🔄</Text>
          <Text style={styles.actionCount}>
            {activity.reaction_counts?.repost || 0}
          </Text>
        </TouchableOpacity>

        {/* Like Button */}
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleLike}
          disabled={loadingLike}
        >
          <Text style={[styles.actionIcon, liked && styles.likedIcon]}>
            {liked ? '❤️' : '🤍'}
          </Text>
          <Text style={[styles.actionCount, liked && styles.likedCount]}>
            {likeCount}
          </Text>
        </TouchableOpacity>

        {/* Share Button */}
        <TouchableOpacity style={styles.actionButton}>
          <Text style={styles.actionIcon}>📤</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Main Feed Component
export default function Feed({ userId, apiUrl }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);

  const LIMIT = 25;

  // Fetch activities
  const fetchActivities = useCallback(async (isRefresh = false) => {
    try {
      const currentOffset = isRefresh ? 0 : offset;
      
      console.log('Fetching activities:', { userId, offset: currentOffset, limit: LIMIT });

      const response = await axios.get(`${apiUrl}/timeline/${userId}`, {
        params: {
          limit: LIMIT,
          offset: currentOffset,
        },
      });

      const newActivities = response.data.results || [];
      
      console.log('Activities loaded:', newActivities.length);

      if (isRefresh) {
        setActivities(newActivities);
        setOffset(LIMIT);
      } else {
        setActivities((prev) => [...prev, ...newActivities]);
        setOffset((prev) => prev + LIMIT);
      }

      setHasMore(newActivities.length === LIMIT);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch activities:', err);
      setError('Failed to load feed. Pull to refresh.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId, apiUrl, offset]);

  // Initial load
  useEffect(() => {
    fetchActivities(true);
  }, [userId]);

  // Handle refresh
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchActivities(true);
  }, [fetchActivities]);

  // Handle load more
  const handleLoadMore = useCallback(() => {
    if (!loading && !refreshing && hasMore) {
      console.log('Loading more activities...');
      fetchActivities(false);
    }
  }, [loading, refreshing, hasMore, fetchActivities]);

  // Handle reaction update
  const handleReaction = useCallback((activityId, kind, added) => {
    console.log('Reaction updated:', { activityId, kind, added });
  }, []);

  // Render activity item
  const renderActivity = useCallback(({ item }) => (
    <ActivityCard
      activity={item}
      userId={userId}
      apiUrl={apiUrl}
      onReaction={handleReaction}
    />
  ), [userId, apiUrl, handleReaction]);

  // Render empty state
  const renderEmpty = () => {
    if (loading) return null;
    
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>📭</Text>
        <Text style={styles.emptyTitle}>No posts yet</Text>
        <Text style={styles.emptySubtitle}>
          Follow other users or create your first post!
        </Text>
      </View>
    );
  };

  // Render footer (loading indicator)
  const renderFooter = () => {
    if (!hasMore || activities.length === 0) return null;
    
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator color="#1DA1F2" />
      </View>
    );
  };

  // Render error state
  if (error && activities.length === 0) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Render loading state
  if (loading && activities.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1DA1F2" />
        <Text style={styles.loadingText}>Loading feed...</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={activities}
      renderItem={renderActivity}
      keyExtractor={(item, index) => item.id || `activity-${index}`}
      contentContainerStyle={styles.feedContainer}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={['#1DA1F2']}
          tintColor="#1DA1F2"
        />
      }
      onEndReached={handleLoadMore}
      onEndReachedThreshold={0.5}
      ListEmptyComponent={renderEmpty}
      ListFooterComponent={renderFooter}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  feedContainer: {
    flexGrow: 1,
  },
  
  // Activity Card Styles
  activityCard: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E1E8ED',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  activityHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  activityAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  activityHeaderInfo: {
    flex: 1,
  },
  activityNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  activityName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#14171A',
    marginRight: 4,
  },
  activityHandle: {
    fontSize: 15,
    color: '#657786',
    marginRight: 4,
  },
  activityDot: {
    fontSize: 15,
    color: '#657786',
    marginRight: 4,
  },
  activityTime: {
    fontSize: 15,
    color: '#657786',
  },
  activityContent: {
    marginLeft: 60,
    marginTop: 4,
  },
  activityText: {
    fontSize: 15,
    color: '#14171A',
    lineHeight: 20,
  },
  activityActions: {
    flexDirection: 'row',
    marginLeft: 60,
    marginTop: 12,
    justifyContent: 'space-between',
    maxWidth: 300,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  actionIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  actionCount: {
    fontSize: 13,
    color: '#657786',
  },
  likedIcon: {
    transform: [{ scale: 1.1 }],
  },
  likedCount: {
    color: '#E0245E',
  },

  // Follow Button Styles
  followButton: {
    backgroundColor: '#1DA1F2',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    minWidth: 80,
    alignItems: 'center',
  },
  followingButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#1DA1F2',
  },
  followButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  followingButtonText: {
    color: '#1DA1F2',
  },

  // Loading State
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#657786',
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#14171A',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#657786',
    textAlign: 'center',
  },

  // Error State
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 32,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#657786',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#1DA1F2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  // Footer Loader
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});
