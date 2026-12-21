# Offline pronunciation cards

The local 1.1.0 build explains 279 spellings. The [review log](../research/ambiguity/reviews.csv) records the 269 study decisions. Six already had S and Z cards. The other 263 comprise 60 new contextual cards and 203 notes about variation. The original 16 remain intact. All examples are original.

A square, underlined mark means the selected sound or vowel stress can change. Compare *read* in “I read every day” and “I read it yesterday.” The same cue on *either* shows a choice between two sounds in the same phrase. The mark can appear even when we lack an explanation, as in *vase*. Audio reads the spelling independently.

## How to add examples

1. Check every existing pronunciation and follow the [contributor guide](../CONTRIBUTING.md). Record the evidence by spelling. The original draft for *putting* reversed the vowels. Check [put](https://www.oxfordlearnersdictionaries.com/us/definition/english/put) and [putt](https://dictionary.cambridge.org/us/dictionary/english/putt) before changing the corrected examples.
2. Edit [explanations.json](src/explanations.json). Use `rows` with `role`, `ipa` and `example` for a contextual contrast. A reading can appear in multiple roles. For variation within one context, give a short `note` and one shared `example`. Keep IPA in dictionary order for the inline reading.
3. Run the [study check and extension tests](../README.md#for-developers). Include a counterexample and check the exact letter marked, combined filters, Full IPA, hover and restoration. Never infer a rule from spelling or automatically copy research prose.

## Original S and Z families

The links below document the pronunciation distinctions. We keep Phonetik's existing American IPA conventions and dictionary order. The two forms of the suffix in *uses* come from CMUdict. The variable consonant precedes that suffix.

| Headword | Other forms | Contrast |
| --- | --- | --- |
| [use](https://dictionary.cambridge.org/pronunciation/english/use) | uses | noun /s/, verb /z/ |
| [abuse](https://dictionary.cambridge.org/pronunciation/english/abuse) | abuses | noun /s/, verb /z/ |
| [misuse](https://dictionary.cambridge.org/pronunciation/english/misuse) | misuses | noun /s/, verb /z/ |
| [reuse](https://dictionary.cambridge.org/dictionary/english/reuse) and [re-use](https://dictionary.cambridge.org/pronunciation/english/re-use) | reuses | noun /s/, verb /z/ |
| [excuse](https://dictionary.cambridge.org/pronunciation/english/excuse) | excuses | noun /s/, verb /z/ |
| [close](https://dictionary.cambridge.org/pronunciation/english/close) | | adjective and adverb /s/, verb and the noun meaning end /z/ |
| [closer](https://dictionary.cambridge.org/pronunciation/english/closer) | | comparative of close /s/, noun for someone or something that closes /z/ |
| [diffuse](https://dictionary.cambridge.org/pronunciation/english/diffuse) | | adjective /s/, verb /z/ |
| [house](https://dictionary.cambridge.org/pronunciation/english/house) | | noun /s/, verb /z/ |
| [warehouse](https://dictionary.cambridge.org/pronunciation/english/warehouse) | | noun /s/, verb /z/ |
| [refuse](https://dictionary.cambridge.org/pronunciation/english/refuse) | | first-syllable stress and /s/ for garbage, final stress and /z/ for declining |

[readings.json](src/readings.json) is the original source of supplementary IPA. Its historical `at` offsets are retained for regression tests. Sound Focus finds contrasts independently. The build appends missing transcriptions for *house*, *warehouse*, *refuse* and *reuses*. Other explanation cards leave the dictionary untouched.

The initial scan of CMUdict found 25 entries differing only by final /s/ vs /z/. Seven had clear grammatical contrasts. Other candidates included names, technical terms and variants without evidence of distinct grammatical readings. Do not infer a role from the consonant. For instance [espouse](https://dictionary.cambridge.org/pronunciation/english/espouse) has a verb reading, and [Rouse](https://dictionary.cambridge.org/dictionary/english/rouse) can be a surname. [Houses](https://dictionary.cambridge.org/pronunciation/english/houses) cannot be inferred by simply adding a suffix to the singular noun.
