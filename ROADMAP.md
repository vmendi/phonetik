# Phonetik roadmap

## Pronunciation ambiguity

- [x] Consolidated the [top-20,000 study](research/ambiguity/README.md) into one review queue. Verified all 2,371 eligible spellings, ranks and IPA.
- [x] Local 1.1.0 compares focused sounds across dictionary variants. An offline scan of all 8,437 spellings found 6,530 with an ambiguity cue in at least one of the six filters. Differences outside the filters and incomplete alignments can leave a word without a cue. Full IPA retains every reading.
- [x] Reviewed [269 candidates](research/ambiguity/reviews.csv) and retained all 16 original cards. Six overlapped, giving 279 distinct cards. All 24 tests passed on both 31M and 40M, including offline hover, Full IPA and restoration. The lexicon hash is unchanged.
- [x] Local 1.1.3 covers [613 two-reading spellings](research/ambiguity/README.md#reviewing-the-613-pairs) across all sounds. Added 187 practice readings, 16 contextual cards and 410 sound comparisons. Verified 6,396 spellings with orange cues, all 31 tests on both 31M and 40M, and an unchanged lexicon.
- [x] Local 1.1.4 screens for optional /j/ before /uː/. Six reviewed pairs including *new* now use blue /uː/ with both readings on hover. Verified exactly six affected spellings, 6,390 with orange cues, the unchanged lexicon and all 31 tests on both 31M and 40M.
- [x] Local 1.1.5 uses the same blue for every sound and adds a solid underline where the reading varies. Checked light and dark backgrounds, hover, dotted alternatives, Full IPA and restoration. All 31 tests passed on both voice models. The same 6,390 spellings retain ambiguity cues.
- [x] Local 1.1.6 shows IPA for S/Z exceptions. Sound Focus and Full IPA inherit the page’s font and weight. Verified the original phonetic output across all 20,481 matching entries and checked Chrome’s fallback for missing IPA characters on a Georgia page. All 32 tests passed on both voice models.
- [ ] Classify 1,175 unreviewed spellings, starting with the 34 grammar and eight meaning leads.
- [ ] Work through the nine partial, 237 draft and 65 remaining held entries as evidence arrives. Keep their original study labels intact.

## V1 local build

- [x] Separated `extension/` and `recorder/`. Verified all four extension tests and the recorder build and self-test after the move.

- [x] Manifest V3, context menu and configurable shortcut for IPA conversion.
- [x] Reproducible offline IPA index, 126,046 dictionary keys, attribution and pronunciation tests.
- [x] Hover details, variants, unknown markers, partial selections and multi-paragraph restoration.
- [x] Highlight the word associated with the hover card. Chrome tests verify moving between words, using audio controls and clearing the highlight on dismissal.
- [x] Keep the hover card 2 px from the word. Verified pauses above and below the line and diagonal movement to the audio controls in Chromium. All 32 tests passed on both 31M and 40M.
- [x] **Hear passage** reads the hovered word’s paragraph. Verified the text sent to offline speech for single-word and multi-paragraph conversions, page Sound Focus and Full IPA expansion. All 32 tests passed on both 31M and 40M.
- [x] Click a converted word for offline pronunciation. Verified direct playback, modified clicks and link navigation in Chrome for Testing.
- [x] Automated Chrome checks, timing measurements and installation guide in README.md.
- [x] Phonon 31M streaming playback with Easton replaces system speech. Verified generation, interruption, restore, and idle restart offline in Chrome for Testing.
- [x] Phonon 40M English Q8 is the default in 0.3.0. Verified offline playback, interruption and idle restart. See IDEAS.md for the listening comparison.
- [x] Version 0.4.0 adds the toolbar panel. Verified four offline voice previews, saved settings, word and passage playback after idle, and pitch retention on a test tone. All seven tests passed.
- [x] Version 0.5.0 adds the automatic selection menu. Verified mouse selection, Add, Remove, Hear, Stop, original spelling for IPA audio and editable-field exclusion offline.
- [x] Version 0.5.1 scopes Add and Remove to selected words. Verified mixed selections, repeated words, incremental conversions and link restoration.
- [x] Version 0.6.0 adds Sound Focus. Verified sound matching, combined filters, saved choices, full IPA and selective removal. All nine tests passed.
- [x] Version 0.7.0 adds toolbar page conversion and removal. Verified filter replacement, scroll position, dynamic additions and restoration in Chrome. All ten tests passed.
- [x] Version 0.7.1 adds V and F to both Sound Focus menus. Verified standalone and combined filters. All ten tests passed.
- [x] Version 0.7.2 adds voiced and unvoiced TH to both Sound Focus menus. Verified /ð/ and /θ/ alone and with other filters. All ten tests passed.
- [x] Version 0.7.3 groups /ə/, /ʌ/ and /ɚ/ under Schwas. Verified *above*, *handcuffs* and *butter*. All ten tests passed.
- [x] Version 0.7.4 adds -ed endings to both Sound Focus menus. Verified single consonants, extra syllables, combined filters and restoration. All eleven tests passed.
- [x] Version 0.7.5 adds optional S and Z exceptions in both menus. Verified spelling swaps, mixed filters and saved choices. All twelve tests passed.
- [x] Version 0.7.6 adds independent V and F exceptions in both menus. Verified spelling swaps and combined filters. All thirteen tests passed.
- [x] Local 1.0.1 names the Add action and replaces the old full-transcription label with Full IPA. Verified that page-wide Sound Focus allows Full IPA on individual words and mixed selections without changing saved filters. All 15 tests passed on both 31M and 40M.
- [x] Fixed negative contractions in Sound Focus. Verified both apostrophes, S and Z exceptions, combined Schwas and Chrome restoration. All 16 tests passed on both 31M and 40M.
- [x] Local 1.0.2 adds amber S and Z cues and offline grammar cards for 16 spellings. Verified Exceptions only, mixed filters, hover, Full IPA expansion and restoration. All 19 tests passed on 31M and 40M.
- [x] Local 1.0.3 distinguishes regular and ambiguous marks by brightness, shape and underline. Verified in Chrome with grayscale emulation. All 19 tests passed on the 40M build.
- [x] Local 1.1.1 adds U sounds with independent Cut / Cute and Pull / Pool pairs. Verified both menus, saved choices, hover and restoration offline. The scan now finds ambiguity cues for 6,590 spellings with the same dictionary. All 26 tests passed on both 31M and 40M.
- [x] Local 1.1.2 defaults to 14 reviewed weak forms and keeps dotted underlines with all readings on hover. Added *to*, *the* and *for* for 282 cards total. Verified 6,576 spellings with orange cues and an unchanged lexicon. All 29 tests passed on both 31M and 40M.
- [x] Local 1.1.6 reads visible same-origin frames without extra permissions. Verified Sound Focus, hover, selection expansion, Full IPA and exact restoration on an embedded article. All 34 tests passed on both voice models.
- [ ] Hands-on check of native right-click and keyboard activation in the intended Chrome profile.

## Verification

On an Apple M5 Pro in headless Chrome 160, Phonon 40M scheduled the first frame in 202 ms for the first word and 70 ms for a warm 120-word passage. All five tests passed. With 31M, an offline clean-build run scheduled the first audio after 188 ms for the first word and 55 ms for a warm 120-word passage. The passage began scheduling before synthesis completed. Measurements exclude the audio device, and voice quality still needs listening feedback.

Before the automatic selection menu, Chrome for Testing 160 on Apple M5 Pro loaded the unmodified unpacked folder and registered the shortcut without permanent site access. Offline callback tests used an instrumented copy as described in README.md. An initial short selection took 47 ms including dictionary startup. Ten warm conversions of a 120-word paragraph took approximately 2 ms each, measured from handler invocation through the menu update after DOM replacement, excluding browser UI and paint.

An additional offline test converted 426 words from three paragraphs of Wikipedia's English language article and restored the exact original HTML in a local fixture. This check covers article markup, not the live website's scripts or styles.

## Mac companion

- [x] Moved recorder source into `recorder/` and verified repeat builds, local signing, WAV decoding and private clipboard transfer on Apple silicon.

## Later ideas

See [IDEAS.md](IDEAS.md) for deferred Phonon features, pronunciation discoveries such as *were*, and learning experiments.

## Public distribution

- [x] Prepared v0.7.6 with Apache-licensed Phonon 31M, four voices and third-party notices. All 13 tests passed. Verified the extracted Chrome ZIP with the Sound Focus demo offline. The local 40M build remains separate.

- [x] Tested v1.0.0 with on-demand site access. All 13 tests passed against the extracted GitHub ZIP with Phonon 40M (CC BY-NC 4.0). The Web Store package uses 31M.

- [x] Verified 1.1.5 on both voice models. All 31 tests passed per build. An unpacked Chromium upgrade from 1.0.0 retained voice, speed, Sound Focus and a test site grant.
- [x] Verified 1.1.6 from extracted 31M and 40M ZIPs with all 34 tests passing on each. A Chromium upgrade from 1.1.5 retained voice, speed, Sound Focus and a test site grant.
