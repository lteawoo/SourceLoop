# Test Plan

## Test Goal

Validate that SourceLoop can run the topic-first NotebookLM workflow end to end and leave behind an Obsidian-friendly Markdown archive that is readable, linked, and reusable.

## Scope

User-facing flows in scope:

- Workspace initialization
- Workspace status and doctor diagnostics
- Topic creation and inspection
- Topic-linked source ingest
- Managed notebook creation
- Managed notebook source import
- Chrome attach registration and validation
- Topic notebook binding
- Deep question planning
- NotebookLM run execution
- Markdown archive inspection in Obsidian

System areas in scope:

- `src/core/topics`
- `src/core/ingest`
- `src/core/attach`
- `src/core/notebooks`
- `src/core/runs`
- `src/core/notebooklm`
- Markdown rendering and archive link generation

## Priority

- High: attached Chrome execution, run completion, archive generation, broken-link risk
- Medium: topic state transitions, planner quality, corpus metadata consistency
- Low: optional output generation, markdown cosmetics, older legacy notebook-first fallback

## Automated Verification

Run:

```bash
pnpm build
pnpm test
```

Expected:

- TypeScript build succeeds
- Vitest suite passes
- Topic-first workflow tests pass
- Status/doctor summary tests pass
- JSON output tests for representative commands pass
- Attach lifecycle tests pass
- Markdown output assertions pass

## Manual Verification

## Exact Command Walkthrough

This is the concrete command sequence used during real manual testing in this repo.

### 0. Build the CLI

Run:

```bash
cd /Users/twlee/projects/SourceLoop
pnpm build
pnpm test
pnpm link --global
```

### 1. Create a fresh workspace

Run:

```bash
mkdir -p /Users/twlee/projects/SourceLoop/tmp/demo-workspace
cd /Users/twlee/projects/SourceLoop/tmp/demo-workspace
sourceloop init --ai codex
```

Check:

- `.sourceloop/config.json` exists
- `vault/` subdirectories exist
- `.codex/skills/sourceloop-operator/SKILL.md` exists

Optional operator check:

```bash
sourceloop status
sourceloop doctor
```

### 2. Create the topic

Run:

```bash
sourceloop topic create \
  --name "Professional Web Design with Claude Code"

sourceloop topic list
```

Expected topic id:

```text
topic-professional-web-design-with-claude-code
```

### 3. Ingest a local source

Run:

```bash
echo "Professional Web Design with Claude Code notes" > research-notes.md

sourceloop ingest research-notes.md \
  --topic topic-professional-web-design-with-claude-code
```

Capture the emitted `source-id` if you plan to import that specific local source into the managed notebook.

### 4. Launch an isolated Chrome research profile

Run:

```bash
sourceloop chrome launch --name test-chrome
```

Then:

- wait for Chrome to open
- sign in to Google manually inside that launched profile
- keep using the launched research profile, not your default personal Chrome profile

Optional check:

```bash
sourceloop attach show attach-test-chrome
```

### 5. Validate NotebookLM home access

Run:

```bash
sourceloop attach validate attach-test-chrome
```

Check:

- validation completes
- shell prompt returns
- attached Chrome stays open

Optional notebook-specific validation:

```bash
sourceloop attach validate \
  attach-test-chrome \
  --notebook-url "https://notebooklm.google.com/notebook/<real-notebook-id>"
```

### 6. Create a managed notebook

Run:

```bash
sourceloop notebook-create \
  --name "Claude Code Web Design" \
  --topic-id topic-professional-web-design-with-claude-code \
  --attach-target attach-test-chrome
```

Check:

- notebook binding note/json exists
- managed notebook setup note/json exists
- topic corpus now includes the notebook binding

### 7. Import managed sources into the notebook

Run at least one local-source import and one remote URL import:

```bash
sourceloop notebook-import \
  --notebook <managed-notebook-binding-id> \
  --source-id <source-id>

sourceloop notebook-import \
  --notebook <managed-notebook-binding-id> \
  --url "https://youtube.com/watch?v=<real-video-id>"
```

Check:

- `vault/notebook-imports/*.md` and `*.json` are created
- imported items move topic readiness toward `ready_for_planning`
- queued or failed imports are visible in `sourceloop doctor`

### 8. Create a notebook binding instead when reusing an existing notebook

Run:

```bash
sourceloop notebook-bind \
  --name "Claude Code Web Design" \
  --topic-id topic-professional-web-design-with-claude-code \
  --url "https://notebooklm.google.com/notebook/<real-notebook-id>" \
  --attach-target attach-test-chrome
```

### 9. Declare the notebook-backed source bundle when NotebookLM already contains the real source set

Run:

```bash
sourceloop notebook-source declare \
  --topic-id topic-professional-web-design-with-claude-code \
  --notebook notebook-claude-code-web-design \
  --kind youtube-playlist \
  --title "Professional Web Design with Claude Code source set" \
  --ref "https://youtube.com/playlist?list=<real-playlist-id>"
```

### 10. Create a question plan

Run:

```bash
sourceloop plan \
  topic-professional-web-design-with-claude-code
```

Capture the printed `run-id`.

Optional smaller planning scope:

```bash
sourceloop plan \
  topic-professional-web-design-with-claude-code \
  --max-questions 5
```

### 12. Run NotebookLM end to end

Run:

```bash
sourceloop run <run-id>
```

Check:

- NotebookLM receives the questions
- the shell prompt returns after completion
- the managed Chrome session remains usable afterward
- exchange notes are created under `vault/runs/<run-id>/exchanges/`

Optional partial execution:

```bash
sourceloop run <run-id> \
  --from-question <question-id> \
  --limit 2
```

Or target explicit planned questions:

```bash
sourceloop run <run-id> \
  --question-id <question-id-1> \
  --question-id <question-id-2>
```

### 13. Import the latest existing NotebookLM answer without asking a new question

Use this when a reply already exists in NotebookLM and you want to backfill the latest answer into the run archive.

Run:

```bash
sourceloop import-latest <run-id>
```

Optional explicit question mapping:

```bash
sourceloop import-latest <run-id> \
  --question-id <question-id>
```

### 14. Check operator-facing structured output

Run:

```bash
sourceloop status --json
sourceloop doctor --json
sourceloop topic show topic-professional-web-design-with-claude-code --json
sourceloop notebook-create --name "Replay Notebook" --topic-id topic-professional-web-design-with-claude-code --attach-target attach-test-chrome --json
sourceloop notebook-import --notebook notebook-claude-code-web-design --url "https://youtube.com/watch?v=<real-video-id>" --json
sourceloop notebook-source list --json
```

Check:

- JSON parses cleanly
- `status --json` includes `summary`, `topics`, `runs`, `nextActions`
- `doctor --json` includes `summary` and `findings`
- object ids and artifact paths are usable for the next scripted step

Check:

- the latest visible NotebookLM answer is archived
- a new exchange note or updated next-question exchange appears in `vault/runs/<run-id>/exchanges/`

### 15. Inspect the archive

Run:

```bash
node /Users/twlee/projects/SourceLoop/dist/index.js topic show \
  topic-professional-web-design-with-claude-code

ls /Users/twlee/projects/SourceLoop/tmp/demo-workspace/vault/runs
cat /Users/twlee/projects/SourceLoop/tmp/demo-workspace/vault/runs/<run-id>/professional-web-design-with-claude-code-run.md
cat /Users/twlee/projects/SourceLoop/tmp/demo-workspace/vault/runs/<run-id>/professional-web-design-with-claude-code-questions.md
ls /Users/twlee/projects/SourceLoop/tmp/demo-workspace/vault/runs/<run-id>/exchanges
```

### 16. Open in Obsidian

Open this folder in Obsidian:

```text
/Users/twlee/projects/SourceLoop/tmp/demo-workspace/vault
```

Check:

- topic, notebook, run, questions, and answers are linked
- note titles are human-readable
- graph/backlinks behave as expected

### 1. Workspace Bootstrap

Run:

```bash
sourceloop init <workspace>
```

Check:

- `.sourceloop/config.json` exists
- `vault/` subdirectories exist

### 2. Topic-First Setup

Run:

```bash
sourceloop topic create --name "Professional Web Design with Claude Code"
sourceloop topic list
sourceloop topic show <topic-id>
```

Check:

- topic is created
- `topic show` returns both topic and corpus metadata
- initial status is reasonable for the current corpus state

### 3. Source Ingest

Run:

```bash
sourceloop ingest <file-or-url> --topic <topic-id>
```

Check:

- `vault/sources/*.md` and `*.json` exist
- source markdown frontmatter uses human-readable `type: source`
- source note opens cleanly in Obsidian

### 4. Attach Existing Chrome

Precondition:

- Launch Chrome yourself with remote debugging enabled
- Sign in to NotebookLM manually

Run:

```bash
sourceloop attach endpoint --name work-chrome --endpoint http://127.0.0.1:9222
sourceloop attach validate attach-work-chrome
```

Check:

- Chrome is reachable
- NotebookLM home opens
- validation command returns to shell
- attached Chrome window remains open after validation

### 5. Notebook Binding

Run:

```bash
sourceloop notebook-bind \
  --name "Web Design Notebook" \
  --topic-id <topic-id> \
  --url <notebook-url> \
  --attach-target attach-work-chrome
```

Check:

- notebook markdown is created
- notebook note links back to topic and attach target

### 6. Deep Question Planning

Run:

```bash
sourceloop plan <topic-id>
```

Check:

- `vault/runs/<run-id>/questions.md` exists
- question document contains context links
- each planned question has a readable heading
- topic does not incorrectly jump to `researched` before any answers exist

### 7. NotebookLM Run

Run:

```bash
sourceloop run <run-id>
```

Check:

- questions are submitted into NotebookLM
- answers are archived into `exchanges/*.md`
- shell prompt returns after completion
- attached Chrome window stays open
- run index links to completed exchanges

### 8. Obsidian Archive Review

Open:

```text
<workspace>/vault
```

Check:

- topic note links to corpus
- corpus links to sources, notebook, and runs
- run links to question batch and exchanges
- exchange links back to run, topic, question batch, and notebook
- titles and frontmatter feel readable enough for note-taking

## Failure and Edge Cases

- Attach validation against NotebookLM home instead of a specific notebook URL should fail clearly
- Invalid notebook URL should fail before run execution
- Run on a notebook with no usable query input should fail with a preflight error
- Already completed run should not duplicate archived exchanges
- Topic-like freeform text should not be misread as a real topic id

## Regression Checks

- Existing attached Chrome session must not be closed by SourceLoop
- Topic status must remain stable across `plan` and change only after real run progress
- Existing run archive links must remain valid after markdown rendering changes
- Legacy notebook-first planning path must still work where supported

## Visual Checks

Capture evidence for:

- successful `attach validate`
- successful `run`
- Obsidian view of topic, questions, and exchange notes

Recommended evidence:

- terminal output snippets
- one screenshot of NotebookLM during run
- one screenshot of Obsidian graph or linked notes view

## Execution Conditions

- Local Chrome installed
- NotebookLM access on the signed-in Google account
- Remote debugging Chrome session for attach tests
- Writable local workspace

## Exit Criteria

Validation is complete when:

- automated build and tests pass
- manual topic-first run completes against a real NotebookLM notebook
- archive notes are linked and readable in Obsidian
- attached Chrome lifecycle behaves correctly

Remaining known risks:

- NotebookLM DOM and selector changes can break browser automation
- citation capture is still weaker than the visible NotebookLM UI
- markdown note aesthetics can still be improved further

## Citation acceptance checks

Use an isolated vault and a test notebook. Never use a live research archive as a fixture.

1. Run `pnpm build` and `pnpm test`. Check both current and legacy URLs with `attach validate`.
2. Import a text file, a PDF, a web page and three captioned videos. Wait for processing. Check sync character counts and verify each original URI against its managed import.
3. Run `notebook-source sync --notebook <binding-id> --timestamps --json` twice. Expect stable source IDs and no duplicate blocks. Some videos have no accessible captions. In those cases expect source links without inferred times.
4. Ask ten questions, including a mixed-source question. Verify that completed exchanges contain final text, that hidden markers expand and that each excerpt matches its own source. Test interruption and resume separately with fixtures.
5. In Obsidian open the vault in reading view. Click numbered links from the answer, brief and outline. Confirm that the quoted passage flashes and that any playback link opens the expected video at the first matching cue.
6. For the seven previously recorded passages of video arj7oStGLkU the reference cue starts in seconds are 0, 77, 147, 433, 517, 744 and 820. Compare the same passages. A new model response can select different evidence.
