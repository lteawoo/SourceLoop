# From an answer to its evidence

In [the sample vault](../examples/sample-vault), open **When a deadline looms**. The first citation leads to the passage about the Panic Monster. Its heading links to [7:13 in Tim Urban’s talk](https://www.youtube.com/watch?v=arj7oStGLkU&t=433s).

| Answer | Source |
| --- | --- |
| ![Numbered references in the answer](images/answer.png) | ![The highlighted source passage and playback link](images/source.png) |

The example paraphrases two passages. During a live run SourceLoop records the excerpt it can read from the citation popup.

## How a link is chosen

1. **Sync.** SourceLoop reads visible sources and saves local notes in `vault/sources/`. It keeps a per-notebook index under `.sourceloop/source-index/`. Run sync after adding, replacing or renaming sources.
2. **Capture.** The browser waits for the response, expands grouped references and reads their labels, titles and excerpts.
3. **Match.** The source title must match and the excerpt must occur in the indexed text after Unicode and whitespace normalization. One matching source gives a `resolved` link. More than one gives `ambiguous`. No match or missing metadata gives `unresolved`.
4. **Follow.** Answers and composed outputs link to a block in the matching note. That block holds the quoted evidence. Moving only the answer without its sources breaks the link.

## Video playback

Use `notebook-source sync --notebook "$BOOK" --timestamps --json` **before** asking questions. SourceLoop visits the YouTube transcript in the same Chrome session. A unique excerpt match across captions gives a link to the first matching caption. Two passages can begin in the same caption. This time is approximate for speech.

A missing, translated or repeated passage can still resolve to a local source without a playback time. Watch history may change. Set aside time for each video to load. Omit `--timestamps` to skip these visits.

## Inspect a result

Open the exchange JSON in `vault/runs/<run-id>/exchanges/`. Look for `citations[].resolutionStatus`, `sourceId`, `sourceNote` and `segmentId`. A match with a video time also has `startSeconds` and `href`. Earlier exchanges may lack these fields. Sync leaves archived answers intact.

The graph below shows how the sample reuses one source in an answer and a brief.

![Obsidian graph linking topic, questions, answer, brief and source](images/graph.png)
