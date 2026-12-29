import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

type Props = {
  children: ReactNode;
};

/** Orbes suaves no fundo — efeito neon sem biblioteca extra. */
export function NeonBackground({ children }: Props) {
  return (
    <View style={styles.root}>
      <View pointerEvents="none" style={styles.orbs}>
        <View style={[styles.orb, styles.orbCyan]} />
        <View style={[styles.orb, styles.orbMagenta]} />
        <View style={[styles.orb, styles.orbViolet]} />
        <View style={styles.gridLineTop} />
        <View style={styles.gridLineBottom} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  orbs: {
    ...StyleSheet.absoluteFill,
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.55,
  },
  orbCyan: {
    width: 280,
    height: 280,
    top: -80,
    right: -60,
    backgroundColor: colors.neonCyanDim,
  },
  orbMagenta: {
    width: 220,
    height: 220,
    bottom: 120,
    left: -70,
    backgroundColor: colors.neonMagentaDim,
  },
  orbViolet: {
    width: 160,
    height: 160,
    top: '42%',
    right: -40,
    backgroundColor: 'rgba(157, 78, 221, 0.22)',
  },
  gridLineTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(0, 245, 255, 0.12)',
  },
  gridLineBottom: {
    position: 'absolute',
    bottom: 0,
    left: '15%',
    right: '15%',
    height: 1,
    backgroundColor: 'rgba(255, 43, 214, 0.1)',
  },
});