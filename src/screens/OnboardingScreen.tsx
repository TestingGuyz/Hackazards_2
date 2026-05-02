import React, { useState } from "react";
import { SafeAreaView, StyleSheet, Text, View } from "react-native";
import { PrimaryButton, LabeledInput, SectionCard } from "../components/ui";
import { scheduleDailyReminder } from "../services/notifications";
import { useApp } from "../store/AppContext";
import { darkTheme, lightTheme } from "../theme";

export function OnboardingScreen() {
  const { data, saveSettings } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const [step, setStep] = useState(0);
  const [name, setName] = useState(data.settings.name);
  const [time, setTime] = useState(data.settings.reminderTime);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]}>
      <View style={{ flex: 1, padding: 20 }}>
        {step === 0 && (
          <SectionCard title="Welcome to MindMate" colors={colors}>
            <Text style={[styles.body, { color: colors.text }]}>
              A calm daily companion to track your mood, spot patterns, and get coping support.
            </Text>
          </SectionCard>
        )}
        {step === 1 && (
          <SectionCard title="What should we call you?" colors={colors}>
            <LabeledInput value={name} onChangeText={setName} placeholder="Your name" colors={colors} />
          </SectionCard>
        )}
        {step === 2 && (
          <SectionCard title="Daily reminder time" colors={colors}>
            <Text style={[styles.body, { color: colors.text }]}>Enter 24h time (example: 20:00)</Text>
            <LabeledInput value={time} onChangeText={setTime} placeholder="20:00" colors={colors} />
          </SectionCard>
        )}
        <View style={styles.row}>
          {step > 0 ? <PrimaryButton label="Back" onPress={() => setStep(step - 1)} colors={colors} secondary /> : null}
          <View style={{ flex: 1, marginLeft: step > 0 ? 8 : 0 }}>
            <PrimaryButton
              label={step === 2 ? "Start" : "Next"}
              onPress={async () => {
                if (step < 2) return setStep(step + 1);
                await saveSettings({ onboardingComplete: true, name: name.trim(), reminderTime: time });
                await scheduleDailyReminder(time);
              }}
              colors={colors}
            />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { fontSize: 15, lineHeight: 22 },
  row: { flexDirection: "row", alignItems: "center" },
});

