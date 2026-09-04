import React from 'react';
import { View, Text, Image, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../context/ThemeContext';

import { resolveImageUrl } from '../utils/image';

interface AvatarProps {
  name?: string;
  imageUri?: string;
  size?: number;
  style?: ViewStyle;
}

export default function Avatar({ name = 'User', imageUri, size = 40, style }: AvatarProps) {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const getInitials = (userName: string) => {
    const parts = userName.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return userName.substring(0, 2).toUpperCase();
  };

  const avatarStyles = [
    styles.avatar,
    {
      width: size,
      height: size,
      borderRadius: size / 2,
    },
    style,
  ];

  if (imageUri) {
    const resolved = resolveImageUrl(imageUri) || imageUri;
    return (
      <Image
        source={{ uri: resolved }}
        style={avatarStyles as any}
        resizeMode="cover"
      />
    );
  }

  const initials = getInitials(name);

  return (
    <View style={[avatarStyles, styles.placeholder]}>
      <Text style={[styles.text, { fontSize: size * 0.4 }]}>
        {initials}
      </Text>
    </View>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  avatar: {
    backgroundColor: Colors.secondaryCard,
  },
  placeholder: {
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  text: {
    color: Colors.text,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
