import React, { useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { LabeledInput, PrimaryButton, SectionCard } from "../components/ui";
import { scheduleDailyReminder } from "../services/notifications";
import { exportJournalPdf } from "../services/pdf";
import { useApp } from "../store/AppContext";
import { darkTheme, lightTheme } from "../theme";

export function SettingsScreen() {
  const { data, saveSettings } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const [name, setName] = useState(data.settings.name);
  const [time, setTime] = useState(data.settings.reminderTime);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SectionCard title="Profile" colors={colors}>
          <LabeledInput value={name} onChangeText={setName} placeholder="Your name" colors={colors} />
          <PrimaryButton label="Save name" onPress={() => saveSettings({ name: name.trim() })} colors={colors} />
        </SectionCard>

        <SectionCard title="Theme" colors={colors}>
          <View style={styles.row}>
            <Text style={{ color: colors.text, fontSize: 15 }}>Dark mode</Text>
            <Switch value={data.settings.theme === "dark"} onValueChange={(v) => saveSettings({ theme: v ? "dark" : "light" })} />
          </View>
        </SectionCard>

        <SectionCard title="Reminder" colors={colors}>
          <LabeledInput value={time} onChangeText={setTime} placeholder="20:00" colors={colors} />
          <PrimaryButton
            label="Save reminder"
            onPress={async () => {
              await saveSettings({ reminderTime: time });
              await scheduleDailyReminder(time);
            }}
            colors={colors}
          />
        </SectionCard>

        <SectionCard title="Export" colors={colors}>
          <PrimaryButton
            label="Export journal PDF"
            onPress={() => exportJournalPdf(data.settings.name, data.entries)}
            colors={colors}
          />
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});

