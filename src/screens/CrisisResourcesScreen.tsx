import React from "react";
import { Linking, SafeAreaView, ScrollView, Text, View } from "react-native";
import { PrimaryButton, SectionCard } from "../components/ui";
import { useApp } from "../store/AppContext";
import { darkTheme, lightTheme } from "../theme";

const helplines = [
  { name: "iCall", number: "9152987821" },
  { name: "Vandrevala Foundation", number: "1860-2662-345" },
  { name: "NIMHANS", number: "080-46110007" },
];

export function CrisisResourcesScreen() {
  const { data } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SectionCard title="India mental health helplines" colors={colors}>
          {helplines.map((item) => (
            <View key={item.name} style={{ marginBottom: 12 }}>
              <Text style={{ color: colors.text, fontSize: 16, fontWeight: "700" }}>{item.name}</Text>
              <Text style={{ color: colors.text, marginBottom: 6 }}>{item.number}</Text>
              <PrimaryButton label="Call now" onPress={() => Linking.openURL(`tel:${item.number}`)} colors={colors} />
            </View>
          ))}
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

