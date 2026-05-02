import { MoodLevel, Suggestion, Tag } from "../types/models";

export const fallbackSuggestions = (tags: Tag[]): Suggestion[] => {
  const has = (tag: Tag) => tags.includes(tag);
  return [
    {
      category: "breathing",
      text:
        has("anxious") || has("stressed")
          ? "Try 4-4-6 breathing: inhale 4s, hold 4s, exhale 6s for 2 minutes."
          : "Take 10 slow belly breaths while placing your hand on your chest.",
    },
    {
      category: "journaling",
      text:
        has("overwhelmed")
          ? "Write 3 tasks: must do, can wait, can drop. Focus only on one must-do."
          : "Prompt: What emotion am I feeling, and what does it need right now?",
    },
    {
      category: has("lonely") ? "social" : "activity",
      text: has("lonely")
        ? "Send one message to someone safe: 'Could we talk for 10 minutes today?'"
        : "Take a 7-minute walk or stretch session to reset your body.",
    },
  ];
};

const parseSuggestionResponse = (content: string): Suggestion[] | null => {
  try {
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed) || parsed.length !== 3) return null;
    return parsed.map((item) => ({
      category: item.category,
      text: String(item.text || "").trim(),
    }));
  } catch {
    return null;
  }
};

async function withTimeout<T>(promise: Promise<T>, ms = 6000): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => reject(new Error("AI timeout")), ms);
    promise
      .then((v) => resolve(v))
      .catch((e) => reject(e))
      .finally(() => clearTimeout(id));
  });
}

export async function fetchAISuggestions(tags: Tag[], mood: MoodLevel): Promise<Suggestion[]> {
  const prompt = `Mood=${mood} (1 terrible to 5 amazing). Tags=${tags.join(",")}. Return strict JSON array of exactly 3 objects: {category,text}. categories in [breathing,journaling,activity,social].`;
  const groqKey = process.env.EXPO_PUBLIC_GROQ_API_KEY;
  const openRouterKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;

  try {
    if (groqKey) {
      const groqResponse = await withTimeout(
        fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { Authorization: `Bearer ${groqKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: process.env.EXPO_PUBLIC_GROQ_MODEL || "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.7,
          }),
        })
      );
      if (groqResponse.ok) {
        const data = await groqResponse.json();
        const parsed = parseSuggestionResponse(data?.choices?.[0]?.message?.content || "");
        if (parsed) return parsed;
      }
    }

    if (openRouterKey) {
      const openRouterResponse = await withTimeout(
        fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: { Authorization: `Bearer ${openRouterKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: process.env.EXPO_PUBLIC_OPENROUTER_MODEL || "meta-llama/llama-3.3-70b-instruct:free",
            messages: [{ role: "user", content: prompt }],
          }),
        })
      );
      if (openRouterResponse.ok) {
        const data = await openRouterResponse.json();
        const parsed = parseSuggestionResponse(data?.choices?.[0]?.message?.content || "");
        if (parsed) return parsed;
      }
    }
  } catch {
    // fallthrough to deterministic suggestions
  }
  return fallbackSuggestions(tags);
}

