# American English pronunciation review

[Browse all 2,371 words](words.csv) · [Contribute one example](../../CONTRIBUTING.md) · [Review history](reviews.csv)

Each row represents one spelling, so *use* and *uses* count separately. Find the word, compare its IPA readings and check the evidence. Start with *advocate*, *dove* or *buffet*. A first-pass label is a clue. A link to Wiktionary is a place to check, even when the entry supplied no matching evidence.

## One review queue

Run from the repository root with Python 3. The default command lists pending words by frequency. Use the optional filter to focus on words without an explanation.

```sh
python3 research/ambiguity/check.py
python3 research/ambiguity/check.py --tier Unreviewed --limit 10
python3 research/ambiguity/check.py --yod --limit 0
```

Append decisions to [reviews.csv](reviews.csv) by exact spelling. Include an ISO date, decision, public source or issue URL, reason and, for publication, the card commit. The last row wins. Use `approved`, `deferred`, `rejected` or `published` to take a word out of the queue and `reopen` to return it. Keep original evidence intact. Track words outside the list in issues.

Check [current cards](../../extension/READINGS.md) before editing. The study’s **Existing card** column records the snapshot. Approval alone does not change the extension. Keep unverified explanations out of the build. The frequency cutoff prioritizes research only. See the [roadmap](../../ROADMAP.md) for implementation status.

## Review progress

The 1.1.0 local build includes the 269 supported candidates. Six were already curated. The review used the study’s matched readings and part-of-speech evidence, checked examples against the bundled IPA and consulted extra sources for disputed mappings such as *putting*. The original study rows remain unchanged. The 203 variation notes describe a sound difference in an example without asserting a universal grammar or regional rule. Decisions record an AI-assisted editorial review. Independent corrections are welcome.

Local 1.1.2 added [weak forms](../../extension/READINGS.md#weak-forms) for 11 existing cards and three entries originally on hold (*to*, *the*, *for*). The extra dictionary reading for each of those three remains unclassified on hover. This brought the review log to 272 approved spellings.

Local 1.1.3 covers 613 more spellings, bringing the total to 885 approvals and 1,486 pending. The pending group includes 1,175 Unreviewed, 237 AI drafts, 65 Hold and nine Partial support. Earlier curated cards such as *uses* remain available even when the study draft is pending.

## Reviewing the 613 pairs

The screen covers all sounds. Each spelling has two existing IPA strings, one US-tagged match and one unmatched reading in the original study. The check reconstructs this set from [words.csv](words.csv) and verifies coverage against the extension and review log. A missing match cannot tell us how often a reading occurs or why a speaker uses it.

| Approved treatment | Spellings | What the decision covers |
| --- | ---: | --- |
| [Practice](../../extension/src/practice.json) | 193 | One supported target for reading aloud. The other reading remains on hover. |
| [Examples](../../extension/src/explanations.json) | 16 | A role or meaning supported by additional evidence. Some readings fit multiple roles. |
| [Sound comparison](../../extension/src/contrasts.json) | 404 | The difference between the packaged strings. No inference that both work in the same context. |

This was an AI-assisted editorial review. We grouped pairs by changes in CMU phones and stress and cross-checked them with Grady Ward’s public-domain [Moby Pronunciator II](https://www.gutenberg.org/cache/epub/3205/pg3205.html). The [main list](https://www.gutenberg.org/files/3205/files/mpron.txt) had 464 exact spellings. The SHA-256 of the input was `55580c3b258873723fed33497fe3a438b26167370bbe016431b3fc65fea67f2d`. We excluded its separate CMU file. We compared approximate phone sequences and primary stress, ignoring vowel length and secondary stress. Moby’s vowel notation can collapse distinctions such as /ə/ and /ʌ/. A related headword supports only a shared feature, such as the vowel of *return* in *returning*. Moby and Cambridge are research references. Their dictionaries are not bundled.

Practice choices require support for the relevant contrast from another reference or the related headword. We kept comparisons for changes in grammatical role, contrasting endings such as *needed*, competing evidence and uncertain cases. The [*cot* and *caught* distinction](https://acoustics.org/pressroom/httpdocs/158th/esposito.htm) and [unstressed vowel variation](https://web.mit.edu/flemming/www/paper/rosasroses.pdf) illustrate why speakers can differ. The log records the scope of each approval. For comparison-only decisions, stronger claims about usage remain open to evidence.

Of 521 spellings in this group that initially signaled ambiguity in at least one filter, 335 still do. Of 40 originally flagged in U sounds, 13 now have ordinary blue highlights, 13 have no matching practice sound and 14 retain the ambiguity cue. Version 1.1.5 shows that cue as a solid underline on blue. These counts depend on the selected filters and successful alignment.

### Optional /j/ before /uː/

The offline `--yod` screen finds 11 spellings with exactly two readings differing only by /j/ after /n/, /t/ or /d/ before /uː/. It preserves stress, including a shift of the printed syllable boundary from /nˌjuː/ to /ˌnuː/ in *revenues*. It reports the evidence and current treatment without changing any files.

Six pairs fall within the 613. The US study match and [additional evidence](../../extension/READINGS.md#practice-readings) support practice without /j/ in *new*, *news*, *due*, *duty*, *tube* and *revenues*. Their revised decisions appear at the end of the review log. The other five have evidence for both readings and retain comparisons. A word such as *cute* with only /kjuːt/ never qualifies.

## Evidence at consolidation

| Evidence | Spellings | What to check |
| --- | ---: | --- |
| Supported candidates | 269 | Verify the proposed explanation and examples. Start with 66 involving grammar, meaning, tense, construction or emphasis. |
| Partial support | 13 | Check the remaining readings, including the third reading of *record*. |
| AI draft | 457 | Verify each draft against public US evidence. |
| Hold | 103 | Resolve uncertainty or conflicting evidence. |
| Unreviewed | 1,529 | Investigate the readings. The first pass suggests 34 grammar and eight meaning cases. |
| **Total** | **2,371** | |

The 269 candidates include 190 with US-tagged matches for every reading, 75 relying partly on unmarked English and four with additional dictionary evidence. Matching IPA alone cannot establish meaning or interchangeability.

## Method and verification

On December 21, 2026, we selected the 8,437 spellings with multiple distinct IPA strings from 126,047 dictionary entries, including curated supplements. Exact intersection with wordfreq 3.1.1’s `top_n_list("en", 20000)` gave 2,796 spellings with one-based ranks. We [excluded](exclusions.txt) 360 names or capitalized readings and 65 abbreviations or mixed tokens using source flags and editorial screening. Report possible errors such as *herb* with examples.

The first pass compared US or unmarked Wiktionary IPA, expanding optional segments and normalizing length, syllable boundaries, rhotic and syllabic consonants and secondary stress. We compared primary stress by vowel position. This can hide real differences. Raw matches and part-of-speech candidates remain in the word list.

AI-assisted classification covered the 842 eligible spellings ranked 1–5,000. It grouped sound changes and proposed explanations using role, sense, inflection and emphasis. The 457 drafts came from that subset. The other 1,529 words have first-pass data only. The [archived experiments](https://github.com/vmendi/phonetik/tree/cceb473da7144680af3842b10ea5204c3bbb11af/research/ambiguity) preserve historical decisions and the full audit.

With the [extension built](../../README.md#for-developers) and [wordfreq 3.1.1](https://pypi.org/project/wordfreq/3.1.1/) installed, run `python3 research/ambiguity/check.py --frequency` to reconstruct the intersection and verify eligible ranks and IPA. This check cannot validate editorial claims or regenerate AI text.

- Local Phonetik 1.0.3, Git revision [7293594](https://github.com/vmendi/phonetik/commit/7293594fe317ffc6d8ec073e67f7aebed02e60b3). The built lexicon SHA-256 was `6e1c967c0cfd8b1b2517ec09dfd195f5f1d6247bc51f5142538b273db23fec5d`. The input included previously curated supplements. Nothing was added to the dictionary by this study.
- [Kaikki English](https://kaikki.org/dictionary/English/index.html), English Wiktionary dump 2026-10-01, extracted 2026-10-30 by [Wiktextract](https://github.com/tatuylonen/wiktextract) revision 19f9a30. The compressed JSONL SHA-256 was `4d03b6cba283744756c57ff661c2c6cbfe34fcf8ff513a966576cf7d97e91a99`. Live links can change. The dump is not bundled.

## Attribution and reuse

The CSVs contain research results with third-party source data. Retain these credits and applicable source terms when sharing. Review source terms before importing data into a release.

- IPA derived from CMUdict by Carnegie Mellon University through cmu-pronouncing-dictionary 3.0.0. See the [CMU notice](../../extension/public/CMU-LICENSE.txt), [wrapper notice](../../extension/public/DICTIONARY-LICENSE.txt) and [curated supplements](../../extension/READINGS.md).
- Matching and part-of-speech evidence adapted from [English Wiktionary contributors](https://en.wiktionary.org/wiki/Wiktionary:Copyrights) via Kaikki. The sample links to individual entries. Changes include filtering, IPA comparison and classification.
- Frequency ranks are a filtered subset of [Robyn Speer’s wordfreq data](https://github.com/rspeer/wordfreq#license). See its [CC BY-SA 4.0 data license](https://creativecommons.org/licenses/by-sa/4.0/) and linked credits. Sources include Google Books Ngrams, Leeds Internet Corpus, Wikipedia, ParaCrawl, OpenSubtitles through OPUS, and freely available SUBTLEX lists by Marc Brysbaert and colleagues. The source code license is separate from data terms.
