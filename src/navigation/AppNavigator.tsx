import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React, { useEffect } from "react";
import { OnboardingScreen } from "../screens/OnboardingScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { HistoryScreen } from "../screens/HistoryScreen";
import { InsightsScreen } from "../screens/InsightsScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { MoodLogScreen } from "../screens/MoodLogScreen";
import { AISuggestionsScreen } from "../screens/AISuggestionsScreen";
import { CrisisResourcesScreen } from "../screens/CrisisResourcesScreen";
import { hasThreeTerribleInRow } from "../services/insights";
import { useApp } from "../store/AppContext";
import { darkTheme, lightTheme } from "../theme";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const navRef = createNavigationContainerRef();

function MainTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Insights" component={InsightsScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { data } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;

  useEffect(() => {
    if (hasThreeTerribleInRow(data.entries) && data.settings.onboardingComplete && navRef.isReady()) {
      navRef.navigate("CrisisResources");
    }
  }, [data.entries, data.settings.onboardingComplete]);

  const navTheme = {
    dark: data.settings.theme === "dark",
    colors: {
      primary: colors.primary,
      background: colors.bg,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      notification: colors.primary,
    },
    fonts: {
      regular: { fontFamily: "System", fontWeight: "400" },
      medium: { fontFamily: "System", fontWeight: "500" },
      bold: { fontFamily: "System", fontWeight: "700" },
      heavy: { fontFamily: "System", fontWeight: "800" },
    },
  };

  return (
    <NavigationContainer theme={navTheme} ref={navRef}>
      {!data.settings.onboardingComplete ? (
        <OnboardingScreen />
      ) : (
        <Stack.Navigator>
          <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen name="MoodLog" component={MoodLogScreen} options={{ title: "Mood Log" }} />
          <Stack.Screen name="AISuggestions" component={AISuggestionsScreen} options={{ title: "Suggestions" }} />
          <Stack.Screen name="CrisisResources" component={CrisisResourcesScreen} options={{ title: "Crisis Resources" }} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}

