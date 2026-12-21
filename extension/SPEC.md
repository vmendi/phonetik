# Phonetik V1

## Reading flow

Click the Phonetik toolbar icon, close the popup and select a passage on an ordinary Chrome webpage. Click the labeled **Add** action in the selection menu, choose **Convert to IPA** from the context menu or use the extension shortcut. Replace the selected English with continuous American English IPA in place. Keep punctuation, whitespace, links and formatting. Omit enclosing slashes in the passage.

For example, “The design” could appear as “ðə dɪˈzaɪn” when using the weak form of “the”. The dictionary supplies pronunciations without sentence interpretation.

- Hover over a converted word to see the original spelling and IPA in slashes.
- Highlight only the word associated with the open popup, including while using its audio controls. Clear the highlight when the popup closes.
- Show the first distinct dictionary pronunciation. Use a subtle dotted underline when alternatives exist and list all distinct forms on hover. Dictionary order cannot establish the intended meaning of “read”.
- Keep unknown words unchanged with a subtle distinct marker. Never invent a pronunciation.
- Preserve size, color and spacing where practical. Prefer a locally available IPA-capable font. Verify legibility and allow normal reflow.
- Select text and choose **Remove**, or restore through **Restore original text** in the context menu or the same keyboard shortcut. Escape and ordinary clicks leave the conversion intact.
- Allow multiple conversions. Add converts fully selected plain words. It can also expand focused words while a page conversion is active. Remove restores each converted word touched by the selection, leaving all other words intact. The shortcut and context menu restore selected IPA if present, otherwise convert the selection. With no selection they restore all annotations.
- Scope V1 to readable webpage text. Leave editable fields and unsupported selections untouched.

## Site access

Start with no persistent website access. Under **Show menu when I select text**, default to **After I click the Phonetik icon in the toolbar**. The shortcut and context menu can also activate the current document. Offer **Always on this website** and **Always on all websites** with optional Chrome permissions. Verify a fresh page before and after each choice, including denial and revocation. Reload already open pages after changing permissions.

## Toolbar page actions

Add IPA to page replaces previous annotations using the shared Sound Focus choice across eligible top-level body text, regardless of selection. Remove IPA from page restores all annotations. Preserve the reading position and page interactions. Skip hidden text, editable areas and buttons. Verify switching filters, restoring links and including dynamically appended text only on the next Add. Never automatically reapply after navigation.

## Sound Focus

The arrow beside Add opens checkboxes and Apply. Default to **Full IPA**, which includes and disables the other choices. Combine any of **Vowels**, **S and Z**, **V and F**, **Voiced and unvoiced TH**, **-ed endings** and **Schwas** by union. Verify V and F marks /v/ in *of* and /f/ in *phone* in both menus. TH marks /ð/ in *this* and /θ/ in *think*, leaving *Thomas* unchanged. Vowels includes and disables Schwas (ə, ʌ and ɚ). Disable Apply for an empty choice. Remember the explicitly applied choice locally across pages. A one-off Full IPA selection on a converted page must never change this choice.

Show **Exceptions only** under S and Z when selected. Default it off, remember it on Apply and clear it when S and Z is deselected. Restrict only that filter to s/ss pronounced /z/ and z pronounced /s/, including the /s/ in zz pronounced /ts/. Verify *design*, *blitz*, *quartz* and *pizza* while skipping *city*, *system* and *zoo*.

Verify that S and Z and its Exceptions only mode mark /z/ in *doesn't*, *isn’t*, *wasn't* and *hasn’t*. Preserve the apostrophe. With Schwas enabled, show the unstressed /ə/ before n when present in the pronunciation.

V and F has an independent **Exceptions only** option with the same visibility, default and persistence rules. Match f pronounced /v/ in *of* and v pronounced /f/ in *Gustav*. Skip *five*, *off*, *phone* and *laugh*.

For **-ed endings**, mark /t/ in *walked*, /d/ in *played* and the extra syllable in *wanted* /ɪd/ or *needed* /əd/. Require a plausible dictionary base. Leave *red* and *seed* alone. Mark each ending once when combined with Vowels.

Use the first pronunciation for ordinary light blue marks. For the [curated S and Z contrasts](READINGS.md), preserve the disputed letter and underline it in white on a square dark orange background in both S and Z modes, even if only an alternate pronunciation qualifies as an exception. Keep the other letters independent. Verify an underline on the first s of *uses* and a dark /z/ on a rounded light blue background on the last. Unrelated variants such as *doesn’t* stay dark on light blue. Hover over a curated word to see grammatical roles, IPA and examples, including in Full IPA. Keep dictionary order for inline Full IPA. Do not guess the intended meaning.

Highlight only matching sounds in dark IPA on rounded light blue backgrounds within ordinary spelling. Leave unknown, unmatched and unaligned words alone. Verify that S and Z changes *design* to *dezign*, leaves *island* untouched and marks the /s/ in *city*. Each focused word remains a single unit for playback and removal.

### Agreed next step · not yet implemented

Apply ambiguity detection across the dictionary when a selected sound varies, regardless of frequency or whether a card exists. Show every listed reading on hover. Include verified explanations and examples when available. Otherwise show the readings alone. Preserve the existing visual distinction without relying on color. The [review queue](../research/ambiguity/README.md) prioritizes editorial review only.

## Selection menu

Show Add and Hear near a nonempty selection on ordinary HTTP and HTTPS pages after dragging ends. Offer Remove for converted words. Unknown words with a dashed marker do not count as IPA.

- Without a page conversion, Add uses the saved choice on fully selected plain words. Keep the dropdown for changing it. Label the button **Add Full IPA**, **Add Schwa**, the name of a single filter (including exceptions), or **Add Sound Focus** for multiple filters. Do not change earlier individual annotations.
- While page IPA is active, offer **Add Full IPA** directly for plain words and any touched Sound Focus words. Keep already transcribed words intact. Omit Add when no word can be expanded. Keep the page filter controls in the toolbar.
- Remove still returns selected annotations to the original spelling. Removing all annotations or reloading the page restores the saved selection mode.

Hear reads the original English of the selection, including converted words, and changes to Stop. Preserve the selection during playback. Dismiss on selection change or Escape and stop menu audio. Skip editable fields.

## Listening

For English learners, offer **Hear word** and, for longer selections, **Hear passage** on the hover card of known words. Click a known converted word to hear it immediately. Links and interactive controls retain their normal behavior. Modified clicks and drag selections do not request playback. Stream original English with the selected offline Phonon 40M voice. Begin playback as soon as speech frames are available. Use no system voice fallback. Explain that the voice may differ from the IPA. Offer Stop and stop on restore.

## Toolbar settings

Offer four US voices (Easton by default, Micah, Zoey, Juniper), a consistent spoken preview with Stop, and a pitch-preserving 0.5×–1.5× speed slider with a 1× reset. Remember preferences locally. Use them for each new word, passage or preview. Changing a setting stops the preview.

## Acceptance checks

- Preview all voices offline. Reopen the panel and check that voice and speed persist. Verify both settings after the audio document restarts.

- Try “design” and the whole selection offline. Check Stop, restoration during playback, offline restart after idle, and playback starting before the full passage is generated.

- Load the unpacked build in Chrome. Try one paragraph and a selection spanning paragraphs on an ordinary article.
- Apply Schwas to a page containing *above* and *design*. Expand a highlighted sound in *above* and an untouched *design*. Check mixed selections, already transcribed words and original link restoration. Remove page IPA and verify **Add Schwa** for successive individual selections.
- Verify selection menu, context menu and shortcut activation and restoration. Test Escape, normal clicks, disjoint additions, repeated words, and partial restoration across mixed selections.
- Check “design” → “dɪˈzaɪn”, both forms of “read”, an unknown token, original spelling on hover, punctuation, partial selections, emphasis and a working link.
- Verify restoration preserves original text, element identity, formatting and link behavior.
- With the article already loaded and networking disabled, repeat the workflow including first conversion.
- Target under 100 ms from activation to DOM update for a typical paragraph after dictionary initialization. Record sample size, device and measurements separately from cold startup.
