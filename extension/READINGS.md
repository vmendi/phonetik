# Offline pronunciation cards

Local 1.1.5 offers guidance for 895 spellings. These include 16 original cards, 282 cards with examples, 404 sound comparisons and 193 practice readings. The [review log](../research/ambiguity/reviews.csv) covers 885 approved study entries. All examples are original.

A solid underline on a blue highlight means the selected sound or vowel stress can change. Compare *read* in “I read every day” and “I read it yesterday.” The same cue on *either* shows a choice between two sounds in the same phrase. The mark can appear even when we lack an explanation, as in *vase*. A thin dotted underline across a word means other readings are available on hover. Audio reads the spelling independently.

## Weak forms

For neutral speech, default to the Weak row for *a, an, and, are, can, for, has, her, or, than, the, them, to* and *was*. Annotated words keep a dotted underline. Hover still lists all dictionary pronunciations. The setting applies even in isolation or where the speaker might emphasize the word.

[Cambridge on *to*](https://dictionary.cambridge.org/us/pronunciation/english/to) and [*for*](https://dictionary.cambridge.org/us/pronunciation/english/for) supports the weak and strong pairs. [Oxford on *the*](https://www.oxfordlearnersdictionaries.com/definition/english/the) gives /ðə/ and /ði/ before vowels. The extension defaults to /ðə/ without inspecting the next word. Leave /tɪ/, /frɚ/ and /ðʌ/ under **Also listed** until we can explain them.

## Practice readings

**Practice** suggests one American pronunciation for reading aloud. **Also listed** preserves the other dictionary reading without guessing its frequency, region or purpose. For example, [Cambridge gives /ɡʊd/](https://dictionary.cambridge.org/pronunciation/english/good). Practice the vowel of *pull* in *good*. We have no evidence for assigning /ɡɪd/ to a particular phrase.

The [pair list](src/practice.json) stores the practice target first. Only the exact two transcriptions qualify, in either dictionary order. The list is separate from weak forms. A weak vowel in a dictionary entry alone cannot establish a weak form.

When context matters, compare examples. A bank *transfer* has first-syllable stress. In “transfer the money,” [Cambridge](https://dictionary.cambridge.org/pronunciation/english/transfer) gives first-syllable stress in US English and [Moby](https://www.gutenberg.org/files/3205/files/mpron.txt) also supplies a final-stress verb. Similarly, [*beloved*](https://dictionary.cambridge.org/us/pronunciation/english/beloved) has two adjective endings. The [noun *contents*](https://dictionary.cambridge.org/us/pronunciation/english/contents) and [verb *content*](https://dictionary.cambridge.org/us/pronunciation/english/content) illustrate different stress patterns.

For [*new*](https://dictionary.cambridge.org/us/pronunciation/english/new), practice /nuː/. The other reading, /njuː/, includes the y sound in *yes*. Omitting that sound is called [yod-dropping](https://btk.ppke.hu/uploads/articles/172337/file/Krist%C3%B3_Introduction%20to%20the%20history%20of%20the%20English%20language.pdf#page=51). The same practice choice applies to [*news*](https://dictionary.cambridge.org/us/pronunciation/english/news), [*due*](https://dictionary.cambridge.org/us/pronunciation/english/due), [*duty*](https://dictionary.cambridge.org/us/pronunciation/english/duty), [*tube*](https://dictionary.cambridge.org/us/pronunciation/english/tube) and the plural of [*revenue*](https://dictionary.cambridge.org/pronunciation/english/revenue).

When only the sound difference is clear, compare the IPA directly. For *needed*, listen for /ɪd/ or /əd/. The [review method](../research/ambiguity/README.md#reviewing-the-613-pairs) explains the evidence limits.

## How to add examples

1. Check every existing pronunciation and follow the [contributor guide](../CONTRIBUTING.md). Record the evidence by spelling. The original draft for *putting* reversed the vowels. Check [put](https://www.oxfordlearnersdictionaries.com/us/definition/english/put) and [putt](https://dictionary.cambridge.org/us/dictionary/english/putt) before changing the corrected examples.
2. Edit [explanations.json](src/explanations.json). Use `rows` with `role`, `ipa` and `example` for a contextual contrast. A reading can appear in multiple roles. For variation within one context, give a short `note` and one shared `example`. Use [contrasts.json](src/contrasts.json) for sound differences alone. Keep each word in one file. Review any change to inline defaults separately.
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
