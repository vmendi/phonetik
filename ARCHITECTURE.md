# Phonetik architecture

The Chrome extension lives in `extension/`. All extension paths and commands below are relative to that directory.

## Chrome integration

Use Manifest V3, TypeScript and Vite. Route the context menu and one configurable shortcut through the same toggle logic. Start with activeTab, scripting and contextMenus permissions. Inject only on user action. Keep the active passage in the page context so worker suspension cannot lose restore state. Read current tab state when deciding which action applies.

## Pronunciation

Build a local index from a pinned CMU Pronouncing Dictionary release. Preserve ordered variants. Document the ARPAbet mapping, syllable stress placement and rhotic vowel conventions with examples before generating the index. Use broad learner-friendly American IPA. Dictionary entries cannot reliably predict reductions, flaps or contextual readings. Use Cambridge as a presentation reference only.

Keep lookup pure. Return original spelling, distinct IPA alternatives and unknown status. Compare normalized tokens while preserving exact source offsets. Keep punctuation outside replacements. No remote services, runtime downloads or model calls.

## Rendering and restoration

Map selection offsets to text nodes before changing the page. Keep original nodes and offsets in memory. Use safe DOM methods and scoped styles for inline annotations and hover text. Avoid rewriting parent HTML. Verify restoration across inline elements and avoid overwriting unrelated edits by the site.

Start with Arial, Helvetica, sans-serif for converted text. Inherit size, color and spacing. On macOS run `swift scripts/check-fonts.swift` to inspect direct glyph coverage. This does not test Chrome fallback, layout or other platforms. Bundle a licensed font only if rendering tests justify it.

## Verification

Use unit tests for lookup and transcription. Use a local browser fixture for selections, page integrity and offline behavior, then test the unpacked extension in Chrome. Measure conversion separately from dictionary startup.

### Dictionary conventions

Use cmu-pronouncing-dictionary 3.0.0 (ISC wrapper, CMU license in public/). Map each ARPAbet phone in scripts/ipa.mjs. AH0 becomes ə, stressed AH becomes ʌ, ER0 becomes ɚ and stressed ER becomes ɝ. Use r, iː and uː, with short i for unstressed IY. Omit stress marks on single syllables. For longer words, place ˈ and ˌ before the longest plausible onset preceding the marked vowel (design → dɪˈzaɪn). This is an approximation across morpheme boundaries. Deduplicate variants after conversion.

## Mac companion

The standalone Swift app in `recorder/` uses AppKit and AVFoundation. It records mono 24 kHz PCM WAV files in temporary storage and exposes file URLs through the clipboard and drag and drop. It has no connection to the Chrome extension or network.

## Offline listening

The reader uses Web Speech synthesis with an explicit localService US English voice, preferring Samantha. Wait for voice discovery and fail visibly if unavailable. Never use an unspecified voice. Only keep original readable text in page memory. The voice interprets spelling independently of dictionary variants. No new permissions or dependencies.
