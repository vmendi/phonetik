"""Validate the pronunciation study and list pending words in frequency order."""
import argparse
import csv
import json
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent
EXTENSION = ROOT.parents[1] / "extension"
TIERS = {"US-tagged", "General English", "Second source", "AI draft",
         "Partial support", "Hold", "Unreviewed"}


def read(name):
    with (ROOT / name).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def check(condition, message):
    if not condition:
        raise SystemExit(message)


def verify_frequency(rows, excluded):
    from importlib.metadata import version
    from wordfreq import top_n_list

    check(version("wordfreq") == "3.1.1", "Use wordfreq 3.1.1")
    path = EXTENSION / "dist/lexicon.json"
    check(path.exists(), "Build the extension first to generate dist/lexicon.json")
    dictionary = json.loads(path.read_text(encoding="utf-8"))
    variants = {w for w, ipa in dictionary.items() if len(set(ipa)) > 1}
    ranks = {w: i for i, w in enumerate(top_n_list("en", 20000), 1) if w in variants}
    check(len(variants) == 8437 and len(ranks) == 2796, "Dictionary or frequency overlap changed")
    check(set(ranks) == set(rows) | excluded, "Frequency overlap differs from study")
    for w, row in rows.items():
        check(ranks[w] == int(row["English frequency rank"]), f"Rank changed for {w}")
        check(dictionary[w] == row["Existing IPA"].split(" · "), f"IPA changed for {w}")
    print("Verified 2,796 spellings and all eligible ranks and IPA.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--frequency", action="store_true", help="Recompute with wordfreq and the built dictionary")
    parser.add_argument("--limit", type=int, default=10)
    parser.add_argument("--tier", choices=sorted(TIERS), help="Filter the pending list by evidence")
    args = parser.parse_args()
    data = read("words.csv")
    rows = {r["Spelling"]: r for r in data}
    ranks = [int(r["English frequency rank"]) for r in data]
    check(len(data) == len(rows) == 2371, "Unexpected word count or duplicate spelling")
    check(ranks == sorted(set(ranks)) and 1 <= ranks[0] <= ranks[-1] <= 20000, "Invalid frequency ranks")
    for w, row in rows.items():
        check(row["Evidence tier"] in TIERS, f"Unknown evidence tier for {w}")
        check(len(set(row["Existing IPA"].split(" · "))) >= 2, f"Missing variant for {w}")
    lines = (ROOT / "exclusions.txt").read_text(encoding="utf-8").splitlines()
    excluded = {w for line in lines if not line.startswith("#") for w in line.split()}
    check(len(excluded) == 425 and excluded.isdisjoint(rows), "Check exclusion list")
    if args.frequency:
        verify_frequency(rows, excluded)

    decisions = {}
    for r in read("reviews.csv"):
        w = r["spelling"]
        check(w in rows and r["decision"] in {"approved", "deferred", "rejected", "published", "reopen"},
              f"Invalid review for {w}")
        check(all(r.get(k) for k in ("date", "source", "reason")), f"Incomplete review for {w}")
        date.fromisoformat(r["date"])
        check(r["decision"] != "published" or r.get("card_commit"), f"Missing publication commit for {w}")
        decisions[w] = r["decision"]
    active = set(json.loads((EXTENSION / "src/readings.json").read_text(encoding="utf-8")))
    explanations = json.loads((EXTENSION / "src/explanations.json").read_text(encoding="utf-8"))
    check(active.isdisjoint(explanations), "Explanation would override an existing card")
    for w in explanations.keys() & rows.keys():
        check(decisions.get(w) in {"approved", "published"}, f"Review required for {w}")
    active.update(explanations)
    print(f"{len(active)} cards in source, {len(active.intersection(rows))} in the study.")
    pending = [w for w in rows if decisions.get(w, "reopen") == "reopen"]
    print(f"{len(rows)} eligible, {len(pending)} pending. Decisions:", dict(Counter(decisions.values())))
    print("Pending by evidence:", dict(Counter(rows[w]["Evidence tier"] for w in pending)))
    if args.tier:
        pending = [w for w in pending if rows[w]["Evidence tier"] == args.tier]
    for w in pending[:args.limit]:
        r = rows[w]
        print(r["English frequency rank"], w, r["Evidence tier"], r["Proposed class"] or r["First-pass class"],
              "(check existing card)" if w in active else "")


if __name__ == "__main__":
    main()
