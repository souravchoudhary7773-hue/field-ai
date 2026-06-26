/**
 * RootNavigator — Top-level navigation with stack + bottom tabs
 */
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View, StyleSheet } from 'react-native';
import { Colors, Typography, Spacing, Radius } from '@ui/tokens';
import { SplashScreen } from '@screens/SplashScreen';
import { ChatScreen } from '@screens/ChatScreen';
import { ManualBrowserScreen } from '@screens/ManualBrowserScreen';
import { SettingsScreen } from '@screens/SettingsScreen';

// ─── Tab Types ────────────────────────────────────────────────────────────────

type TabParamList = {
  ChatTab: undefined;
  ManualsTab: undefined;
  SettingsTab: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();

function TabIcon({ emoji, focused, color }: { emoji: string; focused: boolean; color: string }) {
  return (
    <View style={[tabStyles.icon, focused && { backgroundColor: `${color}20` }]}>
      <Text style={{ fontSize: focused ? 20 : 18 }}>{emoji}</Text>
    </View>
  );
}

function MainTabs() {
  const accentColor = Colors.brand.primary;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: tabStyles.tabBar,
        tabBarActiveTintColor: accentColor,
        tabBarInactiveTintColor: Colors.text.tertiary,
        tabBarLabelStyle: tabStyles.tabLabel,
        tabBarItemStyle: tabStyles.tabItem,
      }}
    >
      <Tab.Screen
        name="ChatTab"
        component={ChatScreen}
        options={{
          tabBarLabel: 'Chat',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon emoji="💬" focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="ManualsTab"
        component={ManualBrowserScreen}
        options={{
          tabBarLabel: 'Manuals',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon emoji="📖" focused={focused} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon emoji="⚙️" focused={focused} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

// ─── Root Stack ───────────────────────────────────────────────────────────────

type RootStackParamList = {
  Splash: undefined;
  ModeSelect: undefined;
  Main: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{ headerShown: false, animation: 'fade' }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Main" component={MainTabs} />
    </Stack.Navigator>
  );
}

const tabStyles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.bg.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border.subtle,
    height: 72,
    paddingBottom: Spacing[2],
    paddingTop: Spacing[2],
  },
  tabLabel: {
    fontSize: Typography.size.xs,
    fontFamily: Typography.family.medium,
    marginTop: 2,
  },
  tabItem: {
    paddingVertical: Spacing[1],
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
