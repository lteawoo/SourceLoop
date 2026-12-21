import { syncSources } from "../core/citations/sync.js";
import { loadChromeAttachTarget } from "../core/attach/manage-targets.js";
import { defaultNotebookBrowserSessionFactory } from "../core/notebooklm/browser-agent.js";
import { loadNotebookBinding } from "../core/runs/load-artifacts.js";
import { Command } from "commander";
import {
  declareNotebookSourceManifest,
  listNotebookSourceManifests,
  loadNotebookSourceManifest
} from "../core/notebooks/manage-notebook-source-manifests.js";
import { writeJsonOutput, writeTextOutput } from "../lib/cli-output.js";

export const notebookSourceCommand = new Command("notebook-source").description(
  "Declare and inspect NotebookLM-backed source manifests"
);

notebookSourceCommand
  .command("declare")
  .description("Declare an existing NotebookLM source bundle for a topic-bound notebook")
  .requiredOption("--topic-id <topic-id>", "topic id")
  .requiredOption("--notebook <binding-id>", "notebook binding id")
  .requiredOption("--kind <kind>", "source bundle kind")
  .requiredOption("--title <title>", "manifest display title")
  .option("--description <description>", "manifest description")
  .option("--item-count <count>", "optional bundle item count", parsePositiveInteger)
  .option("--ref <ref>", "reference URL or note", collectValue, [])
  .option("--force", "overwrite an existing manifest with the same id", false)
  .option("--json", "emit machine-readable JSON", false)
  .action(
    async (options: {
      topicId: string;
      notebook: string;
      kind: string;
      title: string;
      description?: string;
      itemCount?: number;
      ref: string[];
      force: boolean;
      json: boolean;
    }) => {
      const result = await declareNotebookSourceManifest({
        topicId: options.topicId,
        notebookBindingId: options.notebook,
        kind: options.kind,
        title: options.title,
        ...(options.description ? { description: options.description } : {}),
        ...(options.itemCount !== undefined ? { itemCount: options.itemCount } : {}),
        ...(options.ref.length ? { refs: options.ref } : {}),
        force: options.force
      });

      if (options.json) {
        writeJsonOutput(result);
        return;
      }

      writeTextOutput(`Declared notebook source manifest ${result.manifest.id} at ${result.markdownPath}`);
    }
  );

notebookSourceCommand
  .command("list")
  .description("List notebook-backed source manifests in the current workspace")
  .option("--json", "emit machine-readable JSON", false)
  .action(async (options: { json: boolean }) => {
    const manifests = await listNotebookSourceManifests();
    if (options.json) {
      writeJsonOutput({ manifests });
      return;
    }
    if (manifests.length === 0) {
      writeTextOutput("No notebook source manifests found.");
      return;
    }
    for (const manifest of manifests) {
      writeTextOutput(`${manifest.id}\t${manifest.topicId}\t${manifest.notebookBindingId}\t${manifest.title}`);
    }
  });

notebookSourceCommand
  .command("show")
  .description("Show one notebook-backed source manifest")
  .argument("<manifest-id>", "manifest id")
  .option("--json", "emit machine-readable JSON", false)
  .action(async (manifestId: string, options: { json: boolean }) => {
    const { manifest } = await loadNotebookSourceManifest(manifestId);
    writeJsonOutput({ manifest });
  });

function parsePositiveInteger(value: string): number {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Expected a positive integer, received "${value}".`);
  }
  return parsed;
}

function collectValue(value: string, previous: string[]): string[] {
  return [...previous, value.trim()].filter(Boolean);
}

notebookSourceCommand
  .command("sync")
  .description("Archive the current notebook's visible sources and build its citation index")
  .requiredOption("--notebook <binding-id>", "notebook binding")
  .option("--timestamps", "open YouTube transcripts in this Chrome session to match video times")
  .option("--json", "emit machine-readable JSON")
  .action(async (options: { notebook: string; timestamps?: boolean; json?: boolean }) => {
    const { workspace, binding } = await loadNotebookBinding(options.notebook);
    if (!binding.attachTargetId) throw new Error("This notebook needs an attached Chrome target.");
    const { target } = await loadChromeAttachTarget(binding.attachTargetId);
    const session = await defaultNotebookBrowserSessionFactory.createSession({ target });
    try {
      await session.preflight(binding.notebookUrl);
      if (!session.scanSources) throw new Error("Browser source scanning unavailable");
      const sources = await session.scanSources(Boolean(options.timestamps));
      const results = await syncSources(workspace, binding, sources);
      if (options.json) writeJsonOutput(results);
      else for (const item of results) writeTextOutput(item.title + " — " + item.characters + " characters, " + item.cues + " cues");
    } finally {
      await session.close();
    }
  });
