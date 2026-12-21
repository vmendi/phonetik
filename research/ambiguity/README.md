# Pronunciation ambiguity

**Start here for the next session.** The local 1.0.3 extension has [16 curated S and Z cards](../../extension/READINGS.md). Dictionary-wide highlighting and the research explanations are planned. The study files are outside the extension build.

The [current top-20,000 list](2026-12-21-20k/frequent.csv) includes 2,796 ambiguous spellings. After screening 425 exclusions, **2,371 spellings** remain. These include 842 from the original study and 1,529 new ones awaiting explanation review. See the [expanded study](2026-12-21-20k/README.md) for screening rules and limitations.

**457 means unverified AI drafts in one frequency sample.** It is a frozen starting count. See [review history](reviews.csv) for decisions made since the study. Run the following commands from the repository root to see the current queues.

```sh
python3 research/ambiguity/check.py
python3 research/ambiguity/check.py --queue new --limit 10
python3 research/ambiguity/check.py --queue priority --limit 10
python3 research/ambiguity/check.py --queue draft --limit 10
```

## Two independent decisions

1. **Detection** covers the entire local dictionary regardless of word frequency. Compare the selected sound across readings. In S and Z practice, *use* varies and *doesn’t* keeps /z/. Preserve the original letter on a dark, square, underlined mark when the sound varies. Keep ordinary marks rounded and light. Hover always lists the existing pronunciations. The automatic alignment policy for incompatible readings still needs design and tests.
2. **Explanations** depend on reviewed evidence. Add a concise explanation and original examples when verified. Otherwise show the pronunciations alone. Keep Phonetik’s bundled CMUdict-derived readings authoritative for this work. The experiments neither import additional readings nor infer an intended reading from a page. No runtime AI or dictionary calls.

## Original top-5,000 study

The [December 21, 2026 study](2026-12-21/README.md) preserves both experiments, methods and sources. The unit is a spelling, so *use* and *uses* count separately.

| Selection step | Spellings |
| --- | ---: |
| Local dictionary, including curated supplements | 126,047 |
| At least two distinct IPA readings | 8,437 |
| Exact overlap with wordfreq’s first 5,000 English tokens | 941 |
| Remove 78 names or mixed name readings and 21 abbreviations or mixed tokens | 842 |

The 7,496 spellings outside the top-5,000 overlap and 99 exclusions were outside experiment 2. Neither group belongs to the 573 below.

| Within the 842 | Count | Next action |
| --- | ---: | --- |
| Supported candidates | 269 | Review before publication. Start with the 66 context-dependent entries, then the other 203. |
| Partial support | 13 | Verify the remaining readings, e.g. the extra verb vowel in *record*. |
| AI draft | 457 | Validate the proposed explanation against public evidence. |
| Hold | 103 | Resolve uncertainty before proposing a rule. |
| **Without full support** | **573** | **13 + 457 + 103. Leave unverified explanations off the card.** |

The 66 are 32 grammar, 15 meaning, 17 strong/weak, one tense and one construction. The 203 are 77 speaker variation, 67 shorter forms, 52 weak vowels and seven stress. These groups reflect teaching priorities. All 269 still require editorial review in this workflow.

## How to resume

Start with the [contribution guide](../../CONTRIBUTING.md). The commands above list undecided words by original rank. Use `all` for both rank ranges or `new` for ranks 5,001–20,000. The original study’s other queues are `supported`, `partial` and `hold`. The priority queue is contained in supported. A current card flag means to check that card first. At the snapshot, six supported words already had cards, plus *uses* in AI draft and *refuse* in partial. Eight more cards were outside the sample.

Keep three facts separate for each spelling.

- **Study evidence** lives in a dated snapshot. Keep the original tiers and proposed text intact, including mistakes.
- **Editorial decisions** go in [reviews.csv](reviews.csv). Append one row per decision using the study ID, exact spelling, ISO date, decision, public reference or issue URL, short rationale and optional card commit. Use `approved`, `deferred`, `rejected`, `published` or `reopen`. Use `2026-12-21` for ranks 1–5,000 and `2026-12-21-20k` for ranks 5,001–20,000. Record each spelling under its original study only. The last row for that study and spelling wins. A reopened word returns to the queue. Published rows need a commit. The log begins empty. Existing cards predate this review process.
- **Implementation** lives in the extension. Approval alone does not ship anything. Keep release status in the [roadmap](../../ROADMAP.md). For out-of-sample words, track the issue or proposal independently of this study.

If the dictionary, frequency threshold, source snapshot or matching rules change, create a new dated study. Preserve exact ranks and exclusions, document the rule changes and compare the same spellings across runs. Recheck decisions against current IPA before carrying them forward. Never subtract a later study’s approvals from the original 457.
