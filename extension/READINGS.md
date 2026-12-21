# S and Z reading cards

An underlined white letter on dark orange means the highlighted letter can change with grammar or meaning. It is never a prediction about the sentence. The cards show useful US examples, without attempting to list every sense. All examples are original.

## Reviewed families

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

## How to extend coverage

Edit src/readings.json. The zero-based field `at` identifies the s in the original word. Add separate rows for each relevant role. Include an example using that spelling. Use existing transcriptions whenever possible. The build adds any missing readings to the generated dictionary. Additions cover the verb forms of house and warehouse, the noun reading of refuse and both regular inflections of reuse in reuses. The hover card preserves extra dictionary variants independently of the labeled examples.

The initial scan of CMUdict found 25 entries differing only by final /s/ vs /z/. Seven had clear grammatical contrasts. Other candidates included names, technical terms and variants without evidence of distinct grammatical readings. Do not infer a role from the consonant. For instance [espouse](https://dictionary.cambridge.org/pronunciation/english/espouse) has a verb reading, and [Rouse](https://dictionary.cambridge.org/dictionary/english/rouse) can be a surname. Ordinary dictionary alternatives retain their existing behavior. [Houses](https://dictionary.cambridge.org/pronunciation/english/houses) cannot be inferred by simply adding a suffix to the singular noun.

Run the focus, dictionary and browser tests after a change. Check combined filters, the precise letter marked, and hover after expansion to Full IPA.
