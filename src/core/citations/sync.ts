import path from "node:path";
import type { NotebookBinding } from "../../schemas/notebook.js";
import type { LoadedWorkspace } from "../workspace/load-workspace.js";
import { listManagedNotebookImports } from "../notebooks/manage-managed-notebooks.js";
import { indexSources } from "./archive.js";
import type { ScannedSource } from "./scan.js";

export async function syncSources(ws: LoadedWorkspace, binding: NotebookBinding, scans: ScannedSource[]) {
  const imports = (await listManagedNotebookImports(ws.rootDir)).filter(
    (item) => item.notebookBindingId === binding.id && item.status === "imported"
  );
  const mapped = scans.map((scan) => {
    if (scan.uri || scans.filter((s) => s.title === scan.title).length > 1) return scan;
    const candidates = imports.filter(
      (item) =>
        item.title === scan.title || (item.importKind === "file_upload" && path.basename(item.sourceUri) === scan.title)
    );
    if (candidates.length === 1 && candidates[0]) return { ...scan, uri: candidates[0].sourceUri };
    return scan;
  });
  return indexSources(ws, binding, mapped, true);
}
