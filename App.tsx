import { StatusBar } from "expo-status-bar";
import React from "react";
import { ActivityIndicator, SafeAreaView } from "react-native";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { useApp, AppProvider } from "./src/store/AppContext";
import { darkTheme, lightTheme } from "./src/theme";

export default function App() {
  return (
    <AppProvider>
      <StatusBar style="auto" />
      <Root />
    </AppProvider>
  );
}

function Root() {
  const { hydrated, data } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  if (!hydrated) {
    return (
      <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </SafeAreaView>
    );
  }
  return (
    <AppNavigator />
  );
}
