# Phonetik V1

## Reading flow

Select a passage on an ordinary Chrome webpage. Choose **Convert to IPA** from the context menu or use the extension shortcut. Replace the selected English with continuous American English IPA in place. Keep punctuation, whitespace, links and formatting. Omit enclosing slashes in the passage.

For example, “The design” could appear as “ðə dɪˈzaɪn” when using the weak form of “the”. The dictionary supplies pronunciations without sentence interpretation.

- Hover over a converted word to see the original spelling and IPA in slashes.
- Show the first distinct dictionary pronunciation. Use a subtle dotted underline when alternatives exist and list all distinct forms on hover. Dictionary order cannot establish the intended meaning of “read”.
- Keep unknown words unchanged with a subtle distinct marker. Never invent a pronunciation.
- Preserve size, color and spacing where practical. Prefer a locally available IPA-capable font. Verify legibility and allow normal reflow.
- Restore only through **Restore original text** in the context menu or the same keyboard shortcut. Escape and ordinary clicks leave the conversion intact.
- Support one active passage per page. Proposed default while active is to use either action to restore, even if the selection changes. Select another passage after restoring.
- Scope V1 to readable webpage text. Leave editable fields and unsupported selections untouched.

## Acceptance checks

- Load the unpacked build in Chrome. Try one paragraph and a selection spanning paragraphs on an ordinary article.
- Verify both activation methods and both restore methods. Test Escape, normal clicks and changed selections.
- Check “design” → “dɪˈzaɪn”, both forms of “read”, an unknown token, original spelling on hover, punctuation, partial selections, emphasis and a working link.
- Verify restoration preserves original text, element identity, formatting and link behavior.
- With the article already loaded and networking disabled, repeat the workflow including first conversion.
- Target under 100 ms from activation to DOM update for a typical paragraph after dictionary initialization. Record sample size, device and measurements separately from cold startup.
