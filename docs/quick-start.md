# Your first research run

This walkthrough uses Bash or Zsh, Node.js 24+, Chrome and a Google account with Notebook access. [Install SourceLoop](../README.md#install) first. For an offline preview, open the [sample vault](../examples/sample-vault) in Obsidian instead.

## Prepare the workspace

Run these steps once in a new directory. If you already followed the README, stay in that workspace and skip initialization and browser launch.

```bash
mkdir my-research
cd my-research
sourceloop init
sourceloop chrome launch --name research
```

Sign in yourself in the new window and open Notebook. Back in the same shell, validate the session and create a topic.

```bash
sourceloop attach validate attach-research
sourceloop topic create --name "Deadlines" --json
```

The topic ID is `topic-deadlines`. Choose **one** of the next two paths. Both save the binding ID as `BOOK` for the remaining commands. Keep the shell open.

## Create a notebook

This creates a real notebook in your Google account and adds the public TED talk used in the demo.

```bash
sourceloop notebook-create --name "Deadlines" --topic-id topic-deadlines \
  --attach-target attach-research --json > book.json
BOOK=$(node -p 'require("./book.json").binding.id')
sourceloop notebook-import --notebook "$BOOK" \
  --url "https://www.youtube.com/watch?v=arj7oStGLkU" --json
```

Check `managedImport.status`. Wait until the video is selectable and the notebook summary appears. Continue to [Sync and ask](#sync-and-ask).

## Use an existing notebook

Paste your notebook URL when prompted. Either Google domain works. Use a notebook with sources and adapt the topic and questions to the material. This path records an existing collection without uploading it again.

```bash
echo "Paste your notebook URL"
read -r NOTEBOOK_URL
sourceloop attach validate attach-research --notebook-url "$NOTEBOOK_URL"
sourceloop notebook-bind --name "Deadlines" --topic-id topic-deadlines \
  --url "$NOTEBOOK_URL" --attach-target attach-research --json > book.json
BOOK=$(node -p 'require("./book.json").binding.id')
sourceloop notebook-source declare --topic-id topic-deadlines \
  --notebook "$BOOK" --kind mixed --title "Existing research materials" --json
```

For a shared notebook, add `--access shared` or `--access chat-only` to `notebook-bind` as appropriate. Limited access may prevent source reading.

## Sync and ask

Sync reads visible source text into your vault. Omit `--timestamps` to skip visits to YouTube. Check that the sources you need have positive character counts.

```bash
sourceloop notebook-source sync --notebook "$BOOK" --timestamps --json
sourceloop plan-context topic-deadlines --notebook "$BOOK" --json
```

The context is a summary for the person or agent writing the questions. For the TED example, the following file is ready to use. Each question requires a prompt and an objective.

```bash
cat > questions.json <<'JSON'
[
  {
    "prompt": "What wakes the Panic Monster? Cite the talk.",
    "objective": "Explain the effect of a deadline."
  },
  {
    "prompt": "What does one box on the life calendar represent? Cite the talk.",
    "objective": "Explain the scale of the calendar."
  }
]
JSON
sourceloop plan topic-deadlines --notebook "$BOOK" \
  --questions-file questions.json --json > plan.json
RUN=$(node -p 'require("./plan.json").run.id')
sourceloop run "$RUN" --json
sourceloop compose "$RUN" --format brief
```

Open `vault/` as your Obsidian vault. Find the brief in `vault/runs/$RUN/outputs/`, click a numbered reference and compare the highlighted passage with the answer. Exact wording and citation numbers vary by run.

If the run stops, use `sourceloop doctor --json`, restore the session and run `sourceloop run "$RUN" --json` again. The managed browser can close after a run. [Troubleshooting](troubleshooting.md)
