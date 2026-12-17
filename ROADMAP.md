# Phonetik roadmap

## V1 local build

- [x] Separated `extension/` and `recorder/`. Verified all four extension tests and the recorder build and self-test after the move.

- [x] Manifest V3, context menu and configurable shortcut with one active passage per page.
- [x] Reproducible offline IPA index, 126,046 dictionary keys, attribution and pronunciation tests.
- [x] Hover details, variants, unknown markers, partial selections and multi-paragraph restoration.
- [x] Highlight the word associated with the hover card. Chrome tests verify moving between words, using audio controls and clearing the highlight on dismissal.
- [x] Automated Chrome checks, timing measurements and installation guide in README.md.
- [x] Offline word and passage playback. Browser tests simulate voice selection and stopping. A separate offline Chrome for Testing run received a real Samantha completion event for “design”. Listening quality remains unverified.
- [ ] Hands-on check of native right-click and keyboard activation in the intended Chrome profile.

## Verification

Chrome for Testing 160 on Apple M5 Pro loaded the unmodified unpacked folder and registered the shortcut without permanent site access. Offline callback tests used an instrumented copy as described in README.md. An initial short selection took 47 ms including dictionary startup. Ten warm conversions of a 120-word paragraph took approximately 2 ms each, measured from handler invocation through the menu update after DOM replacement, excluding browser UI and paint.

An additional offline test converted 426 words from three paragraphs of Wikipedia's English language article and restored the exact original HTML in a local fixture. This check covers article markup, not the live website's scripts or styles.

## Mac companion

- [x] Moved recorder source into `recorder/` and verified repeat builds, local signing, WAV decoding and private clipboard transfer on Apple silicon.

## Later ideas

Revisit interlinear reading, Sound Focus and optional contextual AI after actual reading practice. Keep V1 entirely offline.
