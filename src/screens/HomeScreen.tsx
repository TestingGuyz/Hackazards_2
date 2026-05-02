import React from "react";
import { Dimensions, SafeAreaView, ScrollView, StyleSheet, Text } from "react-native";
import { LineChart } from "react-native-chart-kit";
import { PrimaryButton, SectionCard } from "../components/ui";
import { getWeeklyStats } from "../services/date";
import { useApp } from "../store/AppContext";
import { darkTheme, lightTheme } from "../theme";
import { moodMeta } from "../types/models";

export function HomeScreen({ navigation }: any) {
  const { data, todayKey } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const { weekKeys, avgMood, streak, topTag } = getWeeklyStats(data.entries);
  const today = data.entries[todayKey];
  const chartWidth = Math.max(Dimensions.get("window").width - 48, 260);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[styles.title, { color: colors.text }]}>Hi {data.settings.name || "there"} 👋</Text>
        <SectionCard title="Today's check-in" colors={colors}>
          <Text style={[styles.body, { color: colors.text }]}>
            {today ? `Logged: ${moodMeta[today.mood].emoji} ${moodMeta[today.mood].label}` : "How are you feeling today?"}
          </Text>
          <PrimaryButton label={today ? "Edit Today" : "Log Mood"} onPress={() => navigation.navigate("MoodLog")} colors={colors} />
        </SectionCard>

        <SectionCard title="Weekly trend" colors={colors}>
          <LineChart
            data={{
              labels: weekKeys.map((k) => k.slice(5)),
              datasets: [{ data: weekKeys.map((k) => data.entries[k]?.mood || 0) }],
            }}
            width={chartWidth}
            height={200}
            withVerticalLines={false}
            chartConfig={{
              backgroundColor: colors.card,
              backgroundGradientFrom: colors.card,
              backgroundGradientTo: colors.card,
              decimalPlaces: 0,
              color: (o = 1) => `rgba(124,58,237,${o})`,
              labelColor: (o = 1) => `rgba(120,120,120,${o})`,
              propsForDots: { r: "4", strokeWidth: "2", stroke: colors.primary },
            }}
            bezier
            style={{ borderRadius: 12 }}
          />
          <Text style={[styles.body, { color: colors.text }]}>7-day streak: {streak} day(s)</Text>
          <Text style={[styles.body, { color: colors.text }]}>Average mood this week: {avgMood ? avgMood.toFixed(1) : "n/a"}</Text>
          <Text style={[styles.body, { color: colors.text }]}>Most frequent tag: {topTag}</Text>
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 12 },
  body: { fontSize: 15, lineHeight: 22 },
});

