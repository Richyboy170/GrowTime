import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface AppIconProps {
  emoji: string;
  color: string;
  size?: number;
}

export function AppIcon({ emoji, color, size = 40 }: AppIconProps) {
  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color + '20',
        },
      ]}
    >
      <Text style={{ fontSize: size * 0.5 }}>{emoji}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
