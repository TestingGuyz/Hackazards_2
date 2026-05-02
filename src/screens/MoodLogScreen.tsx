import React, { useMemo, useRef } from "react";
import { Animated, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { LabeledInput, PrimaryButton, SectionCard } from "../components/ui";
import { fetchAISuggestions } from "../services/ai";
import { useApp } from "../store/AppContext";
import { darkTheme, lightTheme } from "../theme";
import { MoodLevel, TAGS, Tag, moodMeta } from "../types/models";

export function MoodLogScreen({ navigation }: any) {
  const { data, todayKey, getEntry, upsertEntryForToday } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const existing = getEntry(todayKey);
  const [mood, setMood] = React.useState<MoodLevel>(existing?.mood || 3);
  const [journal, setJournal] = React.useState(existing?.journal || "");
  const [tags, setTags] = React.useState<Tag[]>(existing?.tags || []);
  const scales = useRef([1, 2, 3, 4, 5].map(() => new Animated.Value(1))).current;

  const moodButtons = useMemo(() => [1, 2, 3, 4, 5] as MoodLevel[], []);
  const toggleTag = (tag: Tag) => setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  const animatePick = (index: number) => {
    Animated.sequence([
      Animated.timing(scales[index], { toValue: 1.15, duration: 120, useNativeDriver: true }),
      Animated.timing(scales[index], { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start();
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SectionCard title="How do you feel today?" colors={colors}>
          <View style={styles.rowBetween}>
            {moodButtons.map((m, i) => (
              <Animated.View key={m} style={{ transform: [{ scale: mood === m ? 1.12 : scales[i] }] }}>
                <Pressable
                  style={[styles.moodBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
                  onPress={() => {
                    setMood(m);
                    animatePick(i);
                  }}
                >
                  <Text style={{ fontSize: 26 }}>{moodMeta[m].emoji}</Text>
                </Pressable>
              </Animated.View>
            ))}
          </View>
          <Text style={[styles.body, { color: colors.text, marginTop: 10 }]}>{moodMeta[mood].label}</Text>
        </SectionCard>

        <SectionCard title="Tags" colors={colors}>
          <View style={styles.wrapRow}>
            {TAGS.map((tag) => (
              <Pressable
                key={tag}
                onPress={() => toggleTag(tag)}
                style={[styles.tag, { borderColor: colors.border, backgroundColor: tags.includes(tag) ? colors.primary : colors.card }]}
              >
                <Text style={{ color: tags.includes(tag) ? "#fff" : colors.text }}>{tag}</Text>
              </Pressable>
            ))}
          </View>
        </SectionCard>

        <SectionCard title="Journal (optional)" colors={colors}>
          <LabeledInput
            value={journal}
            onChangeText={setJournal}
            placeholder="Write your thoughts..."
            colors={colors}
            multiline
          />
          <PrimaryButton
            label="Save mood"
            colors={colors}
            onPress={async () => {
              await upsertEntryForToday({ mood, journal, tags });
              if (mood <= 2) {
                const suggestions = await fetchAISuggestions(tags, mood);
                navigation.replace("AISuggestions", { suggestions });
              } else {
                navigation.goBack();
              }
            }}
          />
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between" },
  wrapRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  body: { fontSize: 15, lineHeight: 22 },
  moodBtn: {
    width: 50,
    height: 50,
    borderWidth: 1,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
  },
  tag: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
});

