import React from 'react';
import { Text, View } from 'react-native';

type Props = {
  text: string;
};

export default function StoryHintBanner({ text }: Props) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 80,
        left: 62,
        right: 62,
        zIndex: 12,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 14,
        backgroundColor: 'rgba(18, 28, 38, 0.78)',
        borderWidth: 1,
        borderColor: 'rgba(180, 220, 255, 0.45)',
      }}
    >
      <Text style={{ color: '#e8f4ff', fontSize: 14, lineHeight: 20, textAlign: 'center' }}>{text}</Text>
    </View>
  );
}
