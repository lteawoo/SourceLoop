import { createHash } from "node:crypto";
import { appendFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { writeJsonFile } from "../../lib/write-json.js";
import { sourceDocumentSchema, type SourceDocument } from "../../schemas/source.js";
import type { CitationReference } from "../../schemas/run.js";
import type { NotebookBinding } from "../../schemas/notebook.js";
import type { LoadedWorkspace } from "../workspace/load-workspace.js";
import { getVaultPaths } from "../vault/paths.js";
import { getSourceNote } from "../vault/notes.js";
import { toFrontmatterMarkdown } from "../ingest/frontmatter.js";
import type { ScannedSource } from "./scan.js";
import { compact, matchTranscript, videoId } from "./transcript.js";

const entry = z.object({
  source: sourceDocumentSchema,
  title: z.string(),
  text: z.string(),
  cues: z.array(
    z.object({ seconds: z.number().int().nonnegative(), text: z.string(), language: z.string().optional() })
  )
});
type Entry = z.infer<typeof entry>;
const hash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 20);
const catalog = (ws: LoadedWorkspace, id: string) =>
  path.join(ws.rootDir, ".sourceloop", "source-index", hash(id) + ".json");

export async function readIndex(ws: LoadedWorkspace, id: string): Promise<Entry[]> {
  try {
    return entry.array().parse(JSON.parse(await readFile(catalog(ws, id), "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export function canonicalSourceUri(uri: string) {
  const id = videoId(uri);
  return id ? "https://www.youtube.com/watch?v=" + id : uri;
}

export async function indexSources(
  ws: LoadedWorkspace,
  binding: NotebookBinding,
  scans: ScannedSource[],
  replace = false
) {
  const dir = getVaultPaths(ws).sourcesDir;
  await mkdir(dir, { recursive: true });
  const existing = new Map<string, SourceDocument>();
  for (const name of (await readdir(dir)).filter((n) => n.endsWith(".json"))) {
    const source = sourceDocumentSchema.safeParse(JSON.parse(await readFile(path.join(dir, name), "utf8")));
    if (source.success) existing.set(canonicalSourceUri(source.data.sourceUri), source.data);
  }
  const old = await readIndex(ws, binding.id);
  const entries: Entry[] = replace ? [] : [...old];
  const updated: Entry[] = [];
  for (const scan of scans) {
    const uri = scan.uri
      ? canonicalSourceUri(scan.uri)
      : binding.notebookUrl + "#source-" + hash(scan.title + "\n" + scan.text);
    const source =
      existing.get(uri) ??
      sourceDocumentSchema.parse({
        id: "src_" + hash(uri),
        title: scan.title,
        type: scan.uri ? "url" : "transcript",
        sourceUri: uri,
        capturedAt: new Date().toISOString(),
        topicTags: []
      });
    const file = getSourceNote(ws, source).absolutePath;
    if (!existing.has(uri)) {
      await writeJsonFile(path.join(dir, source.id + ".json"), source);
      existing.set(uri, source);
    }
    const header = toFrontmatterMarkdown(
      { type: "source", title: source.title, aliases: [source.id], created: source.capturedAt },
      "# " + source.title + "\n\n" + source.sourceUri
    );
    await writeFile(file, header, { flag: "wx" }).catch((error) => {
      if (error.code !== "EEXIST") throw error;
    });
    if (scan.text) await appendBlock(file, "snapshot-" + hash(scan.text), "Source text", scan.text);
    const previous = old.find((e) => e.source.id === source.id);
    const item = {
      source,
      title: scan.title,
      text: replace ? scan.text : scan.text || previous?.text || "",
      cues: scan.cues ?? (previous && (!scan.text || previous.text === scan.text) ? previous.cues : [])
    };
    updated.push(item);
    const index = entries.findIndex((e) => e.source.id === source.id);
    if (index < 0) entries.push(item);
    else entries[index] = item;
  }
  const target = catalog(ws, binding.id);
  await mkdir(path.dirname(target), { recursive: true });
  await writeJsonFile(target, entries);
  return updated.map((e) => ({
    id: e.source.id,
    title: e.title,
    uri: e.source.sourceUri,
    characters: e.text.length,
    cues: e.cues.length
  }));
}

async function appendBlock(file: string, id: string, heading: string, text: string) {
  const content = await readFile(file, "utf8");
  if (content.split("\n").includes("^" + id)) return;
  const quote = text
    .trim()
    .split(/\r?\n/)
    .map((line) => "> " + line)
    .join("\n");
  await appendFile(file, "\n\n## " + heading + "\n\n" + quote + "\n\n^" + id + "\n");
}

export async function resolveCitations(ws: LoadedWorkspace, bindingId: string, citations: CitationReference[]) {
  const entries = await readIndex(ws, bindingId);
  const results: CitationReference[] = [];
  for (const citation of citations) {
    if (citation.resolutionStatus === "resolved") {
      results.push(citation);
      continue;
    }
    if (!citation.excerpt || !citation.sourceTitle) {
      results.push({ ...citation, resolutionStatus: "unresolved" });
      continue;
    }
    const text = compact(citation.excerpt);
    const matches = entries.filter((e) => e.title === citation.sourceTitle && text && compact(e.text).includes(text));
    const match = matches[0];
    if (!match || matches.length > 1) {
      results.push({ ...citation, resolutionStatus: matches.length ? "ambiguous" : "unresolved" });
      continue;
    }
    const file = getSourceNote(ws, match.source).absolutePath;
    const sourceNote = path.relative(getVaultPaths(ws).vaultRoot, file).replace(/\\/g, "/").replace(/\.md$/, "");

    const seconds = matchTranscript(text, match.cues);
    const id = videoId(match.source.sourceUri);
    const href =
      id && seconds !== undefined ? canonicalSourceUri(match.source.sourceUri) + "&t=" + seconds + "s" : undefined;
    const segmentId = "segment-" + hash(text + "\n" + (seconds ?? ""));
    const time = seconds === undefined ? "" : Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    await appendBlock(file, segmentId, href ? "[▶ " + time + "](" + href + ")" : "Evidence", citation.excerpt);
    results.push({
      ...citation,
      sourceId: match.source.id,
      sourceNote,
      segmentId,
      resolutionStatus: "resolved",
      ...(href
        ? {
            href,
            startSeconds: seconds,
            matchMethod: "unique_caption_text",
            captionLanguage: match.cues[0]?.language ?? "und"
          }
        : {})
    });
  }
  return results;
}

export function citationLink(c: CitationReference | undefined): string | undefined {
  if (!c?.sourceNote || !c.segmentId || c.resolutionStatus !== "resolved") return;
  return "[[" + c.sourceNote + "#^" + c.segmentId + "|" + c.label + "]]";
}

export function renderCitations(text: string, citations: CitationReference[], local = false): string {
  return text.replace(/\[(\d+)\]/g, (marker, label: string, offset: number) => {
    const citation = citations.find((c) => c.label === label);
    if (!citation) return marker;
    const direct = citationLink(citation);
    const link = direct ? "\\[" + direct + "\\]" : local ? "[[#^citation-" + label + "|[" + label + "]]]" : marker;
    return (offset && !/\s/.test(text[offset - 1]!) ? " " : "") + link;
  });
}
