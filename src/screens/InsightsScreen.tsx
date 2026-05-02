import React from "react";
import { SafeAreaView, ScrollView, Text } from "react-native";
import { SectionCard } from "../components/ui";
import { getWorstWeekdayInsight } from "../services/insights";
import { useApp } from "../store/AppContext";
import { darkTheme, lightTheme } from "../theme";

export function InsightsScreen() {
  const { data } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const insight = getWorstWeekdayInsight(data.entries);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SectionCard title="Pattern detection" colors={colors}>
          <Text style={{ color: colors.text, fontSize: 15, lineHeight: 22 }}>{insight}</Text>
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

