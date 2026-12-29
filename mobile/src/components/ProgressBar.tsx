import { StyleSheet, View } from 'react-native';

import { colors, neonGlow, radius } from '@/theme';

type Props = {
  value: number;
};

export function ProgressBar({ value }: Props) {
  const width = Math.max(0, Math.min(100, value));

  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${width}%` }, neonGlow(colors.neonCyan, 'soft')]} />
      <View style={[styles.fillSheen, { width: `${width}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.neonCyan,
    borderTopRightRadius: radius.pill,
    borderBottomRightRadius: radius.pill,
  },
  fillSheen: {
    position: 'absolute',
    top: 1,
    left: 0,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    borderRadius: radius.pill,
    maxWidth: '100%',
  },
});