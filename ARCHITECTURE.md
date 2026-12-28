# Phonetik architecture

The Chrome extension lives in `extension/`. All extension paths and commands below are relative to that directory.

## Chrome integration

Use Manifest V3, TypeScript and Vite. Route the selection menu, context menu and shortcut through the same toggle logic. Use activeTab and scripting for top-frame reader injection on toolbar, context menu or shortcut activation. Chrome owns optional HTTP(S) grants. The worker reconciles persistent dynamic registration on install, startup and grant changes. Passive status checks never inject. Guard repeated injections in the isolated world. The service worker supplies packaged lexicon JSON only on first conversion. Selection text stays local. A weak map holds each word’s original spelling, dictionary variants, rendered text and focus state. Unknown words have no variants. Reuse a wrapper per original text node across additions. Restore only selected spans and return the original text node after its last annotation is removed, preserving intervening site edits. All selections share one hover card. Read current tab state when deciding which action applies.

A successful page conversion sets a document-local flag until the last annotation is removed. While active, selection Add uses Full IPA without writing to storage. Collect touched focused spans once per word, then replace their contents from the original dictionary variants after traversing the selection. Without page IPA, bind the Add label and click to the same saved choice. Discard delayed storage replies after dismissal or reselection.

The toolbar sends page commands to frame zero of the active tab without extra permissions. Build its entry separately so shared Sound Focus code creates no module imports in the classic content script.

The top reader follows visible same-origin frames through `contentDocument` and shares one dictionary and annotation map. Each document uses its own DOM constructors, selection menu and scroll anchor. A frame rewritten with `document.open()` needs new listeners on its replacement root. Restore existing annotations before converting each body, and release saved text nodes when a frame goes away. No reader is injected into child frames.

## Research boundary

The [ambiguity study](research/ambiguity/README.md) is separate from the extension build. Keep detection based on the packaged readings. Editorial review decides which explanations accompany those readings. Do not bundle study CSVs, issue text or unreviewed drafts. Reviewers can trace decisions by exact spelling.

## Pronunciation

Build a local index from a pinned CMU Pronouncing Dictionary release. Preserve ordered variants. Document the ARPAbet mapping, syllable stress placement and rhotic vowel conventions with examples before generating the index. Use broad learner-friendly American IPA. Dictionary entries cannot reliably predict reductions, flaps or contextual readings. Use Cambridge as a presentation reference only.

The dictionary build appends the original supplements from src/readings.json without changing the first reading. Only this file can add IPA. src/cards.ts combines those cards with reviewed examples from src/explanations.json and sound differences grouped by note in src/contrasts.json. Notes alone make no contextual claim. Unassigned variants remain visible. See [reading notes](extension/READINGS.md).

Keep lookup pure. Return original spelling, distinct IPA alternatives and unknown status. Compare normalized tokens while preserving exact source offsets. Keep punctuation outside replacements. No remote services or runtime downloads. IPA lookup remains independent of audio synthesis.

`inlineReadings` in `focus.ts` selects a reviewed weak form when the packaged entry includes it. For practice defaults, `practiceReading` requires both strings in the reviewed pair in `src/practice.json`, in either dictionary order, with no other variants. The first string in the review is the practice target. Full IPA, selection expansion and Sound Focus share this choice. Keep the original variants for dotted underlines and hover. Card wording and research labels cannot select a reading.

The selection menu saves only a numeric Sound Focus mask in chrome.storage.local. The pure focus module aligns spelling groups to each IPA string with memoization. Uncommon spellings and silent letters cost more. Only a final n’t can align n with /ən/. For -ed, verify a plausible base in at least one reading, then compare endings independently of changes in the stem.

U sounds combines two independent filter bits, one for each pair. Only in U practice, group /j/ followed by /uː/ into one target before comparing readings, even when the spelling aligns separately as in *you*. This keeps *cute* out of Pull / Pool. The broader Vowels mode still marks the vowel alone.

The offline study check can flag optional /j/ before /uː/ after /n/, /t/ or /d/. It compares both complete IPA strings, accounting for the onset boundary used by the converter. Reviewed choices such as *new* use the existing practice list. The extension never deletes a /j/ from a transcription.

Compare selected phone sequences between spelling boundaries shared by complete alignments. Vowels tracks explicit primary stress on the next vowel when all compared readings specify it. Keep original letters on disagreement. A failed alignment cannot establish a silent phone. Skip words with an unaligned first reading and omit incomplete alternatives from comparison. Hover always uses the complete original list. The frequency sample and card labels never participate in alignment.

## Rendering and restoration

Sound Focus and Full IPA inherit the page’s font family and weight through `all: unset` on the inline spans. Chrome handles fallback for missing glyphs. The S/Z exceptions filter narrows the matches and uses the same blue IPA marks as regular S and Z.

The reader adds a solid underline to ambiguous parts and suppresses the dotted word underline if any part has one. Full IPA removes the marks and uses the same thin dotted word underline as other words with alternatives. Hover styling is independent of pronunciation.

The hover card anchors its nearest edge to the word. Transparent padding on the popover keeps the 2 px gap interactive. Near that edge, entering another word waits 150 ms before switching cards so the pointer can cross it on the way to a button.

Map selection offsets to text nodes before changing the page. Keep original nodes and offsets in memory. Use safe DOM methods and scoped styles for inline annotations and hover text. Avoid rewriting parent HTML. Verify restoration across inline elements and avoid overwriting unrelated edits by the site.

On macOS run `swift extension/scripts/check-fonts.swift` from the repository root to inspect direct glyph coverage. Check the fonts Chrome actually uses under **Rendered Fonts** in DevTools.

## Verification

Use unit tests for lookup and transcription. Use a local browser fixture for selections, page integrity and offline behavior, then test the unpacked extension in Chrome. Measure conversion separately from dictionary startup.

### Dictionary conventions

Use cmu-pronouncing-dictionary 3.0.0 (ISC wrapper, CMU license in public/). Map each ARPAbet phone in scripts/ipa.mjs. AH0 becomes ə, stressed AH becomes ʌ, ER0 becomes ɚ and stressed ER becomes ɝ. Use r, iː and uː, with short i for unstressed IY. Omit stress marks on single syllables. For longer words, place ˈ and ˌ before the longest plausible onset preceding the marked vowel (design → dɪˈzaɪn). This is an approximation across morpheme boundaries. Deduplicate variants after conversion.

## Mac companion

The standalone Swift app in `recorder/` uses AppKit and AVFoundation. It records mono 24 kHz PCM WAV files in temporary storage and exposes file URLs through the clipboard and drag and drop. It has no connection to the Chrome extension or network.

## Offline listening

When a known word’s card opens, build a range for its paragraph (`p` or `role="paragraph"`). Otherwise use the contiguous inline text in the nearest block. The selection menu uses the user’s selected range. Both paths recover original English from the live text and annotations, counting each Sound Focus word once and treating line breaks as spaces.

Phonon 40M English (Q8) ships with Easton, Micah, Zoey and Juniper. The build pins Gradium revisions and SHA-256 hashes in extension/scripts/package-voice.mjs. The 31M model and voices are Apache 2.0. The default 40M English build uses CC BY-NC 4.0 weights. A prebuild check verifies assets before Vite clears dist. The 40M weights use the published SHA-256 and config uses the upstream Git blob ID. The phonon-tts 0.9.0 browser runtime (MIT or Apache 2.0) supplies the streaming API and WASM worker. The extension CSP allows packaged WebAssembly and restricts fetches to its own origin.

The offscreen permission gives the extension one shared audio document independent of website scripts. Start loading on conversion and reconnect on hover or play after Chrome retires the document. Only explicit playback sends text through an internal port. The renderer schedules PCM frames on the Web Audio clock, keeping 30 ms before detected speech. Stop, replacement, restore or a disconnected tab abort generation and close the audio context. No text or audio is persisted.

The toolbar popup and offscreen document share extension-origin localStorage for voice and speed only. Preview uses the existing audio port with a fixed example. No additional permissions are needed. At non-default speeds, @soundtouchjs/core 2.1.1 (MPL-2.0) stretches successive PCM frames without changing pitch. The build copies the required modules and license. Normal playback bypasses stretching.
