import { MoodEntry } from "../types/models";

export const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const toDateKey = (d: Date) => d.toISOString().slice(0, 10);
export const getTodayKey = () => toDateKey(new Date());

export const getWeekKeys = () => {
  const now = new Date();
  const keys: string[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    keys.push(toDateKey(d));
  }
  return keys;
};

export const getWeeklyStats = (entries: Record<string, MoodEntry>) => {
  const weekKeys = getWeekKeys();
  const weekEntries = weekKeys.map((k) => entries[k]).filter(Boolean) as MoodEntry[];
  const avgMood = weekEntries.length ? weekEntries.reduce((a, b) => a + b.mood, 0) / weekEntries.length : 0;
  const tagCount: Record<string, number> = {};
  weekEntries.forEach((e) => e.tags.forEach((t) => (tagCount[t] = (tagCount[t] || 0) + 1)));
  const topTag = Object.entries(tagCount).sort((a, b) => b[1] - a[1])[0]?.[0] || "n/a";
  let streak = 0;
  for (let i = weekKeys.length - 1; i >= 0; i -= 1) {
    if (entries[weekKeys[i]]) streak += 1;
    else break;
  }
  return { weekKeys, weekEntries, avgMood, topTag, streak };
};

