# Working on Phonetik

Phonetik helps an English learner notice unexpected American pronunciations while reading ordinary webpages. AI assists development. The extension runs entirely offline.

## Start here

1. Read extension/SPEC.md for accepted behavior and acceptance checks.
2. Read ARCHITECTURE.md for implementation decisions, then ROADMAP.md for current status.
3. Inspect git status and existing tests. Preserve unrelated edits. Work on the first unfinished milestone unless directed otherwise.

For pronunciation ambiguity, read [the study guide](research/ambiguity/README.md) and [contributor guide](CONTRIBUTING.md) first. Run `python3 research/ambiguity/check.py`. Preserve dated results and append review decisions separately. Use the top-20,000 study for new work. The 457 drafts belong to the original top-5,000 sample. Never assume a research label is approved or shipped.

## Working agreements

- Keep changes small enough to review. Pair behavior changes with regression tests.
- Keep pronunciation logic independent of Chrome and DOM APIs. Use deterministic fixtures that include expected IPA, punctuation and ambiguous entries.
- Preserve page structure and original text. Never send page content off-device or store it in logs, analytics or persistent storage.
- Keep generated dictionaries reproducible. Record upstream version, license, attribution and conversion rules. Avoid hand editing generated files.
- Keep runtime dependencies minimal. Explain new permissions and any new dependencies.
- Record runnable commands in README.md when adding tooling. Run relevant checks and distinguish observed results from untested assumptions.
- Update ROADMAP.md as milestones are verified. Update extension/SPEC.md when agreed behavior changes and ARCHITECTURE.md when implementation decisions change. Keep these files concise enough for a fresh session.
- When we defer an idea or notice a pronunciation issue, capture the example and a useful next test in [IDEAS.md](IDEAS.md). Keep speculative ideas separate from accepted requirements.
