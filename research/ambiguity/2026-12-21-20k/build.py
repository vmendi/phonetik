"""Regenerate the expanded frequency study from the original audit."""
import csv
from importlib.metadata import version
from pathlib import Path

from wordfreq import top_n_list

HERE = Path(__file__).resolve().parent
BASE = HERE.parent / "2026-12-21"

# Editorial screening beyond the audit's capitalized/name-only flag.
NAMES = set("""america's madison morris welsh vincent juan les holmes arabic arctic
bernard palmer superman barack han sharon eva ana baptist bangkok jenkins
carroll latino africans charleston napoleon silva tesla emirates ernest michel
jacques teresa confederate pentagon jupiter zhang roberto tara methodist koch
hogan buenos elaine israel's presbyterian benz chamberlain doris george's lima
tang antarctic kang raj sawyer bolivia chevy janeiro lafayette woodward tao
africa's iran's concord wally anchorage julio levin philips amir sunday's
epstein kremlin langley moines latina friday's korea's macedonia saturday's
byzantine mina laos frankenstein microsoft's morales medina garry washington's
ollie levy herb""".split())
MIXED = set("""du aka ga ba mt ios vi ab ne ip mph sr seo mc ag sci sep wifi ins
ng cod hon abs mon url ot asap mit das imo pos wo dos bbq ul ala ru ib fs sql
sta ws wm mer""".split())


def load(name, key):
    with (BASE / name).open(encoding="utf-8", newline="") as f:
        return {r[key]: r for r in csv.DictReader(f)}


def build():
    if version("wordfreq") != "3.1.1":
        raise ValueError("Use wordfreq 3.1.1")
    audit = load("all-variants.csv", "Word")
    prior = load("frequent.csv", "Spelling")
    ranks = {w: i for i, w in enumerate(top_n_list("en", 20000), 1) if w in audit}
    if {w: i for w, i in ranks.items() if i <= 5000} != {w: int(r["English frequency rank"]) for w, r in prior.items()}:
        raise ValueError("Original ranks differ")
    unknown = (NAMES | MIXED) - (ranks.keys() - prior.keys())
    if unknown or NAMES & MIXED:
        raise ValueError(f"Check screening lists {unknown}")
    with (HERE / "frequent.csv").open("w", encoding="utf-8", newline="") as f:
        out = csv.writer(f, lineterminator="\n")
        out.writerow(["English frequency rank", "Spelling", "Existing IPA", "Evidence tier",
                      "Exclusion", "First-pass class", "Existing card"])
        for w, rank in ranks.items():
            a = audit[w]
            reason = ""
            if w in prior:
                tier = prior[w]["Evidence tier"]
                if tier == "Excluded":
                    reason = prior[w]["Draft explanation or review note"]
            else:
                if w in MIXED:
                    reason = "Abbreviation or mixed token"
                elif w in NAMES or a["Match stage"] == "capitalized or name only":
                    reason = "Name or capitalized reading"
                tier = "Excluded" if reason else "Unreviewed"
            out.writerow([rank, w, a["Phonetik IPA"].replace(" | ", " · "), tier,
                          reason, a["Primary category"], a["Existing card"]])


if __name__ == "__main__":
    build()
