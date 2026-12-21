# Phonetik ideas and observations

Save ideas here when we decide to come back to them. Include what prompted the idea, an example, and the smallest useful test. Move an item to the [roadmap](ROADMAP.md) when we decide to build it. The [extension specification](extension/SPEC.md) describes current behavior.

## Phonon features we deferred

We prioritized fast offline streaming. Phonon 40M already loads on conversion, streams the selected voice, and stops on request or restore. Chrome can release the audio document after silence. We retired system speech intentionally.

| Idea | What to try | How to evaluate it |
| --- | --- | --- |
| Instant replay | Cache recently heard words in memory for the active passage. Clear on restore and never write audio or page text to disk. | Compare repeated clicks with fresh synthesis. Target under 50 ms for replay and check that changing voices never replays the old voice. |
| Resource use | Measure memory after listening, restoring, and leaving Chrome idle. Consider explicit cleanup if the browser retains too much. | Compare memory savings against the delay on the next click. |

## Pronunciation discoveries

### When S and Z depends on the reading

Compare *I use it* and *a good use*. The first reading /juːs/ hides the verb /juːz/ in Exceptions only. Try [a dotted amber cue](docs/variant-proposal.png) on the original s if readings disagree about that sound. Keep mint when readings agree, as in *doesn't*. Test whether learners can choose both readings after hovering. Labels and example phrases would need curated data beyond CMUdict.

### “Were” has two separate issues

**Observed December 17, 2026.** The bundled dictionary lists only /wɝ/ for *were*. That is a valid strong form. The symbol /ɝ/ is the vowel in *bird*. The short e in *where* is /ɛ/ in Phonetik’s /wɛr/.

| Example | What to listen for |
| --- | --- |
| “We were ready.” | Unstressed *were* can reduce to /wɚ/, with an r-colored schwa. |
| “Yes, we WERE.” | Emphasized *were* can take the strong form /wɝ/. |
| “Where were you?” | Listen for the contrast between *where* and unstressed *were*. |

**Dictionary coverage.** [Cambridge lists both US forms](https://dictionary.cambridge.org/us/pronunciation/english/were). Try a small, sourced list of strong and weak forms alongside CMUdict. Start by labeling both in the hover card with example sentences. Leave the inline transcription unchanged until we decide how to handle emphasis. Check *was, can, to, for, of,* and *and* next, including variants already present.

**Audio accuracy.** In one Easton listening test, isolated *were* sounded almost identical to *where*. The distinction seemed clearer in “We were ready.” Phonon reads the original spelling independently, so adding /wɚ/ to the dictionary alone will not fix playback. Repeat the comparison with other voices and ask the coach which examples are safe to imitate.

**40M follow-up.** In one Easton sample, isolated *were* sounded closer to *we’re* and distinct from *where*. Compare all three with a coach before treating the isolated reading as reliable.

### Hear the pronunciation shown

Try a play button beside each variant, such as /rɛd/ and /riːd/ for *read*. First verify that an offline engine can reliably produce each requested sound. Avoid promising that a button plays a particular variant until that works.

Choosing *read* from sentence context is a separate, deferred question. Choosing a strong or weak form can also depend on the speaker’s intended emphasis.

## Other experiments worth keeping

- **Voice Lab.** If the choice of voice remains unclear, compare Phonon voices, the previous 31M model and Kokoro offline using the same material. Check licensing before distribution. Include *design, business, comfortable, women, thought*, minimal pairs like *ship/sheep*, and full passages. Score clarity, ease of imitation and delay to the first audible sound separately.
- **Context for -ed.** Compare *she learned* with *a learned scholar*. The first dictionary reading applies to both today. Test whether a user-selected variant should also change the highlighted ending.
- **V and F in context.** Compare *I have to go* (often /hæf tə/) with *I have two dogs* (/hæv/). Check whether a phrase rule can recognize obligation and preserve the standalone reading.
- **Sound Focus refinements.** Compare focused vowels in *business* and *design* with a coach’s preferred handling of silent letters. Test *water* and *better* before adding American flap T. Explore stress separately.
- **Reading modes.** Try aligned spelling and IPA, then a mode that annotates only surprising pronunciations. Compare how often the reader needs to stop to recover the spelling.
- **Personal practice.** Explore an explicitly saved word list, spaced repetition and hiding annotations for mastered words. Decide privacy and deletion behavior before introducing storage.
- **Connected speech and context.** Compare careful and conversational readings of one sentence. Explore local rules first. Any cloud processing would require revisiting the offline commitment.
- **Does practice transfer?** Record the same passage and a minute of spontaneous speech before and after four weeks. Ask the coach to compare recordings without knowing their order.
