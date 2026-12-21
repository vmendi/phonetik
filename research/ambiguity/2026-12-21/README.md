# Study 2026-12-21 · American English pronunciation variants

[Current queues and review history](../README.md) · [Contribute an example](../../../CONTRIBUTING.md)

## Frozen inputs

- Local Phonetik 1.0.3, Git revision `7293594fe317ffc6d8ec073e67f7aebed02e60b3`. The built lexicon SHA-256 was `6e1c967c0cfd8b1b2517ec09dfd195f5f1d6247bc51f5142538b273db23fec5d`. The input included previously curated supplements. Nothing was added to the dictionary by this study.
- [Kaikki English](https://kaikki.org/dictionary/English/index.html), English Wiktionary dump 2026-10-01, extracted 2026-10-30 by [Wiktextract](https://github.com/tatuylonen/wiktextract) revision 19f9a30. The compressed JSONL SHA-256 was `4d03b6cba283744756c57ff661c2c6cbfe34fcf8ff513a966576cf7d97e91a99`. Live links can change. The dump is not bundled.
- [wordfreq 3.1.1](https://pypi.org/project/wordfreq/3.1.1/), default English list, one-based ranks from `top_n_list("en", 5000)`. Ranks describe general English spellings across varieties and senses. They do not estimate how often a learner encounters the ambiguous sense.

## Experiment 1 · dictionary matching

[all-variants.csv](all-variants.csv) includes every spelling with two or more distinct IPA strings in the built index. The 8,437 rows retain the ordered readings, original match stage, raw part-of-speech candidates, classification, support and curated-card status. To find the source entry, open the spelling under English on Wiktionary.

Compare broad US or unmarked IPA. Exclude name-only, marked historical, rare and other unsuitable records. Expand parenthesized segments. Normalize length, syllable divisions, rhotic and syllabic consonant conventions and secondary stress. Compare primary stress by vowel position. These approximations can hide real differences. Two spellings with the same root were not merged.

| Outcome | Count |
| --- | ---: |
| Absent spelling | 1,672 |
| Only names, capitalized forms or other excluded records | 1,643 |
| No eligible IPA | 2,131 |
| No reading matched | 416 |
| One reading matched | 1,723 |
| Some but not all readings matched | 51 |
| Readings collapsed under normalization | 8 |
| All readings matched distinctly | 793 |

Of 793 complete matches, 497 received proposals, including 439 with US evidence throughout and 58 relying partly on unmarked readings. The other 296 lacked clear explanations. Matching all pronunciations does not by itself explain them.

## Experiment 2 · AI-assisted review

[frequent.csv](frequent.csv) includes the entire 941-row intersection, with the 99 exclusions retained and labeled. Compare **Evidence tier** with **First-pass class** on the same spelling. Each row records its rank, existing IPA, proposed teaching point, draft or review note, match count and reference links. The exact exclusion decisions are in the rows. The sample removes mixed tokens such as *US/us* and place-name collisions such as *Reading/reading*.

Codex examined IPA contrasts, grouped recurring differences with scripts and drafted explanations, including shared wording for repeated sound patterns. Context labels drew on role, sense, inflection and emphasis. Sound-pattern labels required readings together in the same entry. Selected words received additional dictionary checks. Reviewers saw the earlier results. This measures coverage under different review criteria, not model accuracy or a blind comparison.

| Primary label | US-tagged | General English | Second source | Total |
| --- | ---: | ---: | ---: | ---: |
| Grammar | 24 | 6 | 2 | 32 |
| Meaning | 5 | 9 | 1 | 15 |
| Tense | 1 | 0 | 0 | 1 |
| Construction | 0 | 0 | 1 | 1 |
| Strong and weak | 8 | 9 | 0 | 17 |
| Stress | 5 | 2 | 0 | 7 |
| Speaker variation | 70 | 7 | 0 | 77 |
| Shorter form | 46 | 21 | 0 | 67 |
| Weak vowel | 31 | 21 | 0 | 52 |
| **Supported candidates** | **190** | **75** | **4** | **269** |

US-tagged means every local reading had a US-tagged match. General English required at least one unmarked match. The four supplementary cases used Cambridge for *update*, *aged* and *corps*, and American Heritage for *short-lived*. These tiers describe evidence for candidates. They do not certify every sentence or guarantee that readings are interchangeable. Grammar and meaning take precedence when they explain a stress contrast.

For the same 842 spellings, experiment 1 classified 197 and experiment 2 classified 269. The second pass retained 196, added 73 and held back *segment* because [Cambridge](https://dictionary.cambridge.org/pronunciation/english/segment) gives initial stress for both US roles. Of the 73 additions, 18 had US tags for all readings, 51 relied on some unmarked evidence and four used a second source. Restricting both passes to US-tagged matches gives 173 and 190.

The other 573 split into 13 **Partial support**, 457 **AI draft** and 103 **Hold**. Within the 457, the proposed labels were 254 weak vowel, 105 shorter form, 74 speaker variation, eight strong and weak, eight stress and eight grammar. These counts are fixed regardless of subsequent review.

## Verification boundary

From the repository root, run `python3 research/ambiguity/check.py` for the counts, joins and review queue. With wordfreq 3.1.1 installed, add `--frequency` to recompute the exact top-5,000 overlap and ranks. The CSVs preserve historical judgments. The checker does not regenerate AI prose, reproduce the full extraction or independently validate pronunciation claims.

## Attribution and reuse

The CSVs contain research results with third-party source data. Retain these credits and applicable source terms when sharing. Review source terms before importing data into a release.

- IPA derived from CMUdict by Carnegie Mellon University through cmu-pronouncing-dictionary 3.0.0. See the [CMU notice](../../../extension/public/CMU-LICENSE.txt), [wrapper notice](../../../extension/public/DICTIONARY-LICENSE.txt) and [curated supplements](../../../extension/READINGS.md).
- Matching and part-of-speech evidence adapted from [English Wiktionary contributors](https://en.wiktionary.org/wiki/Wiktionary:Copyrights) via Kaikki. The sample links to individual entries. Changes include filtering, IPA comparison and classification.
- Frequency ranks are a filtered subset of [Robyn Speer’s wordfreq data](https://github.com/rspeer/wordfreq#license). See its [CC BY-SA 4.0 data license](https://creativecommons.org/licenses/by-sa/4.0/) and linked credits. Sources include Google Books Ngrams, Leeds Internet Corpus, Wikipedia, ParaCrawl, OpenSubtitles through OPUS, and freely available SUBTLEX lists by Marc Brysbaert and colleagues. The source code license is separate from data terms.
