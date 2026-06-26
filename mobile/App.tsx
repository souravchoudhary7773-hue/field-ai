/**
 * App.tsx — Entry point with font loading, navigation, and theme
 */
import React from 'react';
import { View, StatusBar, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { SpaceMono_400Regular } from '@expo-google-fonts/space-mono';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ThemeProvider } from './src/ui/ThemeContext';
import { useChatStore } from './src/features/chat/ChatStore';
import { Colors } from './src/ui/tokens';

const navigationTheme = {
  dark: true,
  colors: {
    primary: Colors.brand.primary,
    background: Colors.bg.base,
    card: Colors.bg.surface,
    text: Colors.text.primary,
    border: Colors.border.subtle,
    notification: Colors.brand.secondary,
  },
};

function AppContent() {
  return (
    <ThemeProvider>
      <NavigationContainer theme={navigationTheme}>
        {Platform.OS !== 'web' && (
          <StatusBar barStyle="light-content" backgroundColor={Colors.bg.base} />
        )}
        <RootNavigator />
      </NavigationContainer>
    </ThemeProvider>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceMono_400Regular,
  });

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: Colors.bg.base }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppContent />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
