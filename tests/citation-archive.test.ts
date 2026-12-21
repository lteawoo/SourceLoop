import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { afterEach, describe, expect, it } from "vitest";
import { initializeWorkspace } from "../src/core/workspace/init-workspace.js";
import { loadWorkspace } from "../src/core/workspace/load-workspace.js";
import { bindNotebook } from "../src/core/notebooks/bind-notebook.js";
import { createQuestionPlan } from "../src/core/runs/question-planner.js";
import { importLatestAnswerIntoRun } from "../src/core/runs/run-qa.js";
import { getExchangeNoteFromArtifact } from "../src/core/vault/notes.js";
import { composeRun } from "../src/core/outputs/compose-run.js";
import { indexSources, resolveCitations } from "../src/core/citations/archive.js";
import { matchTranscript, parseTranscript, videoId } from "../src/core/citations/transcript.js";
import { isNotebookAppUrl, isNotebookPageMatch } from "../src/core/notebooklm/browser-agent.js";
import {
  extractCitationReferencesFromSnapshot,
  isLikelyNotebookLMPlaceholderAnswerText
} from "../src/core/notebooklm/response-extraction.js";
import { ingestSource } from "../src/core/ingest/ingest-source.js";

const roots: string[] = [];
afterEach(async () => {
  for (const dir of roots.splice(0)) await rm(dir, { recursive: true, force: true });
});
const uri = "https://youtu.be/arj7oStGLkU";
const title = "Speaker | TED";
const text = "First paragraph. Second paragraph.";
const cues = [
  { seconds: 0, text: "First paragraph." },
  { seconds: 433, text: "Second paragraph." }
];
const citation = { label: "1", sourceTitle: title, excerpt: "Second paragraph." };

async function setup() {
  const cwd = await mkdtemp(path.join(os.tmpdir(), "sl-archive-"));
  roots.push(cwd);
  await initializeWorkspace({ directory: cwd, force: false });
  const workspace = await loadWorkspace(cwd);
  const { binding } = await bindNotebook({
    cwd,
    name: "test",
    topic: "demo",
    accessMode: "owner",
    notebookUrl: "https://notebook.google.com/notebook/demo"
  });
  return { cwd, workspace, binding };
}

describe("Notebook citation archive", () => {
  it("accepts both hosts but rejects a sign-in landing page or lookalike", () => {
    expect(isNotebookAppUrl("https://notebook.google.com/trynow")).toBe(false);
    expect(isNotebookAppUrl("https://notebook.google.com.example.org/")).toBe(false);
    expect(
      isNotebookPageMatch("https://notebook.google.com/notebook/a", "https://notebooklm.google.com/notebook/a?x=1")
    ).toBe(true);
  });
  it.each(["자료 탐색 중...", "소스에서 검색됨...", "Validating SourceLoop Connection Data..."])("rejects %s", (s) =>
    expect(isLikelyNotebookLMPlaceholderAnswerText(s)).toBe(true)
  );
  it("preserves long evidence verbatim", () => {
    const excerpt = "원문 ".repeat(200);
    expect(
      extractCitationReferencesFromSnapshot([
        { text: "1", ariaLabel: "1: " + title, excerpt, popoverText: excerpt, selector: ".citation-marker" }
      ])[0]
    ).toMatchObject({ excerpt, sourceTitle: title });
  });
  it("matches across cues and rejects ambiguous or absent evidence", () => {
    expect(videoId(uri)).toBe("arj7oStGLkU");
    expect(videoId("https://notyoutube.com/watch?v=arj7oStGLkU")).toBeUndefined();
    expect(parseTranscript("0:00\n0초\nFirst paragraph.\n7:13\n7분 13초\nSecond paragraph.")).toEqual(cues);
    expect(parseTranscript("0:00\nFirst paragraph.\n7:13\nSecond paragraph.")).toEqual(cues);
    expect(
      parseTranscript("0:00\n0 seconds\nFirst paragraph.\n7:13\n7 minutes, 13 seconds\nSecond paragraph.")
    ).toEqual(cues);
    expect(matchTranscript("paragraph. Second", cues)).toBe(0);
    expect(matchTranscript("paragraph.", cues)).toBeUndefined();
    expect(matchTranscript("missing", cues)).toBeUndefined();
  });
  it("links exchange, brief and outline to a single stable Obsidian block and protects existing answers", async () => {
    const { cwd, workspace, binding } = await setup();
    const [source] = await indexSources(workspace, binding, [{ title, text, uri, cues }], true);
    const [again] = await indexSources(
      workspace,
      binding,
      [{ title, text, uri: "https://www.youtube.com/watch?v=arj7oStGLkU" }],
      true
    );
    expect(again?.id).toBe(source?.id);
    const plan = await createQuestionPlan({ cwd, topic: "demo", notebookBindingId: binding.id, maxQuestions: 1 });
    const input = {
      cwd,
      runId: plan.run.id,
      questionId: plan.batch.questions[0]!.id,
      answer: { answer: "Answer[1]\n\n💡 Continue?", citations: [citation], answerSource: "notebooklm" as const }
    };
    const { exchange } = await importLatestAnswerIntoRun(input);
    expect(exchange.followUp).toBe("💡 Continue?");
    expect(exchange.answer).toBe("Answer[1]");
    await expect(importLatestAnswerIntoRun(input)).rejects.toThrow(/Already archived/);
    const c = exchange.citations[0]!;
    expect(c).toMatchObject({
      resolutionStatus: "resolved",
      sourceId: source!.id,
      startSeconds: 433,
      matchMethod: "unique_caption_text",
      captionLanguage: "und"
    });
    await resolveCitations(workspace, binding.id, [citation]);
    await indexSources(workspace, binding, [{ title, text: "New version", uri }], true);
    const note = await readFile(path.join(cwd, "vault", c.sourceNote + ".md"), "utf8");
    expect(note.split("^" + c.segmentId)).toHaveLength(2);
    expect(note).toContain("&t=433s");
    const paths = [getExchangeNoteFromArtifact(workspace, exchange).absolutePath];
    for (const format of ["brief", "outline"] as const)
      paths.push((await composeRun({ cwd, runId: input.runId, format })).markdownPath);
    for (const file of paths) expect(await readFile(file, "utf8")).toContain(c.sourceNote + "#^" + c.segmentId);
  });
  it("does not guess identity from title or use another notebook's index", async () => {
    const { workspace, binding } = await setup();
    await indexSources(
      workspace,
      binding,
      [
        { title, text, uri },
        { title, text, uri: "https://example.org/" }
      ],
      true
    );
    expect((await resolveCitations(workspace, binding.id, [citation]))[0]?.resolutionStatus).toBe("ambiguous");
    expect((await resolveCitations(workspace, "other", [citation]))[0]?.resolutionStatus).toBe("unresolved");
  });
  it("preserves a PDF URI without decoding binary data and links to its synced text", async () => {
    const { cwd, workspace, binding } = await setup();
    const file = path.join(cwd, "example.pdf");
    await writeFile(file, "%PDF-1.7 binary");
    const { source, outputPath } = await ingestSource({ cwd, input: file });
    expect(await readFile(outputPath, "utf8")).not.toContain("binary");
    await indexSources(workspace, binding, [{ title, text, uri: file }]);
    expect((await resolveCitations(workspace, binding.id, [citation]))[0]?.sourceId).toBe(source.id);
  });
});
