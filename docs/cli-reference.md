# SourceLoop CLI

[First run](quick-start.md) · [Agent playbook](llm-playbook.md) · [Citation behavior](citation-system.md)

Run commands from the workspace. Use `sourceloop --help` or append `--help` to a subcommand. The examples below reuse `BOOK` and `RUN` from the walkthrough.

| Task | Command | Result |
| --- | --- | --- |
| Initialize a folder | `init [directory]` | Creates the workspace. Add one of `--ai codex`, `--ai claude`, `--ai gemini` to generate local agent instructions. |
| Inspect progress | `status --json` | Lists topics, bindings and runs. |
| Diagnose setup | `doctor --json` | Reports missing prerequisites. |
| Manage topics | `topic create --name "Deadlines" --json` | Returns `topic.id`. Use `topic list` and `topic show` to inspect. |
| Start Chrome | `chrome launch --name research` | Starts an isolated profile and registers `attach-research`. |
| Check access | `attach validate attach-research` | Checks home access. Add `--notebook-url` for a particular notebook. |
| Stop Chrome | `chrome close attach-research` | Closes the managed browser. |
| Create or connect | `notebook-create` or `notebook-bind` | Returns `binding.id` with `--json`. Only a managed notebook supports `notebook-import`. |
| Collect locally | `ingest ./notes.md --topic topic-deadlines` | Saves a source note and metadata. See `topic show topic-deadlines --json` for `corpus.sourceIds`. |
| Upload | `notebook-import --notebook "$BOOK" --source-id "$SOURCE" --json` | Imports a source ID. Use `--url` instead of `--source-id` for a remote URL. |
| Describe existing material | `notebook-source declare` | Registers a collection for a topic. Use `list` or `show` to inspect manifests. |
| Archive source text | `notebook-source sync --notebook "$BOOK" --json` | Returns source IDs, character counts and cached cue counts. Add `--timestamps` for video lookups. |
| Prepare questions | `plan-context topic-deadlines --json` | Exports notebook context. |
| Save questions | `plan topic-deadlines --questions-file questions.json --json` | Returns `run.id`. Use `--questions-file -` for standard input. The default cap is 10. |
| Run or resume | `run "$RUN" --json` | Asks all remaining questions in order. |
| Recover a visible answer | `import-latest "$RUN" --question-id "$QUESTION"` | Saves the latest response to an unanswered question. Verify the question on screen first. |
| Compose | `compose "$RUN" --format brief` | Writes a brief. Use `outline` for an outline. |

## Select part of a run

Read question IDs from the planned batch. Choose one command per operation. An explicit ID cannot target an archived answer.

```bash
sourceloop run "$RUN" --limit 2 --json
sourceloop run "$RUN" --from-question "$QUESTION" --json
sourceloop run "$RUN" --question-id "$QUESTION" --json
```

## Automation

Use `--json` only where command help lists it. Read IDs from the resulting JSON, especially after creating a managed notebook. Check `run.status` and `completedQuestionIds` before composing a final brief. Partial runs can also be composed.

For a custom question planner, `SOURCELOOP_QUESTION_PLANNER_CMD` runs a shell command with the planning context on standard input. Use only trusted commands. Return an array of question drafts or an object with a `questions` array. A questions file works without this environment variable.
