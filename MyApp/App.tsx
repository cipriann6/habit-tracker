import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { AppProvider, useApp } from './src/AppContext';
import { HomeScreen } from './src/HomeScreen';
import { StatsScreen } from './src/StatsScreen';
import { LogScreen } from './src/LogScreen';
import { SettingsScreen } from './src/SettingsScreen';
import { MotivationScreen } from './src/MotivationScreen';
import { AddHabitModal } from './src/AddHabitModal';
import { OnboardingScreen } from './src/OnboardingScreen';
import { HabitPickerScreen } from './src/HabitPickerScreen';
import { initAudio } from './src/audio';
import { COLORS, DARK_COLORS } from './src/theme';
import { RootStackParamList, TabParamList } from './src/types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function TabNavigator() {
  const { isDarkMode } = useApp();
  const C = isDarkMode ? DARK_COLORS : COLORS;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: React.ComponentProps<typeof Ionicons>['name'];
          if (route.name === 'Today') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Stats') {
            iconName = focused ? 'bar-chart' : 'bar-chart-outline';
          } else if (route.name === 'Log') {
            iconName = focused ? 'time' : 'time-outline';
          } else if (route.name === 'Motivation') {
            iconName = focused ? 'bulb' : 'bulb-outline';
          } else {
            iconName = focused ? 'settings' : 'settings-outline';
          }
          return <Ionicons name={iconName} size={22} color={color} />;
        },
        tabBarActiveTintColor: COLORS.purple,
        tabBarInactiveTintColor: isDarkMode ? '#555566' : '#bbb',
        tabBarStyle: [styles.tabBar, { backgroundColor: C.card }],
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarHideOnKeyboard: true,
      })}
    >
      <Tab.Screen name="Today" component={HomeScreen} />
      <Tab.Screen name="Stats" component={StatsScreen} />
      <Tab.Screen name="Log" component={LogScreen} />
      <Tab.Screen name="Motivation" component={MotivationScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { loaded, hasSeenOnboarding, isDarkMode } = useApp();
  const C = isDarkMode ? DARK_COLORS : COLORS;

  if (!loaded) {
    return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={hasSeenOnboarding ? 'Main' : 'Onboarding'}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="HabitPicker" component={HabitPickerScreen} />
        <Stack.Screen name="Main" component={TabNavigator} />
        <Stack.Screen
          name="AddHabit"
          component={AddHabitModal}
          options={{ presentation: 'modal' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function ThemedStatusBar() {
  const { isDarkMode } = useApp();
  return <StatusBar style={isDarkMode ? 'light' : 'dark'} />;
}

export default function App() {
  useEffect(() => {
    initAudio();
  }, []);

  return (
    <SafeAreaProvider>
      <AppProvider>
        <ThemedStatusBar />
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: 0,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
    height: 60,
    paddingBottom: 8,
  },
  tabBarLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
});
