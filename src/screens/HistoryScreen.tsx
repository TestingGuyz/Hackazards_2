import React from "react";
import { SafeAreaView, ScrollView, Text } from "react-native";
import { Calendar } from "react-native-calendars";
import { SectionCard } from "../components/ui";
import { useApp } from "../store/AppContext";
import { darkTheme, lightTheme } from "../theme";
import { moodMeta } from "../types/models";

export function HistoryScreen() {
  const { data } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const markedDates = Object.values(data.entries).reduce<Record<string, any>>((acc, entry) => {
    acc[entry.dateKey] = {
      customStyles: {
        container: { backgroundColor: moodMeta[entry.mood].color, borderRadius: 999 },
        text: { color: "#fff" },
      },
    };
    return acc;
  }, {});
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthEntries = Object.values(data.entries).filter((e) => e.dateKey.startsWith(currentMonth));
  const monthlyAvg = monthEntries.length ? (monthEntries.reduce((s, e) => s + e.mood, 0) / monthEntries.length).toFixed(1) : "n/a";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SectionCard title="Mood calendar" colors={colors}>
          <Calendar markingType="custom" markedDates={markedDates} />
        </SectionCard>
        <SectionCard title="Monthly summary" colors={colors}>
          <Text style={{ color: colors.text, fontSize: 15, lineHeight: 22 }}>Entries this month: {monthEntries.length}</Text>
          <Text style={{ color: colors.text, fontSize: 15, lineHeight: 22 }}>Average mood: {monthlyAvg}</Text>
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

