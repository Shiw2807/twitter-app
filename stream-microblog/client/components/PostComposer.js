import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  TextInput,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  Image,
  Alert,
  Keyboard,
  Platform,
} from 'react-native';

const MAX_CHARACTERS = 280;

export default function PostComposer({ onSubmit, userId }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);

  const characterCount = text.length;
  const isOverLimit = characterCount > MAX_CHARACTERS;
  const isEmpty = text.trim().length === 0;
  const canSubmit = !isEmpty && !isOverLimit && !loading;

  // Handle text change
  const handleTextChange = useCallback((newText) => {
    setText(newText);
  }, []);

  // Show alert helper
  const showAlert = (title, message) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  // Handle submit
  const handleSubmit = useCallback(async () => {
    if (!canSubmit) return;

    const trimmedText = text.trim();
    
    if (trimmedText.length === 0) {
      showAlert('Error', 'Please enter some text for your post.');
      return;
    }

    setLoading(true);
    if (Platform.OS !== 'web') {
      Keyboard.dismiss();
    }

    try {
      const success = await onSubmit(trimmedText);
      
      if (success) {
        setText('');
        console.log('Post created successfully');
      }
    } catch (error) {
      console.error('Failed to create post:', error);
      showAlert('Error', 'Failed to create post. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [text, canSubmit, onSubmit]);

  // Get character count color
  const getCharacterCountColor = () => {
    if (isOverLimit) return '#E0245E';
    if (characterCount > MAX_CHARACTERS - 20) return '#FFAD1F';
    return '#657786';
  };

  // Get avatar URL
  const avatarUrl = `https://ui-avatars.com/api/?name=${userId}&background=1DA1F2&color=fff&size=100`;

  return (
    <View style={[styles.container, focused && styles.containerFocused]}>
      <View style={styles.composerRow}>
        {/* User Avatar */}
        <Image source={{ uri: avatarUrl }} style={styles.avatar} />

        {/* Input Area */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="What's happening?"
            placeholderTextColor="#AAB8C2"
            multiline
            maxLength={MAX_CHARACTERS + 50}
            value={text}
            onChangeText={handleTextChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            editable={!loading}
          />
        </View>
      </View>

      {/* Bottom Row */}
      <View style={styles.bottomRow}>
        {/* Character Count */}
        <View style={styles.characterCountContainer}>
          {characterCount > 0 && (
            <>
              <View
                style={[
                  styles.characterCountCircle,
                  isOverLimit && styles.characterCountCircleOver,
                ]}
              >
                <Text
                  style={[
                    styles.characterCount,
                    { color: getCharacterCountColor() },
                  ]}
                >
                  {MAX_CHARACTERS - characterCount}
                </Text>
              </View>
              {isOverLimit && (
                <Text style={styles.overLimitText}>
                  {characterCount - MAX_CHARACTERS} over limit
                </Text>
              )}
            </>
          )}
        </View>

        {/* Post Button */}
        <TouchableOpacity
          style={[
            styles.postButton,
            !canSubmit && styles.postButtonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={!canSubmit}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text
              style={[
                styles.postButtonText,
                !canSubmit && styles.postButtonTextDisabled,
              ]}
            >
              Post
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Divider */}
      <View style={styles.divider} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  containerFocused: {
    backgroundColor: '#F5F8FA',
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
  },
  inputContainer: {
    flex: 1,
    minHeight: 44,
  },
  input: {
    fontSize: 16,
    color: '#14171A',
    lineHeight: 22,
    paddingTop: 10,
    paddingBottom: 10,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingLeft: 56,
  },
  characterCountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  characterCountCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E1E8ED',
    justifyContent: 'center',
    alignItems: 'center',
  },
  characterCountCircleOver: {
    borderColor: '#E0245E',
  },
  characterCount: {
    fontSize: 12,
    fontWeight: '600',
  },
  overLimitText: {
    fontSize: 12,
    color: '#E0245E',
    marginLeft: 8,
  },
  postButton: {
    backgroundColor: '#1DA1F2',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    minWidth: 70,
    alignItems: 'center',
  },
  postButtonDisabled: {
    backgroundColor: '#AAB8C2',
  },
  postButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  postButtonTextDisabled: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  divider: {
    height: 1,
    backgroundColor: '#E1E8ED',
    marginTop: 12,
    marginHorizontal: -16,
  },
});
