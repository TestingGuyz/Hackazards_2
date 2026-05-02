import AsyncStorage from "@react-native-async-storage/async-storage";
import { NavigationContainer, Theme } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { LineChart } from "react-native-chart-kit";

type MoodLevel = 1 | 2 | 3 | 4 | 5;
type ThemeMode = "light" | "dark";
type Tag =
  | "anxious"
  | "lonely"
  | "tired"
  | "grateful"
  | "stressed"
  | "calm"
  | "overwhelmed"
  | "hopeful";
type SuggestionCategory = "breathing" | "journaling" | "activity" | "social";

type MoodEntry = {
  dateKey: string;
  mood: MoodLevel;
  journal?: string;
  tags: Tag[];
};

type Settings = {
  name: string;
  theme: ThemeMode;
  reminderTime: string;
  onboardingComplete: boolean;
};

type Suggestion = {
  category: SuggestionCategory;
  text: string;
};

type AppData = {
  settings: Settings;
  entries: Record<string, MoodEntry>;
};

type RootStackParamList = {
  Main: undefined;
  MoodLog: undefined;
  AISuggestions: { suggestions: Suggestion[] };
  CrisisResources: undefined;
};

type TabParamList = {
  Home: undefined;
  History: undefined;
  Insights: undefined;
  Settings: undefined;
};

const STORAGE_KEY = "mindmate_v1_data";
const TAGS: Tag[] = ["anxious", "lonely", "tired", "grateful", "stressed", "calm", "overwhelmed", "hopeful"];
const moodMeta: Record<MoodLevel, { emoji: string; label: string; color: string }> = {
  1: { emoji: "😞", label: "Terrible", color: "#ef4444" },
  2: { emoji: "🙁", label: "Bad", color: "#f97316" },
  3: { emoji: "😐", label: "Neutral", color: "#facc15" },
  4: { emoji: "🙂", label: "Good", color: "#22c55e" },
  5: { emoji: "😁", label: "Amazing", color: "#14b8a6" },
};

const lightTheme = {
  bg: "#f5f7ff",
  card: "#ffffff",
  text: "#1e1b4b",
  sub: "#4c1d95",
  primary: "#7c3aed",
  border: "#ddd6fe",
};

const darkTheme = {
  bg: "#0f172a",
  card: "#1e293b",
  text: "#e2e8f0",
  sub: "#c4b5fd",
  primary: "#a78bfa",
  border: "#334155",
};

const defaultData: AppData = {
  settings: {
    name: "",
    theme: "light",
    reminderTime: "20:00",
    onboardingComplete: false,
  },
  entries: {},
};

type AppContextType = {
  data: AppData;
  hydrated: boolean;
  todayKey: string;
  saveSettings: (update: Partial<Settings>) => Promise<void>;
  upsertEntry: (entry: Omit<MoodEntry, "dateKey">) => Promise<void>;
  getEntry: (dateKey: string) => MoodEntry | undefined;
};

const AppCtx = createContext<AppContextType | null>(null);
const useApp = () => {
  const ctx = useContext(AppCtx);
  if (!ctx) {
    throw new Error("App context missing");
  }
  return ctx;
};

const toDateKey = (d: Date) => d.toISOString().slice(0, 10);
const getTodayKey = () => toDateKey(new Date());
const getWeekKeys = () => {
  const now = new Date();
  const keys: string[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    keys.push(toDateKey(d));
  }
  return keys;
};
const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const parseReminder = (hhmm: string) => {
  const [hour, minute] = hhmm.split(":").map((x) => parseInt(x, 10));
  return { hour: Number.isNaN(hour) ? 20 : hour, minute: Number.isNaN(minute) ? 0 : minute };
};

async function scheduleDailyReminder(hhmm: string) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const { status } = await Notifications.getPermissionsAsync();
  let finalStatus = status;
  if (status !== "granted") {
    const req = await Notifications.requestPermissionsAsync();
    finalStatus = req.status;
  }
  if (finalStatus !== "granted" || !Device.isDevice) {
    return;
  }
  const { hour, minute } = parseReminder(hhmm);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "MindMate check-in",
      body: "How are you feeling today? Log your mood in under 30 seconds.",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

const fallbackSuggestions = (tags: Tag[]): Suggestion[] => {
  const has = (tag: Tag) => tags.includes(tag);
  const picks: Suggestion[] = [];
  picks.push({
    category: "breathing",
    text: has("anxious") || has("stressed")
      ? "Try 4-4-6 breathing: inhale 4s, hold 4s, exhale 6s for 2 minutes."
      : "Take 10 slow belly breaths while placing your hand on your chest.",
  });
  picks.push({
    category: "journaling",
    text: has("overwhelmed")
      ? "Write 3 tasks: must do, can wait, can drop. Focus only on one must-do."
      : "Journal prompt: What emotion am I feeling, and what does it need right now?",
  });
  picks.push({
    category: has("lonely") ? "social" : "activity",
    text: has("lonely")
      ? "Send one message to someone safe: 'Could we talk for 10 minutes today?'"
      : "Take a 7-minute walk or stretch session to reset body and mood chemistry.",
  });
  return picks;
};

async function fetchAISuggestions(tags: Tag[], mood: MoodLevel): Promise<Suggestion[]> {
  const groqKey = process.env.EXPO_PUBLIC_GROQ_API_KEY;
  const openRouterKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  const prompt = `User mood=${mood} (1 terrible, 5 amazing). Tags=${tags.join(",")}. Return exactly 3 short coping suggestions in JSON array with {category,text}. Categories allowed: breathing,journaling,activity,social.`;
  const tryGroq = async () => {
    if (!groqKey) return null;
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${groqKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.EXPO_PUBLIC_GROQ_MODEL || "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content;
    if (!content) return null;
    return JSON.parse(content) as Suggestion[];
  };
  const tryOpenRouter = async () => {
    if (!openRouterKey) return null;
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openRouterKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.EXPO_PUBLIC_OPENROUTER_MODEL || "meta-llama/llama-3.3-70b-instruct:free",
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content;
    if (!content) return null;
    return JSON.parse(content) as Suggestion[];
  };
  try {
    const result = (await tryGroq()) || (await tryOpenRouter());
    if (result && result.length === 3) {
      return result.map((item) => ({
        category: item.category,
        text: String(item.text || "").trim(),
      }));
    }
  } catch {
    // fallback below
  }
  return fallbackSuggestions(tags);
}

function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(defaultData);
  const [hydrated, setHydrated] = useState(false);
  const todayKey = getTodayKey();

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          setData({ ...defaultData, ...JSON.parse(raw) });
        }
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  const persist = async (next: AppData) => {
    setData(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const saveSettings = async (update: Partial<Settings>) => {
    const next = { ...data, settings: { ...data.settings, ...update } };
    await persist(next);
  };

  const upsertEntry = async (entry: Omit<MoodEntry, "dateKey">) => {
    const next = {
      ...data,
      entries: {
        ...data.entries,
        [todayKey]: {
          dateKey: todayKey,
          ...entry,
        },
      },
    };
    await persist(next);
  };

  const value = useMemo(
    () => ({
      data,
      hydrated,
      todayKey,
      saveSettings,
      upsertEntry,
      getEntry: (dateKey: string) => data.entries[dateKey],
    }),
    [data, hydrated, todayKey]
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

function SectionCard({
  title,
  children,
  colors,
}: {
  title: string;
  children: React.ReactNode;
  colors: typeof lightTheme;
}) {
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.cardTitle, { color: colors.text }]}>{title}</Text>
      {children}
    </View>
  );
}

function OnboardingScreen() {
  const { data, saveSettings } = useApp();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(data.settings.name);
  const [time, setTime] = useState(data.settings.reminderTime);
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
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
            <TextInput
              placeholder="Your name"
              placeholderTextColor={colors.sub}
              value={name}
              onChangeText={setName}
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            />
          </SectionCard>
        )}
        {step === 2 && (
          <SectionCard title="Daily reminder time" colors={colors}>
            <Text style={[styles.body, { color: colors.text }]}>Enter 24h format (e.g. 20:00)</Text>
            <TextInput
              placeholder="20:00"
              placeholderTextColor={colors.sub}
              value={time}
              onChangeText={setTime}
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            />
          </SectionCard>
        )}
        <View style={styles.row}>
          {step > 0 && (
            <Pressable style={[styles.button, { backgroundColor: colors.border }]} onPress={() => setStep(step - 1)}>
              <Text style={[styles.buttonText, { color: colors.text }]}>Back</Text>
            </Pressable>
          )}
          <Pressable
            style={[styles.button, { backgroundColor: colors.primary, marginLeft: step > 0 ? 8 : 0 }]}
            onPress={async () => {
              if (step < 2) {
                setStep(step + 1);
                return;
              }
              await saveSettings({
                onboardingComplete: true,
                name: name.trim(),
                reminderTime: time,
              });
              await scheduleDailyReminder(time);
            }}
          >
            <Text style={[styles.buttonText, { color: "#fff" }]}>{step === 2 ? "Start" : "Next"}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

function HomeScreen({ navigation }: any) {
  const { data, todayKey } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const today = data.entries[todayKey];
  const weekKeys = getWeekKeys();
  const weekEntries = weekKeys.map((k) => data.entries[k]).filter(Boolean) as MoodEntry[];
  const avg = weekEntries.length ? weekEntries.reduce((a, b) => a + b.mood, 0) / weekEntries.length : 0;
  const tagCount: Record<string, number> = {};
  weekEntries.forEach((e) => e.tags.forEach((t) => (tagCount[t] = (tagCount[t] || 0) + 1)));
  const topTag = Object.entries(tagCount).sort((a, b) => b[1] - a[1])[0]?.[0] || "n/a";
  let streak = 0;
  for (let i = weekKeys.length - 1; i >= 0; i -= 1) {
    if (data.entries[weekKeys[i]]) streak += 1;
    else break;
  }
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[styles.title, { color: colors.text }]}>Hi {data.settings.name || "there"} 👋</Text>
        <SectionCard title="Today's check-in" colors={colors}>
          <Text style={[styles.body, { color: colors.text }]}>
            {today ? `Logged: ${moodMeta[today.mood].emoji} ${moodMeta[today.mood].label}` : "How are you feeling today?"}
          </Text>
          <Pressable style={[styles.button, { backgroundColor: colors.primary }]} onPress={() => navigation.navigate("MoodLog")}>
            <Text style={[styles.buttonText, { color: "#fff" }]}>{today ? "Edit Today" : "Log Mood"}</Text>
          </Pressable>
        </SectionCard>
        <SectionCard title="Weekly trend" colors={colors}>
          <LineChart
            data={{
              labels: weekKeys.map((k) => k.slice(5)),
              datasets: [{ data: weekKeys.map((k) => data.entries[k]?.mood || 0) }],
            }}
            width={300}
            height={200}
            yAxisSuffix=""
            chartConfig={{
              backgroundColor: colors.card,
              backgroundGradientFrom: colors.card,
              backgroundGradientTo: colors.card,
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(124,58,237,${opacity})`,
              labelColor: (opacity = 1) => `rgba(120,120,120,${opacity})`,
            }}
            bezier
            style={{ borderRadius: 12 }}
          />
          <Text style={[styles.body, { color: colors.text }]}>7-day streak: {streak} day(s)</Text>
          <Text style={[styles.body, { color: colors.text }]}>Avg mood this week: {avg ? avg.toFixed(1) : "n/a"}</Text>
          <Text style={[styles.body, { color: colors.text }]}>Top tag: {topTag}</Text>
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

function MoodLogScreen({ navigation }: any) {
  const { data, todayKey, getEntry, upsertEntry } = useApp();
  const existing = getEntry(todayKey);
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const [mood, setMood] = useState<MoodLevel>(existing?.mood || 3);
  const [journal, setJournal] = useState(existing?.journal || "");
  const [tags, setTags] = useState<Tag[]>(existing?.tags || []);
  const toggle = (tag: Tag) => setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SectionCard title="How do you feel today?" colors={colors}>
          <View style={[styles.row, { justifyContent: "space-between" }]}>
            {[1, 2, 3, 4, 5].map((m) => (
              <Pressable
                key={m}
                style={[
                  styles.moodBtn,
                  { borderColor: colors.border, transform: [{ scale: mood === m ? 1.15 : 1 }] },
                ]}
                onPress={() => setMood(m as MoodLevel)}
              >
                <Text style={{ fontSize: 26 }}>{moodMeta[m as MoodLevel].emoji}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[styles.body, { color: colors.text, marginTop: 10 }]}>{moodMeta[mood].label}</Text>
        </SectionCard>
        <SectionCard title="Tags" colors={colors}>
          <View style={styles.wrapRow}>
            {TAGS.map((tag) => (
              <Pressable
                key={tag}
                onPress={() => toggle(tag)}
                style={[
                  styles.tag,
                  {
                    borderColor: colors.border,
                    backgroundColor: tags.includes(tag) ? colors.primary : colors.card,
                  },
                ]}
              >
                <Text style={{ color: tags.includes(tag) ? "#fff" : colors.text }}>{tag}</Text>
              </Pressable>
            ))}
          </View>
        </SectionCard>
        <SectionCard title="Journal (optional)" colors={colors}>
          <TextInput
            multiline
            value={journal}
            onChangeText={setJournal}
            placeholder="Write your thoughts..."
            placeholderTextColor={colors.sub}
            style={[styles.input, { minHeight: 120, textAlignVertical: "top", color: colors.text, borderColor: colors.border }]}
          />
          <Pressable
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={async () => {
              await upsertEntry({ mood, journal, tags });
              const suggestions = mood <= 2 ? await fetchAISuggestions(tags, mood) : [];
              if (mood <= 2) {
                navigation.replace("AISuggestions", { suggestions });
              } else {
                navigation.goBack();
              }
            }}
          >
            <Text style={[styles.buttonText, { color: "#fff" }]}>Save mood</Text>
          </Pressable>
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

function AISuggestionsScreen({ route, navigation }: any) {
  const { data } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const suggestions: Suggestion[] = route.params?.suggestions || [];
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SectionCard title="Coping suggestions for now" colors={colors}>
          {suggestions.map((s, i) => (
            <View key={`${s.category}-${i}`} style={{ marginBottom: 12 }}>
              <Text style={[styles.cardTitle, { color: colors.primary }]}>{s.category.toUpperCase()}</Text>
              <Text style={[styles.body, { color: colors.text }]}>{s.text}</Text>
            </View>
          ))}
          <Pressable style={[styles.button, { backgroundColor: colors.primary }]} onPress={() => navigation.navigate("Main")}>
            <Text style={[styles.buttonText, { color: "#fff" }]}>Done</Text>
          </Pressable>
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

function HistoryScreen() {
  const { data } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const markedDates = Object.values(data.entries).reduce<Record<string, any>>((acc, e) => {
    acc[e.dateKey] = {
      customStyles: {
        container: { backgroundColor: moodMeta[e.mood].color, borderRadius: 999 },
        text: { color: "#fff" },
      },
    };
    return acc;
  }, {});
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthEntries = Object.values(data.entries).filter((e) => e.dateKey.startsWith(currentMonth));
  const monthlyAvg = monthEntries.length
    ? (monthEntries.reduce((s, e) => s + e.mood, 0) / monthEntries.length).toFixed(1)
    : "n/a";

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SectionCard title="Mood calendar" colors={colors}>
          <Calendar markingType="custom" markedDates={markedDates} />
        </SectionCard>
        <SectionCard title="Monthly summary" colors={colors}>
          <Text style={[styles.body, { color: colors.text }]}>Entries this month: {monthEntries.length}</Text>
          <Text style={[styles.body, { color: colors.text }]}>Average mood: {monthlyAvg}</Text>
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

function InsightsScreen() {
  const { data } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const byWeekday: Record<number, MoodEntry[]> = {};
  Object.values(data.entries).forEach((entry) => {
    const day = new Date(entry.dateKey).getDay();
    byWeekday[day] = [...(byWeekday[day] || []), entry];
  });
  let worstDay = -1;
  let worstAvg = 10;
  Object.entries(byWeekday).forEach(([day, entries]) => {
    const avg = entries.reduce((s, e) => s + e.mood, 0) / entries.length;
    if (avg < worstAvg) {
      worstAvg = avg;
      worstDay = Number(day);
    }
  });
  const insight = worstDay >= 0 ? `You tend to feel lower on ${weekdays[worstDay]}.` : "Log for a few more days to unlock pattern insights.";

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SectionCard title="Pattern detection" colors={colors}>
          <Text style={[styles.body, { color: colors.text }]}>{insight}</Text>
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

function CrisisResourcesScreen() {
  const { data } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SectionCard title="India mental health helplines" colors={colors}>
          <Text style={[styles.body, { color: colors.text }]}>iCall: 9152987821</Text>
          <Text style={[styles.body, { color: colors.text }]}>Vandrevala Foundation: 1860-2662-345</Text>
          <Text style={[styles.body, { color: colors.text }]}>NIMHANS: 080-46110007</Text>
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingsScreen() {
  const { data, saveSettings } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const [name, setName] = useState(data.settings.name);
  const [time, setTime] = useState(data.settings.reminderTime);
  const dark = data.settings.theme === "dark";
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <SectionCard title="Profile" colors={colors}>
          <TextInput
            value={name}
            onChangeText={setName}
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            placeholder="Your name"
            placeholderTextColor={colors.sub}
          />
          <Pressable style={[styles.button, { backgroundColor: colors.primary }]} onPress={() => saveSettings({ name })}>
            <Text style={[styles.buttonText, { color: "#fff" }]}>Save name</Text>
          </Pressable>
        </SectionCard>
        <SectionCard title="Theme" colors={colors}>
          <View style={[styles.row, { justifyContent: "space-between" }]}>
            <Text style={[styles.body, { color: colors.text }]}>Dark mode</Text>
            <Switch value={dark} onValueChange={(v) => saveSettings({ theme: v ? "dark" : "light" })} />
          </View>
        </SectionCard>
        <SectionCard title="Reminder" colors={colors}>
          <TextInput
            value={time}
            onChangeText={setTime}
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            placeholder="20:00"
            placeholderTextColor={colors.sub}
          />
          <Pressable
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={async () => {
              await saveSettings({ reminderTime: time });
              await scheduleDailyReminder(time);
            }}
          >
            <Text style={[styles.buttonText, { color: "#fff" }]}>Save reminder</Text>
          </Pressable>
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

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

function AppNavigator() {
  const { data } = useApp();
  const colors = data.settings.theme === "light" ? lightTheme : darkTheme;
  const weekKeys = getWeekKeys();
  const terribleStreak = weekKeys
    .map((k) => data.entries[k]?.mood || 0)
    .slice(-3)
    .every((m) => m === 1);
  const [showCrisis, setShowCrisis] = useState(false);
  useEffect(() => {
    if (terribleStreak) setShowCrisis(true);
  }, [terribleStreak]);

  const navTheme: Theme = {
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
    <NavigationContainer theme={navTheme}>
      <Modal visible={showCrisis} transparent animationType="slide" onRequestClose={() => setShowCrisis(false)}>
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>You deserve support right now.</Text>
            <Text style={[styles.body, { color: colors.text, marginBottom: 12 }]}>
              We noticed three difficult days in a row. Consider reaching out to a helpline.
            </Text>
            <Pressable style={[styles.button, { backgroundColor: colors.primary }]} onPress={() => setShowCrisis(false)}>
              <Text style={[styles.buttonText, { color: "#fff" }]}>Okay</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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

export default function App() {
  return (
    <AppProvider>
      <StatusBar style="auto" />
      <AppNavigator />
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 12 },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  cardTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  body: { fontSize: 15, lineHeight: 22 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    marginVertical: 8,
  },
  row: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  wrapRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  button: {
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  buttonText: { fontSize: 16, fontWeight: "700" },
  moodBtn: {
    width: 50,
    height: 50,
    borderWidth: 1,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
  },
  tag: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center", padding: 16 },
  modalCard: { width: "100%", borderRadius: 16, padding: 16 },
});
