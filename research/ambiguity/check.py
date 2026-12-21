"""Check the frozen sample and list pending work. No network or extension build."""
import argparse
import csv
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STUDY = "2026-12-21"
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
    parser.add_argument("--queue", choices=["priority", "supported", "draft", "partial", "hold"])
    parser.add_argument("--limit", type=int, default=10)
    parser.add_argument("--frequency", action="store_true", help="Also rebuild the top-5000 intersection with wordfreq 3.1.1")
    args = parser.parse_args()
    audit = read(f"{STUDY}/all-variants.csv")
    rows = read(f"{STUDY}/frequent.csv")
    by_word = {r["Word"]: r for r in audit}
    check(len(audit) == len(by_word) == 8437, "Unexpected ambiguity population")
    check(Counter(r["Support"] for r in audit) == {"US-tagged":439, "General English":58, "Hold":7940}, "Audit totals changed")
    ranks = {r["Spelling"]: int(r["English frequency rank"]) for r in rows}
    check(len(rows) == len(ranks) == len(set(ranks.values())) == 941, "Unexpected overlap or duplicates")
    check(min(ranks.values()) >= 1 and max(ranks.values()) <= 5000, "Rank outside study")
    if args.frequency:
        from importlib.metadata import version
        from wordfreq import top_n_list
        check(version("wordfreq") == "3.1.1", "Use wordfreq 3.1.1")
        expected = {w:i for i,w in enumerate(top_n_list("en", 5000), 1) if w in by_word}
        check(expected == ranks, "Frequency intersection differs from the snapshot")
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
    decisions = {}
    for r in read("reviews.csv"):
        check(r["study"] == STUDY, f"Unknown study in review for {r.get('spelling')}")
        w = r["spelling"]
        check(w in sample and r["decision"] in {"approved","deferred","rejected","published","reopen"}, f"Invalid review for {w}")
        check(all(r.get(k) for k in ("date","source","reason")), f"Incomplete review for {w}")
        check(r["decision"] != "published" or r.get("card_commit"), f"Missing publication commit for {w}")
        decisions[w] = r["decision"]
    active = set(json.loads((ROOT.parent.parent/"extension/src/readings.json").read_text(encoding="utf-8")))
    print("Snapshot: 8437 ambiguous spellings -> 941 in top 5000 -> 842 eligible")
    print("Supported: 269 (66 priority + 203 other). Remaining: 13 partial + 457 drafts + 103 hold.")
    print("First pass: 197. Added: 73. Held back: segment.")
    print("Current source cards overlapping supported:", len(active & supported))
    print("Latest recorded review decisions:", dict(Counter(decisions.values())))
    if args.queue:
        queues = {"priority":priority, "supported":supported}
        for key, tier in [("draft","AI draft"),("partial","Partial support"),("hold","Hold")]:
            queues[key] = {w for w,r in sample.items() if r["Evidence tier"] == tier}
        pending = sorted((w for w in queues[args.queue] if decisions.get(w, "reopen") == "reopen"),key=ranks.get)
        print(f"{args.queue}: {len(pending)} pending, including {len(active.intersection(pending))} with a current card")
        for w in pending[:args.limit]:
            print(ranks[w], w, sample[w]["Proposed class"], "(check existing card)" if w in active else "")


if __name__ == "__main__":
    main()
