<div align="center">
  <img src="docs/images/logo.svg" width="76" alt="">
  <h1>SourceLoop</h1>
  <p><strong>Follow a NotebookLM answer back to the passage that supports it.</strong></p>
  <p>
    <a href="https://github.com/lteawoo/SourceLoop/releases/latest"><img alt="Latest GitHub release" src="https://img.shields.io/github/v/release/lteawoo/SourceLoop?style=flat-square"></a>
    <a href="https://www.npmjs.com/package/sourceloop"><img alt="Version on npm" src="https://img.shields.io/npm/v/sourceloop?style=flat-square"></a>
    <img alt="Node.js 24+" src="https://img.shields.io/badge/Node.js-24%2B-30734a?style=flat-square">
    <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-6451bd?style=flat-square"></a>
  </p>
  <p><a href="#install">Install</a> · <a href="#quick-start">Quick start</a> · <a href="examples/sample-vault">Sample vault</a> · <a href="docs/cli-reference.md">CLI</a> · <a href="README.ko.md">한국어</a></p>
</div>

Use Codex, Claude Code or Gemini CLI to plan questions and ask them in NotebookLM. SourceLoop drives a dedicated Chrome session and saves answers, citations and source notes as local Markdown and JSON.

![In Obsidian, citation 1 opens the highlighted passage in a source note with a 7:13 video link](docs/images/demo.gif)

**Try it without an account.** Download the [repository ZIP](https://github.com/lteawoo/SourceLoop/archive/refs/heads/main.zip), extract it and open [examples/sample-vault](examples/sample-vault) as an Obsidian vault. Start with **Start here**. The demo uses hand-edited paraphrases from Tim Urban’s talk and verified playback times. [Answer](docs/images/answer.png) · [Source](docs/images/source.png) · [Graph](docs/images/graph.png)

## Install

Use **Node.js 24+** and npm. Live research requires Google Chrome and a Google account with Notebook access. Obsidian is optional.

```bash
npm install -g https://github.com/lteawoo/SourceLoop/releases/download/v0.2.0/sourceloop-0.2.0.tgz
sourceloop --version
```

Expect `0.2.0`. This pins the [GitHub release](https://github.com/lteawoo/SourceLoop/releases/tag/v0.2.0) so the examples work even when npm’s `latest` tag points to an older build.

## Quick start

Pick one project setup. Replace `codex` with `claude` or `gemini` for another agent. For a terminal-only walkthrough, see [Quick start with the CLI](docs/quick-start.md).

```bash
mkdir my-research
cd my-research
sourceloop init --ai codex
sourceloop chrome launch --name research
```

Sign in to Google in the new browser window, open Notebook and check the connection.

```bash
sourceloop attach validate attach-research
```

Start your agent in `my-research` and give it a specific source and question.

> Use SourceLoop to research why deadlines change behavior. Create a notebook and import https://www.youtube.com/watch?v=arj7oStGLkU. Sync the source with `--timestamps` before running. Ask two questions about the Panic Monster and the life calendar. Save a brief and tell me which citations I can verify.

Open `vault/` in Obsidian. Look under `runs/<run-id>/outputs/` for the brief and `exchanges/` inside that run for individual answers. To resume an interrupted batch, run `sourceloop run <run-id>` with the same ID. It skips archived questions.

## How citations work

Click a resolved **[1]** in an answer, brief or outline to open the quoted passage in `vault/sources/`. In the demo, the passage about urgency links to [7:13 in the talk](https://www.youtube.com/watch?v=arj7oStGLkU&t=433s). You can read the archived text offline.

| Source | How to add it | What the citation opens |
| --- | --- | --- |
| YouTube | Import a video URL | Source passage and, for a unique caption match, a playback link |
| PDF, text file or transcript | Ingest locally, then import by source ID | Passage in the local note when Notebook can read the text |
| Web page | Import a URL | Archived passage with the original URL when known |
| Existing notebook | Bind, declare its sources and sync | Matching passage from the visible sources |

SourceLoop checks the title and excerpt against the notebook’s source index. Ambiguous or missing matches stay in the answer note for review. [See how matching works](docs/citation-system.md).

## Privacy and storage

- Your agent sends questions and imported material to Notebook through Chrome. Only import sources you have permission to share.
- Keep `.sourceloop/` private. It holds the research browser profile and source cache. Review `vault/` before sharing it, since it can contain full source text and local paths.
- `--timestamps` opens YouTube pages in the attached browser and may affect viewing history. Basic sync skips those visits.

## Documentation

[CLI reference](docs/cli-reference.md) · [Existing notebooks](docs/quick-start.md#use-an-existing-notebook) · [FAQ and troubleshooting](docs/troubleshooting.md) · [Agent playbook](docs/llm-playbook.md) · [Architecture](docs/architecture.md) · [Changelog](CHANGELOG.md)

## Development

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm test
node dist/index.js --help
```

See [Contributing](CONTRIBUTING.md) and the [test plan](docs/test-plan.md). SourceLoop is distributed under the [MIT license](LICENSE).
