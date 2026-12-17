# Phonetik

Phonetik helps English learners hear American pronunciation while reading. Select a passage, read it in IPA, and listen to a word or the whole selection offline.

The Chrome extension lives in [extension/](extension/). The standalone Mac app lives in [recorder/](recorder/).

See the [roadmap](ROADMAP.md) for current work and [ideas and observations](IDEAS.md) for deferred features and pronunciation discoveries.

## Install in Chrome

1. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
2. Click **Load unpacked** and select the `extension/dist` folder inside Phonetik. This is the folder containing manifest.json. Keep it in place.
3. On an ordinary webpage, select a paragraph. Click **Add** to convert it or **Hear** to listen without converting. You can also right-click and choose **Convert to IPA**, or press **Option + Shift + P** on Mac (**Alt + Shift + P** elsewhere).
4. Select IPA words and click **Remove** to restore only those words. Other conversions stay in place. A mixed selection offers **Add** for plain words and **Remove** for IPA words. The shortcut and right-click action favor removal on mixed selections. Clear the selection and use the shortcut to restore everything. Escape dismisses the menu without restoring IPA. Hear changes to Stop during playback. Changing the selection stops menu playback.

If the shortcut is unassigned or conflicts with another extension, set it in `chrome://extensions/shortcuts`. After rebuilding, click the extension's reload button at `chrome://extensions` and refresh any previously converted tabs.

## Convert a whole page

Open Phonetik in the Chrome toolbar and click **Add IPA to page**. No selection is needed. The arrow opens the same Sound Focus choices as the selection menu. Applying a filter replaces all earlier annotations on the page. Click Add again to include newly loaded text. **Remove IPA from page** restores all conversions, including individual selections. Reloading clears the annotations and keeps your preferred filter.

## Sound Focus

Select text, click the arrow beside **Add**, untick **All words**, choose one or more sounds and click **Apply**. Try **S and Z** on “design” to see de**z**ign. Try **V and F** on “of” and “phone” to see o**v** and **f**one. **Voiced and unvoiced TH** marks **ð**is in “this” and **θ**ink in “think”. The mint background also marks sounds whose spelling stays the same. **Vowels** includes **Schwas** (ə, ʌ and ɚ). Choose **All words** again for full IPA.

Add, the shortcut and the context menu reuse your last choice. The storage permission lets the extension save that choice locally. No selected text is saved. Focus uses the first dictionary pronunciation. Matching letters to sounds is approximate, and words without a complete match stay unchanged.

When **S and Z** is selected, check **Exceptions only** to focus on swaps like de**z**ign and quart**s**. This leaves *system*, *city* and *zoo* plain unless another filter applies. Uncheck it to practice all /s/ and /z/ sounds.

**V and F** has its own **Exceptions only** checkbox. It marks o**v** and Gusta**f**, leaving *five*, *off*, *phone* and *laugh* plain. It reads each word independently, so *have to* keeps the dictionary pronunciation of *have*.

Choose **-ed endings** for walk**t**, play**d**, want**ɪd** and need**əd**. The filter checks for a matching base word. It can also mark participles and adjectives and may skip words with an unfamiliar base pronunciation.

## Voice and speed

Click the Phonetik toolbar icon or open Phonetik from Chrome’s Extensions menu. Choose Easton, Micah, Zoey or Juniper and press **Preview voice**. The slider runs from 0.5× to 1.5× in 0.05× steps. Click **1× Normal** to reset speed. Settings save automatically on this device and apply on the next playback, including clicks on IPA words. Closing the popup stops a preview.

## Try it

Select the following sentence on an ordinary webpage, or use any paragraph with a few familiar words.

> I read about the design of the system.

You should see “design” as **dɪˈzaɪn**. Hover over it for the spelling. A dotted underline on “read” reveals **/rɛd/** and **/riːd/**. A tan dashed underline marks an unknown word, which keeps its spelling.

Click **dɪˈzaɪn** to hear “design”. Links still open normally. For linked words or longer passages, hover and choose **Hear word** or **Hear passage**. Hover again to stop playback. Phonon 40M streams audio on the device using your chosen US English voice (Easton by default). The model starts loading when you convert text. The first request after an idle period may take a little longer. Starting another request stops the previous one across tabs. The voice reads the original English and may choose a different pronunciation of “read” than the IPA shown.

The first dictionary pronunciation may be wrong for a sentence. CMUdict gives “of” as /ʌv/ even where you might hear /əv/. The transcription uses approximate syllable boundaries and does not predict connected speech. Some proper names and contractions have no entry.

## Scope and privacy

- The automatic selection menu requires Chrome site access to read and change HTTP and HTTPS pages. The reader runs only in the main frame on allowed sites. It skips editable fields. The extension uses contextMenus for right-click actions and offscreen for local audio playback. No network calls, accounts, analytics or saved passages.
- Converted text is visible to the page like other page content. A site that rewrites its own article may remove the conversion. Refreshing the page clears the conversion.
- Designed for ordinary webpage text. Editors, browser pages, the Chrome Web Store, PDF viewers, frames and shadow DOM are outside the supported scope. Only fully selected words within a text node are handled reliably. Words split by inline markup can be misread.
- Layout can reflow. Converted words use local Arial or Helvetica with sans-serif fallback.

## Extension development

Use Node 22.18 or newer on the Node 22 line and npm. The prebuilt extension requires neither.

```sh
cd extension
npm ci
npm run build
npx playwright install chromium --no-shell
npm test
```

The build type-checks TypeScript, bundles the worker and reader, and generates the offline index in dist. The first build after npm ci needs access to the pinned Gradium files as described below. The build checks file hashes and caches files under node_modules/.cache/phonon. The installed extension uses only packaged assets. See dist/model and dist/phonon for license notices. The build includes the CMU and ISC notices from public. To regenerate icons with Playwright, run `node scripts/icons.mjs` before building.

For the default private, noncommercial 40M build, first request [Gradium access](https://huggingface.co/gradium/phonon-40m-en). From `extension/`, run `PHONETIK_MODEL=40m npm test` with a local read-only `HF_TOKEN` or set `PHONETIK_MODEL_DIR` to a folder containing the approved revision's `model.q8.gguf`, `config.json` and `tokenizer.json`. Never commit credentials or weights. To reproduce the earlier build with the public weights, use `PHONETIK_MODEL=31m npm test`.

The browser tests use a temporary profile. One test loads the unmodified release. The interaction test invokes the registered callbacks in a temporary copy with access to a synthetic test origin. Native Chrome menus and physical shortcuts require a separate hands-on check. To exercise three paragraphs from a trusted local article snapshot, run `ARTICLE_HTML=/path/to/article.html node --test tests/browser.test.mjs` after building.

See [extension/SPEC.md](extension/SPEC.md), [ARCHITECTURE.md](ARCHITECTURE.md) and [ROADMAP.md](ROADMAP.md) for decisions and verification status.

## Phonetik Recorder for Mac

The optional recorder runs independently of Chrome. On Apple silicon with macOS 14 or later and the Xcode Command Line Tools, run these commands from the repository root.

```sh
./recorder/build.sh
open "$HOME/Library/Developer/Phonetik/Build/Phonetik Recorder.app"
```

The build signs the app locally and tests WAV decoding and file copying with synthetic audio and a private clipboard. The test leaves your microphone and normal clipboard untouched.

Click **Record** and allow microphone access to capture your voice. **Stop & Copy** replaces the clipboard with a WAV file you can paste into chat. You can also use **Drag WAV**. Clips stay in the Mac’s temporary PhonetikClips folder until removed. Use **Finder** to locate the latest clip.

Build products stay outside iCloud Drive because synced app bundles can acquire Finder metadata that prevents code signing.
