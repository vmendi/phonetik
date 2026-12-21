# Top 20,000 English tokens · 2026-12-21

[Browse the list](frequent.csv) · [Contribute](../../../CONTRIBUTING.md) · [Review queues](../README.md)

This expands the [original study](../2026-12-21/README.md) to include less frequent words such as *advocate* (5,003), *dove* (11,687) and *buffet* (14,079). Frequency is a way to prioritize review. It does not measure a reader’s education, vocabulary size or familiarity with a particular meaning.

| Rank band | Multiple readings | Names or capitalized forms | Abbreviations or mixed tokens | Eligible |
| --- | ---: | ---: | ---: | ---: |
| 1–5,000 | 941 | 78 | 21 | 842 |
| 5,001–20,000 | 1,855 | 282 | 44 | 1,529 |
| Total | 2,796 | 360 | 65 | 2,371 |

We intersected the same 8,437 spellings with the first 20,000 English tokens in wordfreq 3.1.1, using exact spelling and one-based ranks. We kept every original rank, exclusion and evidence tier. Look up the spelling in the [original sample](../2026-12-21/frequent.csv) for earlier notes and sources.

For additions, [build.py](build.py) applies explicit mixed-token exclusions first, then the audit’s capitalized/name-only flag and an editorial list of names and likely name collisions. This screening is provisional. It can exclude ordinary words such as *herb* or miss a name. Report exceptions with examples. Exclusions only affect this research list.

All 1,529 eligible additions start as **Unreviewed**. The earlier dictionary-wide pass proposed classes for 159 of them, including 34 grammar and eight meaning candidates. Those labels are leads for contributors. The expanded study has not repeated the AI explanation pass. Five additions already have cards, including *misuse* and *reuse*.

## Reproduce from the repository root

Use a Python environment with wordfreq 3.1.1. The [original source versions, attribution and data terms](../2026-12-21/README.md#attribution-and-reuse) apply to this CSV too. The build reuses the original audit and regenerates only this folder’s CSV.

```sh
python3 research/ambiguity/2026-12-21-20k/build.py
python3 research/ambiguity/check.py --frequency --queue new
git diff --exit-code -- research/ambiguity/2026-12-21-20k/frequent.csv
```
