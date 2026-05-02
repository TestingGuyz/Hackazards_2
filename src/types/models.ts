export type MoodLevel = 1 | 2 | 3 | 4 | 5;
export type ThemeMode = "light" | "dark";

export type Tag =
  | "anxious"
  | "lonely"
  | "tired"
  | "grateful"
  | "stressed"
  | "calm"
  | "overwhelmed"
  | "hopeful";

export type SuggestionCategory = "breathing" | "journaling" | "activity" | "social";

export type MoodEntry = {
  dateKey: string;
  mood: MoodLevel;
  journal?: string;
  tags: Tag[];
};

export type Suggestion = {
  category: SuggestionCategory;
  text: string;
};

export type Settings = {
  name: string;
  theme: ThemeMode;
  reminderTime: string;
  onboardingComplete: boolean;
};

export type AppData = {
  settings: Settings;
  entries: Record<string, MoodEntry>;
};

export type RootStackParamList = {
  Main: undefined;
  MoodLog: undefined;
  AISuggestions: { suggestions: Suggestion[] };
  CrisisResources: undefined;
};

export type TabParamList = {
  Home: undefined;
  History: undefined;
  Insights: undefined;
  Settings: undefined;
};

export const TAGS: Tag[] = ["anxious", "lonely", "tired", "grateful", "stressed", "calm", "overwhelmed", "hopeful"];

export const moodMeta: Record<MoodLevel, { emoji: string; label: string; color: string }> = {
  1: { emoji: "😞", label: "Terrible", color: "#ef4444" },
  2: { emoji: "🙁", label: "Bad", color: "#f97316" },
  3: { emoji: "😐", label: "Neutral", color: "#facc15" },
  4: { emoji: "🙂", label: "Good", color: "#22c55e" },
  5: { emoji: "😁", label: "Amazing", color: "#14b8a6" },
};

export const defaultData: AppData = {
  settings: {
    name: "",
    theme: "light",
    reminderTime: "20:00",
    onboardingComplete: false,
  },
  entries: {},
};

