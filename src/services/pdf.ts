import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { MoodEntry, moodMeta } from "../types/models";

export async function exportJournalPdf(name: string, entries: Record<string, MoodEntry>) {
  const sorted = Object.values(entries).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  const rows = sorted
    .map(
      (entry) => `
      <tr>
        <td>${entry.dateKey}</td>
        <td>${moodMeta[entry.mood].label}</td>
        <td>${entry.tags.join(", ") || "-"}</td>
        <td>${(entry.journal || "").replace(/</g, "&lt;").replace(/>/g, "&gt;") || "-"}</td>
      </tr>`
    )
    .join("");

  const html = `
    <html>
      <body style="font-family: Arial, sans-serif; padding: 24px;">
        <h1>MindMate Journal Export</h1>
        <p>User: ${name || "Anonymous"}</p>
        <table border="1" cellspacing="0" cellpadding="8" style="border-collapse: collapse; width: 100%;">
          <thead>
            <tr><th>Date</th><th>Mood</th><th>Tags</th><th>Journal</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </body>
    </html>
  `;

  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "MindMate Journal Export" });
  }
}

