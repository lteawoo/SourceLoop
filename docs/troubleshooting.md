# FAQ and troubleshooting

## Do I need an API key or Obsidian?

SourceLoop uses your signed-in Notebook session. There is no separate SourceLoop API key. Your chosen AI tool may require its own login. Any text editor can read the Markdown. Obsidian supports the block links and graph in the [sample](../examples/sample-vault).

## Why is a command missing?

Run `sourceloop --version` and `sourceloop notebook-source sync --help`. For the commands documented here, [install v0.2.0](../README.md#install). If your shell still finds a different executable, check `command -v sourceloop` in Bash or Zsh.

## Chrome opens but validation fails

Run `sourceloop status --json` and `sourceloop doctor --json` in the research directory. Launch or reopen the same dedicated profile with `sourceloop chrome launch --name research`. Finish Google sign-in yourself. Check `sourceloop attach validate attach-research`, then validate the exact notebook with `--notebook-url`. Home access alone does not prove you can open a shared notebook.

Use `chrome launch --chrome-path` if Chrome is installed outside the usual locations. Avoid attaching a personal browser. The older `auth` helpers are deprecated.

## My notebook already has sources

[Bind it and declare the collection](quick-start.md#use-an-existing-notebook). A declaration records which notebook backs your research. Sync reads text into source notes. For new material in a manually bound notebook, add it in Notebook and sync again.

## A source is queued or has zero characters

Check that the source finished processing and is selectable in Notebook. Check the account, permissions and file contents, then retry sync. For a local PDF, keep the original file in place. A source row alone does not guarantee readable text.

## The planner asks for configuration

Run `plan-context`, have your agent write questions and pass them to `plan --questions-file`. The [two-question example](quick-start.md#sync-and-ask) also works without a separate planner. Each draft needs nonempty `prompt` and `objective` strings.

## A run stopped midway

Inspect the run index for `failedQuestionId` and `failureReason`. Restore access and rerun the same run ID. Archived questions are skipped. If an answer is still visible, check its prompt before using `import-latest`. It cannot overwrite an archived answer.

## Why is a timestamp or source link missing?

Check the [matching rules](citation-system.md). Sync with `--timestamps` before a new run. For an old exchange, inspect the saved excerpt manually. Open the entire `vault/` folder in Obsidian and keep block IDs intact.

## What should I share in a bug report?

Include the CLI, Node and Chrome versions, OS, Notebook interface language and a minimal reproduction. Redact paths, account details, URLs and private text. Never attach browser profiles or session data.
