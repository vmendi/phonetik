# Phonetik

**Practice American English pronunciation while you read the web.**

Phonetik is a free Chrome extension that highlights sounds inside the words on a webpage. Pick a sound you’re working on, listen to a word or sentence, then try saying it yourself. You can start with one sound even if you’ve never used the International Phonetic Alphabet (IPA).

[**Add Phonetik to Chrome**](https://chromewebstore.google.com/detail/phonetik/igbkofkkdkniklkjbjphlmockdaglenm) · [Install the 40M model from GitHub](#install-the-40m-model-from-github)

![A reader selects two sentences, highlights the unexpected z sounds in design and music, and hovers over music to see its IPA and audio controls.](docs/focus.gif)

## Why I built Phonetik

I’m an English learner. Every week, I spend 20 minutes with an accent coach, working on my American English pronunciation.

One day, I learned that the **s** in *design* sounds like a **z**. I’d been reading that word for years without realizing it. How many other words was I mispronouncing without knowing?

I wanted to spot those little surprises between lessons, in the articles I was already reading.

So I built Phonetik for myself.

It’s helped me enough that I wanted to share it with other English learners, for free. I hope it helps you as much as it helps me.

Victor

## Try it in a minute

1. Click the Phonetik icon in Chrome’s toolbar or Extensions menu. Close the popup and select the sentence below.

   > The design of the new music room was simple.

2. Open the arrow beside **Add Full IPA**. Uncheck **Full IPA**, choose **S and Z**, check **Exceptions only**, and click **Apply**.
3. Read the sentence aloud. The blue z in *dezign* and *muzic* tells you to say /z/. The s in *simple* stays plain.
4. Click a highlighted word to hear it. Hover for the full IPA or choose **Hear passage** to listen to the whole paragraph, even if you converted just one word. Select the words again and click **Remove** to practice without the hints.

You can also select any passage and click **Hear** to listen without changing the text.

## Install in Chrome

### Chrome Web Store (recommended)

Open [Phonetik in the Chrome Web Store](https://chromewebstore.google.com/detail/phonetik/igbkofkkdkniklkjbjphlmockdaglenm) and click **Add to Chrome**. This version uses Phonon 31M. Pin Phonetik from Chrome’s Extensions menu for quick access.

Both versions include the dictionary and four voices. They work offline after installation. No Phonetik account, subscription or API key is required.

### Install the 40M model from GitHub

If you prefer the larger Phonon 40M speech model, install the GitHub build manually. The model is licensed for **noncommercial use only** under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).

1. [Download phonetik-chrome.zip](https://github.com/vmendi/phonetik/releases/download/v1.1.6/phonetik-chrome.zip) from [GitHub Releases](https://github.com/vmendi/phonetik/releases/tag/v1.1.6) and unzip it into a folder you’ll keep.
2. Open `chrome://extensions` in desktop Chrome 120 or later and turn on **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder containing `manifest.json`.

## When the menu appears

Click Phonetik once on each page to enable the selection menu. The shortcut and right-click action also work directly. Under **Show menu when I select text**, choose **Always on this website** or **Always on all websites** to skip the click. Chrome asks for the corresponding access. Switch back to **After I click the Phonetik icon in the toolbar** to revoke access for this site or turn off all-site access. Reload open pages to clear existing menus.

## Choose what to practice

**Sound Focus** highlights the sounds you choose in blue. Both Sound Focus and Full IPA keep the page’s font and weight. Chrome uses a fallback font for any missing IPA characters. Bold letters in this table indicate where the highlights appear.

| Choose | What to listen for | Try saying |
| --- | --- | --- |
| S and Z | When an **s** sounds like /z/ | de**z**ign, mu**z**ic |
| S and Z with Exceptions only | Where s sounds like /z/ or z sounds like /s/ | de**z**ign, quart**s** |
| V and F | The difference between *of* and *off* | o**v**, o**f** |
| Voiced and unvoiced TH | The buzz in *this* and the air in *think* | **ð**is, **θ**ink |
| -ed endings | Which past-tense verbs add a syllable | walk**t**, play**d**, want**ɪd** |
| Schwas | Unstressed /ə/, stressed /ʌ/ and R-colored /ɚ/ | **ə**b**ʌ**ve, b**ʌ**tt**ɚ** |
| Vowels | How the same letter can represent different sounds | s**ɪ**t, s**aɪ**d |
| Full IPA | Complete pronunciation, including stress | design → dɪˈzaɪn |

**Blue highlights the selected sound. A solid underline means the sound can change.** Try “She doesn’t use the old design” with **S and Z** and **Exceptions only**. The z in *dezign* has a plain blue highlight. The s in *use* keeps its spelling and gets a solid underline on the same blue. Hover to compare the verb /juːz/ and the noun /juːs/. [See the S and Z examples](extension/READINGS.md).

Try **Vowels** on “I read every day” and “I read it yesterday.” Hover over **ea** to compare both readings. Try **TH** on *with* or **Vowels** on *either* for sounds that can vary in the same phrase. The extension offers guidance for 895 spellings and lists every available pronunciation on hover even when there’s no explanation.

For **U sounds**, choose **Cut / Cute** for /ʌ/ and /juː/ or **Pull / Pool** for /ʊ/ and /uː/. Check **U sounds** to practice both pairs together. Try “You put food in a cup.” Each of those four sounds appears once.

**A dotted underline** on a word like *to* means you can hover for other readings. Phonetik uses the [weak form of 14 common words](extension/READINGS.md#weak-forms) for ordinary speech. Try “I can go to the pool.” **U sounds** marks only *pool*. **Schwas** marks the /ə/ in *can*, *to* and *the* in blue.

Phonetik uses [practice readings](extension/READINGS.md#practice-readings) for 193 words. Try **U sounds** on “Good news today.” The /ʊ/ in *good* and /uː/ in *news* are blue. *Today* stays plain. Hover over *new* to see the practice reading /nuː/ and the alternative /njuː/.

![S and Z contrast example with the hover card](docs/sound-cues.png)

Combine filters for a practice session. **Vowels** includes **Schwas** and **U sounds**. **S and Z** and **V and F** each have an **Exceptions only** checkbox for direct spelling swaps. That keeps words like *city* and *phone* plain. Phonetik remembers your choices. When you practice one selection at a time, the Add button names your saved mode. For example, choose **Schwas** once and use **Add Schwa** on each new selection. With several filters selected, the button reads **Add Sound Focus**.

## Practice with a whole article

Open the Phonetik toolbar and click **Add IPA to page**. Use the arrow to change your focus across the whole page. Click **Add IPA to page** again to include newly loaded text.

To check one word while practicing a sound across a page, select it and choose **Add Full IPA**. For example, with **Schwas** on the page, you can expand *əbʌve* to *əˈbʌv* or check *design* even though it has no schwa. Your saved filters stay the same. A selection already in Full IPA offers **Remove** and **Hear**.

Choose **Easton**, **Micah**, **Zoey** or **Juniper**. Slow playback down to hear a tricky ending, imitate it, then return to normal speed.

**Remove IPA from page** restores the entire page. Refreshing also clears the highlights.

For quick practice, select text and press **Option + Shift + P** on Mac or **Alt + Shift + P** elsewhere. The shortcut restores selected IPA when present. With no selection, it clears all annotations. You can change it at `chrome://extensions/shortcuts`.

| Main menu | Sound Focus options |
| :---: | :---: |
| <img src="docs/toolbar.png" width="280" alt="Phonetik toolbar with whole-page controls, four US English voices and a playback speed slider"> | <img src="docs/sound-focus.png" width="280" alt="Sound Focus menu showing all filters with Exceptions only checked for both S and Z and V and F"> |

## Privacy and limitations

Phonetik needs site access to show the selection menu and change text on ordinary HTTP and HTTPS pages. Pronunciation lookup and speech run on your device. Phonetik saves your preferences locally. It doesn’t save passages, send them to a server or collect analytics. The page itself can see changes to its text. Read the [privacy policy](PRIVACY.md).

- Phonetik uses the first dictionary pronunciation unless a reviewed weak form or practice reading applies. It cannot tell which word you want to emphasize. The voice reads the original English and may choose a different pronunciation. Hover to check alternatives.
- Sound Focus estimates how letters match sounds. It can miss words, especially across formatting boundaries. Highlighting can change line breaks.
- Phonetik also reads articles in visible frames that share the page’s origin. Chrome’s internal pages, the Chrome Web Store, PDF viewers, editors and frames isolated from the page remain outside the supported scope.

## Help explain a word

[Contribute a pronunciation example](CONTRIBUTING.md) with no installation required. Browse the [2,371 eligible words](research/ambiguity/words.csv) or run `python3 research/ambiguity/check.py` for the pending list. The [study guide](research/ambiguity/README.md) explains the evidence and how to verify the selection with `python3 research/ambiguity/check.py --frequency` after building the extension and installing wordfreq 3.1.1.

Run `python3 research/ambiguity/check.py --yod --limit 0` to find pairs like /nuː/ and /njuː/ and see which already have a practice reading.

## For developers

Use Node.js 22.18 or later in the 22.x line and npm. To reproduce the Chrome Web Store build with the Apache-licensed Phonon 31M model, run these commands in a POSIX shell.

```sh
cd extension
npm ci
export PHONETIK_MODEL=31m
npm run build
npx playwright install chromium --no-shell
npm test
```

Load `extension/dist` in Chrome. The first build downloads pinned model files and verifies their hashes. Later builds reuse `node_modules/.cache/phonon`. Reload the extension and refresh open tabs after rebuilding.

Without the environment variable, the build defaults to Phonon 40M for noncommercial use. Request [Gradium access](https://huggingface.co/gradium/phonon-40m-en) and provide a local read-only `HF_TOKEN` or set `PHONETIK_MODEL_DIR` to the approved model folder containing `model.q8.gguf`, `config.json` and `tokenizer.json`. Never commit tokens or weights.

Browser tests use a temporary profile. Native menus and physical shortcut keys need a manual check. To test a local article, run `ARTICLE_HTML=/path/to/article.html node --test tests/browser.test.mjs` after building. Regenerate icons with `node scripts/icons.mjs`.

[Specification](extension/SPEC.md) · [Architecture](ARCHITECTURE.md) · [Roadmap](ROADMAP.md) · [Ideas](IDEAS.md)

## License and credits

Phonetik’s original code is free to use and modify under the [MIT License](LICENSE). Third-party components retain their own licenses. Thanks to the [CMU Pronouncing Dictionary](https://www.speech.cs.cmu.edu/cgi-bin/cmudict), [Gradium Phonon 31M](https://huggingface.co/gradium/phonon-31m-en), [Gradium Phonon 40M](https://huggingface.co/gradium/phonon-40m-en), [Gradium voices](https://huggingface.co/gradium/phonon-voices), phonon-tts and [SoundTouchJS](https://github.com/cutterbl/SoundTouchJS). See the [third-party notices](extension/public/THIRD-PARTY.txt).

To refresh the hover screenshot from the offline fixture, run `FOCUS_PREVIEW=../docs/sound-cues.png node --test --test-name-pattern="ambiguous S/Z" tests/browser.test.mjs` from extension after building.
