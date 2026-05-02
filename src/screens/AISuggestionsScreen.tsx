import React from "react";
import { SafeAreaView, ScrollView, Text, View } from "react-native";
import { PrimaryButton, SectionCard } from "../components/ui";
import { useApp } from "../store/AppContext";
import { darkTheme, lightTheme } from "../theme";
import { Suggestion } from "../types/models";

export function AISuggestionsScreen({ route, navigation }: any) {
  const { data } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const suggestions: Suggestion[] = route.params?.suggestions || [];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SectionCard title="Coping suggestions for now" colors={colors}>
          {suggestions.map((s, i) => (
            <View key={`${s.category}-${i}`} style={{ marginBottom: 12 }}>
              <Text style={{ fontWeight: "700", color: colors.primary, marginBottom: 4 }}>{s.category.toUpperCase()}</Text>
              <Text style={{ color: colors.text, fontSize: 15, lineHeight: 22 }}>{s.text}</Text>
            </View>
          ))}
          <PrimaryButton label="Done" onPress={() => navigation.navigate("Main")} colors={colors} />
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

