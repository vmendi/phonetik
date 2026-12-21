"""Check the frozen sample and list pending work. No network or extension build."""
import argparse
import csv
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STUDY = "2026-12-21"
EXPANDED = "2026-12-21-20k"
SUPPORTED = {"US-tagged", "General English", "Second source"}
PRIORITY = {"Grammar", "Meaning", "Tense", "Construction", "Strong and weak"}


def read(name):
    with (ROOT / name).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def check(condition, message):
    if not condition:
        raise SystemExit(message)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--queue", choices=["all", "new", "priority", "supported", "draft", "partial", "hold"])
    parser.add_argument("--limit", type=int, default=10)
    parser.add_argument("--frequency", action="store_true", help="Also rebuild the top-20000 intersection with wordfreq 3.1.1")
    args = parser.parse_args()
    audit = read(f"{STUDY}/all-variants.csv")
    rows = read(f"{STUDY}/frequent.csv")
    by_word = {r["Word"]: r for r in audit}
    check(len(audit) == len(by_word) == 8437, "Unexpected ambiguity population")
    check(Counter(r["Support"] for r in audit) == {"US-tagged":439, "General English":58, "Hold":7940}, "Audit totals changed")
    ranks = {r["Spelling"]: int(r["English frequency rank"]) for r in rows}
    check(len(rows) == len(ranks) == len(set(ranks.values())) == 941, "Unexpected overlap or duplicates")
    check(min(ranks.values()) >= 1 and max(ranks.values()) <= 5000, "Rank outside study")
    expanded = read(f"{EXPANDED}/frequent.csv")
    ranks20 = {r["Spelling"]: int(r["English frequency rank"]) for r in expanded}
    check(len(expanded) == len(ranks20) == len(set(ranks20.values())) == 2796, "Unexpected expanded overlap")
    check(list(ranks20.values()) == sorted(ranks20.values()) and max(ranks20.values()) <= 20000, "Invalid rank order")
    check({w: i for w, i in ranks20.items() if i <= 5000} == ranks, "Original ranks changed")
    if args.frequency:
        from importlib.metadata import version
        from wordfreq import top_n_list
        check(version("wordfreq") == "3.1.1", "Use wordfreq 3.1.1")
        expected = {w:i for i,w in enumerate(top_n_list("en", 20000), 1) if w in by_word}
        check(expected == ranks20, "Frequency intersection differs from the snapshot")
    for row in rows:
        w = row["Spelling"]
        a = by_word[w]
        check(a["Primary category"] == row["First-pass class"], f"Baseline differs for {w}")
        check(a["Phonetik IPA"].split(" | ") == row["Existing IPA"].split(" · "), f"IPA differs for {w}")
    tiers = Counter(r["Evidence tier"] for r in rows)
    check(tiers == {"Excluded":99,"US-tagged":190,"General English":75,"Second source":4,
                    "AI draft":457,"Partial support":13,"Hold":103}, "Evidence totals changed")
    excluded = Counter(r["Draft explanation or review note"] for r in rows if r["Evidence tier"] == "Excluded")
    check(sorted(excluded.values()) == [21,78], "Exclusion totals changed")
    sample = {r["Spelling"]:r for r in rows if r["Evidence tier"] != "Excluded"}
    prior = {w for w,r in sample.items() if r["First-pass class"] != "Unclassified"}
    supported = {w for w,r in sample.items() if r["Evidence tier"] in SUPPORTED}
    priority = {w for w in supported if sample[w]["Proposed class"] in PRIORITY}
    cards = {w for w,a in by_word.items() if a["Existing card"] == "yes"}
    check((len(sample),len(prior),len(supported),len(priority)) == (842,197,269,66), "Cohort totals changed")
    check(len(supported-prior) == 73 and prior-supported == {"segment"}, "Baseline comparison differs")
    check(len(cards) == 16 and len(cards & supported) == 6, "Original card overlap changed")
    original = {r["Spelling"]: r for r in rows}
    additions = {}
    exclusions = Counter()
    for r in expanded:
        w = r["Spelling"]
        a = by_word[w]
        check(r["Existing IPA"] == a["Phonetik IPA"].replace(" | ", " · ")
              and r["First-pass class"] == a["Primary category"]
              and r["Existing card"] == a["Existing card"], f"Expanded audit mismatch for {w}")
        if w in original:
            old = original[w]
            reason = old["Draft explanation or review note"] if old["Evidence tier"] == "Excluded" else ""
            check(r["Evidence tier"] == old["Evidence tier"] and r["Exclusion"] == reason, f"Changed tier for {w}")
        elif r["Exclusion"]:
            check(r["Evidence tier"] == "Excluded", f"Unexpected inclusion for {w}")
            exclusions[r["Exclusion"]] += 1
        else:
            check(r["Evidence tier"] == "Unreviewed", f"Unexpected tier for {w}")
            additions[w] = r
    check(exclusions == {"Name or capitalized reading": 282, "Abbreviation or mixed token": 44},
          "New screening totals changed")
    check(len(additions) == 1529 and len(cards & additions.keys()) == 5, "Expanded cohort changed")
    decisions = {}
    for r in read("reviews.csv"):
        w = r["spelling"]
        cohort = {STUDY: sample, EXPANDED: additions}.get(r["study"], {})
        check(w in cohort and r["decision"] in {"approved","deferred","rejected","published","reopen"}, f"Invalid review for {w}")
        check(all(r.get(k) for k in ("date","source","reason")), f"Incomplete review for {w}")
        check(r["decision"] != "published" or r.get("card_commit"), f"Missing publication commit for {w}")
        decisions[w] = r["decision"]
    active = set(json.loads((ROOT.parent.parent/"extension/src/readings.json").read_text(encoding="utf-8")))
    print("Top 20000: 2796 ambiguous spellings -> 2371 eligible (842 original + 1529 new).")
    print("Original snapshot: 8437 ambiguous spellings -> 941 in top 5000 -> 842 eligible")
    print("Original supported: 269 (66 priority + 203 other). Remaining: 13 partial + 457 drafts + 103 hold.")
    print("Original first pass: 197. Added: 73. Held back: segment.")
    print("Current source cards overlapping supported:", len(active & supported))
    print("Latest recorded review decisions:", dict(Counter(decisions.values())))
    if args.queue:
        queues = {"priority": priority, "supported": supported, "new": set(additions),
                  "all": sample.keys() | additions.keys()}
        for key, tier in [("draft","AI draft"),("partial","Partial support"),("hold","Hold")]:
            queues[key] = {w for w,r in sample.items() if r["Evidence tier"] == tier}
        pending = sorted((w for w in queues[args.queue] if decisions.get(w, "reopen") == "reopen"),key=ranks20.get)
        print(f"{args.queue}: {len(pending)} pending, including {len(active.intersection(pending))} with a current card")
        for w in pending[:args.limit]:
            label = ("First pass: " + additions[w]["First-pass class"]
                     if w in additions else sample[w]["Proposed class"])
            print(ranks20[w], w, label, "(check existing card)" if w in active else "")


if __name__ == "__main__":
    main()
