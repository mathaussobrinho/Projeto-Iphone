import { StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import { colors, radius, spacing, typography } from '@/theme';
import type { Goal } from '@/types';
import { formatLongDate } from '@/utils/goals';

type Props = {
  goal: Goal;
};

export function CompletedGoalRow({ goal }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.check}>
        <AppIcon
          name={{
            ios: 'checkmark.circle.fill',
            android: 'check_circle',
            web: 'check_circle',
          }}
          color={colors.success}
          size={22}
        />
      </View>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {goal.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {goal.category} · {formatLongDate(goal.endDate)}
        </Text>
      </View>
      <AppIcon
        name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        color={colors.muted}
        size={18}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardGlass,
  },
  check: {
    width: 28,
    alignItems: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  meta: {
    ...typography.caption,
    color: colors.muted,
  },
});