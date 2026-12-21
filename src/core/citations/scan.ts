import type { Page } from "playwright";
import { readYouTubeTranscript, videoId, type Cue } from "./transcript.js";

export type ScannedSource = { title: string; text: string; uri?: string; cues?: Cue[] };

export async function scanNotebookSources(page: Page, timestamps: boolean): Promise<ScannedSource[]> {
  const titles = page.locator('[data-testid="source-item-title"]');
  await titles.first().waitFor({ timeout: 8000 });
  const results: ScannedSource[] = [];
  for (const [index, title] of (await titles.allInnerTexts()).entries()) {
    const item = titles.nth(index);
    if ((await item.innerText()) !== title) throw new Error("Notebook sources changed during sync.");
    const row = page.locator('[data-testid="source-item"]').nth(index);
    if ((await row.locator("mat-progress-spinner").count()) || (await row.getAttribute("data-error")) === "true") {
      results.push({ title, text: "" });
      continue;
    }
    await item.click({ timeout: 5000 });
    const close = page.locator("button").filter({ hasText: "collapse_content" }).first();
    const rows = page.locator(".elements-container > labs-tailwind-doc-viewer .paragraph[data-start-index]");
    try {
      await close.waitFor({ timeout: 5000 });
      await rows
        .first()
        .waitFor({ timeout: 7000 })
        .catch(() => {});
      const text = (await rows.allInnerTexts()).join("\n");
      const frame = page.locator('iframe[src*="youtube"]').first();
      const id = (await frame.count()) ? videoId((await frame.getAttribute("src")) ?? "") : undefined;
      const cues = id && timestamps ? await readYouTubeTranscript(page, id).catch(() => []) : [];
      results.push({
        title: title.trim(),
        text,
        ...(id ? { uri: "https://www.youtube.com/watch?v=" + id } : {}),
        ...(cues.length ? { cues } : {})
      });
    } finally {
      await close.click({ timeout: 5000 });
      await close.waitFor({ state: "hidden", timeout: 5000 });
    }
  }
  return results;
}
