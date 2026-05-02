import { MoodEntry } from "../types/models";
import { weekdays } from "./date";

export const getWorstWeekdayInsight = (entries: Record<string, MoodEntry>) => {
  const grouped: Record<number, MoodEntry[]> = {};
  Object.values(entries).forEach((entry) => {
    const day = new Date(entry.dateKey).getDay();
    grouped[day] = [...(grouped[day] || []), entry];
  });
  let worstDay = -1;
  let worstAvg = 10;
  Object.entries(grouped).forEach(([day, dayEntries]) => {
    const avg = dayEntries.reduce((sum, e) => sum + e.mood, 0) / dayEntries.length;
    if (avg < worstAvg) {
      worstAvg = avg;
      worstDay = Number(day);
    }
  });
  if (worstDay < 0) {
    return "Log for a few more days to unlock pattern insights.";
  }
  return `You tend to feel lower on ${weekdays[worstDay]}.`;
};

export const hasThreeTerribleInRow = (entries: Record<string, MoodEntry>) => {
  const keys = Object.keys(entries).sort();
  if (keys.length < 3) return false;
  const lastThree = keys.slice(-3).map((k) => entries[k]?.mood);
  return lastThree.every((m) => m === 1);
};

