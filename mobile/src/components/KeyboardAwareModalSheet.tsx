import { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Centro (alerta) ou folha inferior (formulário longo). */
  variant?: 'center' | 'sheet';
};

export function KeyboardAwareModalSheet({
  visible,
  onClose,
  children,
  variant = 'sheet',
}: Props) {
  const insets = useSafeAreaInsets();
  const offset = Platform.OS === 'ios' ? insets.top + 8 : 0;

  if (variant === 'center') {
    return (
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={offset}
        >
          <Pressable style={styles.centerBackdrop} onPress={onClose} />
          <ScrollView
            contentContainerStyle={styles.centerScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Pressable onPress={(e) => e.stopPropagation()}>{children}</Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.flex}>
        <Pressable style={styles.sheetBackdrop} onPress={onClose} />
        <KeyboardAvoidingView
          style={styles.sheetAvoid}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={offset}
        >
          <ScrollView
            style={[styles.sheetScroll, { backgroundColor: 'transparent' }]}
            contentContainerStyle={[styles.sheetContent, { paddingBottom: insets.bottom + spacing.lg }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            nestedScrollEnabled
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  centerScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  sheetAvoid: { maxHeight: '88%' },
  sheetScroll: {
    backgroundColor: 'transparent',
  },
  sheetContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
});