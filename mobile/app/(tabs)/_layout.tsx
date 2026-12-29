import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import { colors, neonGlow } from '@/theme';

function TabBarBackground() {
  return (
    <View style={styles.tabBackground}>
      <View style={styles.tabGlow} />
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.neonCyan,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: styles.tabBar,
        tabBarBackground: () => <TabBarBackground />,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.3,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Assistente',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? neonGlow(colors.neonCyan, 'soft') : undefined}>
              <AppIcon
                name={{ ios: 'bubble.left.and.bubble.right.fill', android: 'chat', web: 'chat' }}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="goals"
        options={{
          title: 'Metas',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? neonGlow(colors.neonMagenta, 'soft') : undefined}>
              <AppIcon name={{ ios: 'flag.fill', android: 'flag', web: 'flag' }} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="finance"
        options={{
          title: 'Financeiro',
          tabBarIcon: ({ color }) => (
            <AppIcon
              name={{
                ios: 'creditcard.fill',
                android: 'account_balance_wallet',
                web: 'account_balance_wallet',
              }}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="health"
        options={{
          title: 'Saúde',
          tabBarIcon: ({ color }) => (
            <AppIcon
              name={{ ios: 'heart.fill', android: 'favorite', web: 'favorite' }}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="routine"
        options={{
          title: 'Rotina',
          tabBarIcon: ({ color }) => (
            <AppIcon
              name={{ ios: 'checkmark.circle.fill', android: 'task_alt', web: 'task_alt' }}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    height: 84,
    paddingTop: 6,
  },
  tabBackground: {
    flex: 1,
    backgroundColor: colors.tabBar,
    borderTopWidth: 1,
    borderTopColor: colors.borderBright,
  },
  tabGlow: {
    height: 1,
    marginHorizontal: 24,
    backgroundColor: colors.neonCyanDim,
    ...neonGlow(colors.neonCyan, 'soft'),
  },
});