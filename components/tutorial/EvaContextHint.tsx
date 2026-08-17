import React from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  visible: boolean;
  title: string;
  body: string;
  cta: string;
  onClose: () => void;
  onCta: () => void;
};

export default function EvaContextHint({ visible, title, body, cta, onClose, onCta }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.speakerRow}>
            <View style={styles.halo}>
              <Image
                source={require('../../assets/images/avatars/earthity.png')}
                style={styles.avatar}
                resizeMode="cover"
              />
            </View>
            <Text style={styles.speaker}>EVA</Text>
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
          <Pressable style={styles.button} onPress={onCta} accessibilityRole="button">
            <Text style={styles.buttonText}>{cta}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 18,
    paddingBottom: 30,
    backgroundColor: 'rgba(3, 10, 6, 0.65)',
  },
  card: {
    borderRadius: 24,
    padding: 20,
    backgroundColor: '#122016',
    borderWidth: 1,
    borderColor: 'rgba(159, 212, 168, 0.48)',
  },
  speakerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 13,
  },
  halo: {
    width: 58,
    height: 58,
    padding: 3,
    borderRadius: 29,
    backgroundColor: '#c9f7b7',
  },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  speaker: {
    color: '#c9f7b7',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2.2,
  },
  title: { color: '#edf9ee', fontSize: 21, fontWeight: '700', marginBottom: 8 },
  body: { color: '#bfd3c1', fontSize: 15, lineHeight: 22, marginBottom: 17 },
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#c9f7b7',
  },
  buttonText: { color: '#0c120c', fontSize: 15, fontWeight: '800' },
});
