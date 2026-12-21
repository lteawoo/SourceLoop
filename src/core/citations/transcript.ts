import type { Page } from "playwright";

export type Cue = { seconds: number; text: string; language?: string | undefined };
export function videoId(uri: string): string | undefined {
  try {
    const url = new URL(uri);
    const id =
      url.hostname === "youtu.be"
        ? url.pathname.slice(1)
        : /^(?:(?:www|m)\.)?youtube(?:-nocookie)?\.com$/.test(url.hostname)
          ? (url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1])
          : undefined;
    return id && /^[\w-]{11}$/.test(id) ? id : undefined;
  } catch {
    return undefined;
  }
}

export function parseTranscript(raw: string): Cue[] {
  const cues: Cue[] = [];
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const clock = /^(?:\d+:)?\d+:\d{2}$/;
  for (let i = 0; i < lines.length; i++) {
    const time = lines[i]!;
    if (!clock.test(time)) continue;
    const seconds = time.split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
    // The accessible transcript can repeat the timestamp in spoken form.
    if (/^\d+\s*(?:초|분|시간|seconds?|minutes?|hours?)(?:[\s,]+.*)?$/i.test(lines[i + 1] ?? "")) i++;
    const text = lines[i + 1];
    if (text && !clock.test(text)) cues.push({ seconds, text });
  }
  return cues;
}

export const compact = (s: string) => s.normalize("NFC").replace(/\s/g, "");

export function matchTranscript(excerpt: string, cues: Cue[]): number | undefined {
  const target = compact(excerpt);
  if (!target) return;
  const parts = cues.map((cue) => compact(cue.text));
  const full = parts.join("");
  const start = full.indexOf(target);
  if (start < 0 || full.indexOf(target, start + 1) >= 0) return;
  let offset = 0;
  for (const [index, part] of parts.entries()) {
    offset += part.length;
    if (offset > start) return cues[index]?.seconds;
  }
}

export async function readYouTubeTranscript(page: Page, id: string): Promise<Cue[]> {
  if (!/^[\w-]{11}$/.test(id)) return [];
  const video = await page.context().newPage();
  try {
    video.setDefaultTimeout(6000);
    await video.goto("https://www.youtube.com/watch?v=" + id + "&autoplay=0", {
      waitUntil: "domcontentloaded",
      timeout: 20000
    });
    await video
      .locator("video")
      .first()
      .evaluate((el) => (el as unknown as { pause(): void }).pause())
      .catch(() => {});
    await video.locator("ytd-watch-metadata #expand:visible").first().click();
    await video
      .getByRole("button", { name: /스크립트 표시|show transcript/i })
      .first()
      .click();
    const panel = video
      .locator("ytd-engagement-panel-section-list-renderer:visible")
      .filter({ hasText: /\d+:\d\d/ })
      .last();
    await panel
      .getByText(/^0:0\d$/)
      .first()
      .waitFor({ state: "attached" })
      .catch(() => {});
    if (videoId(video.url()) !== id) return [];
    const cues = parseTranscript(await panel.innerText());
    const lang = await panel
      .locator("[lang]")
      .first()
      .getAttribute("lang", { timeout: 300 })
      .catch(() => null);
    return lang ? cues.map((cue) => ({ ...cue, language: lang })) : cues;
  } finally {
    await video.close();
  }
}
