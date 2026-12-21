# Help explain a pronunciation

Can you help someone decide how to say one word? You can contribute without installing Phonetik or writing code.

1. Pick a word you encountered, or browse the [top-20,000 study](research/ambiguity/2026-12-21-20k/frequent.csv). Try *advocate*, *dove* or *buffet*. Look for **Unreviewed** in the evidence column. Search the [issues](https://github.com/vmendi/phonetik/issues) and [review history](research/ambiguity/reviews.csv) for the exact spelling first.
2. Compare the readings in **Existing IPA**. A useful explanation tells a learner when to choose a reading or when either works. Check a reference that identifies US usage. If sources disagree, describe that disagreement.
3. [Open a pronunciation issue](https://github.com/vmendi/phonetik/issues/new?template=pronunciation.yml) or add evidence to the existing discussion. Put the spelling in the title. Include short original examples and links. Personal observations are welcome when labeled as such.

Keep private passages and recordings out of issues. Write your own examples instead of copying dictionary definitions or example sentences. A word outside the sample is welcome too. Flag missing or incorrect IPA separately so the team can review dictionary coverage independently.

## Example contribution

**Word** — learned

- “We learned together.” One syllable, /lɝnd/.
- “A learned response.” One syllable, /lɝnd/.
- “A learned scholar.” Two syllables, /ˈlɝnɪd/.

The meaning matters even when *learned* is an adjective. [Cambridge](https://dictionary.cambridge.org/pronunciation/english/learned) distinguishes the two adjective readings. [Wiktionary](https://en.wiktionary.org/wiki/learned#English) also lists the verb form.

## Prefer a pull request?

A short Markdown proposal in `research/ambiguity/proposals/<word>.md` is enough. Include the spelling, study ID if applicable, each IPA reading with its example, proposed hover text, sources and open questions. Link the issue if there is one. Keep the dated study files unchanged. A counterexample that prevents an incorrect rule is useful even if it leaves the word unresolved.

Copy this into your proposal and repeat the reading line as needed.

```md
# Word

Study ID or extension version —
Related issue, if any —

- /IPA/ — when it applies — “Original example.”

Suggested hover text —

Evidence for each reading and its use —
Counterexamples or unresolved readings —
```

## Maintainer review

- Check the [study guide](research/ambiguity/README.md) and the current [curated cards](extension/src/readings.json). Review each reading separately. Check meanings, not just parts of speech. Verify cases where the same sound works in more than one role.
- Record the outcome and supporting issue or source in the review history. When evidence conflicts, defer the explanation and preserve all listed IPA. Never let a study tier automatically overwrite a card.
- For a change to the extension, follow the [build and test instructions](README.md#for-developers). Include a regression test for the word and a counterexample. Verify the hover text, both Sound Focus modes where relevant, Full IPA, and restoration. Preserve the current offline behavior and accessible cues.
