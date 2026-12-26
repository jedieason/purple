"""Validate public/cities.json or apply reviewed GeoNames corrections after an import.

python3 scripts/city-zones.py
python3 scripts/city-zones.py --source /path/to/cities15000.zip --write
Run the second command after refreshing GeoNames. Review upstream drift manually.
No automatic fixes from country or polygon guesses. No writes to docs/.
"""
import argparse
import io
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
RULES = Path(__file__).with_name("city-zones.json")
CATALOG = ROOT / "public/cities.json"


def require(ok, message):
    if not ok:
        raise ValueError(message)


def validate_source(source, rules):
    with zipfile.ZipFile(source) as archive, archive.open("cities15000.txt") as stream:
        seen = set()
        for line in io.TextIOWrapper(stream, encoding="utf-8"):
            fields = line.rstrip("\n").split("\t")
            uid = fields[0]
            if uid not in rules:
                continue
            rule = rules[uid]
            observed = [fields[8], fields[10], fields[2], float(fields[4]), float(fields[5])]
            expected = [rule[k] for k in ("country", "admin", "ascii", "lat", "lon")]
            require(uid not in seen and observed == expected, f"{uid} source identity changed")
            require(fields[17] in (rule["from"], rule["to"]), f"{uid} source zone changed")
            if fields[17] == rule["to"]:
                print(uid, "upstream already corrected, review whether to retire rule")
            seen.add(uid)
        require(seen == set(rules), f"source IDs missing: {set(rules) - seen}")


def corrected(cities, rules):
    # Match the exported schema exactly. Strip nothing, and never use row order.
    catalog = {}
    for country, rows in cities.items():
        for row in rows:
            label, lon, _ = row
            catalog.setdefault((country, label, lon), []).append(row)
    plans = []
    targets = set()
    for uid, rule in rules.items():
        key = (rule["country"], rule["label"], rule["lon"])
        matches = catalog.get(key, [])
        require(len(matches) == 1 and key not in targets, f"{uid} missing or ambiguous city")
        targets.add(key)
        row = matches[0]
        require(row[2] in (rule["from"], rule["to"]), f"{uid} unexpected zone {row[2]}")
        if row[2] != rule["to"]:
            plans.append((uid, row, rule["to"]))
    # Only mutate once every guard has passed.
    for uid, row, zone in plans:
        print(uid, row[0], row[2], "->", zone)
        row[2] = zone
    return len(plans)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    if args.write and not args.source:
        parser.error("--write requires --source cities15000.zip")
    rules = json.loads(RULES.read_text(encoding="utf-8"))
    if args.source:
        validate_source(args.source, rules)
    original = CATALOG.read_bytes()
    cities = json.loads(original)
    def encode():
        return json.dumps(cities, ensure_ascii=False, separators=(",", ":")).encode()
    if args.write:
        require(encode() == original, "unexpected JSON formatting, avoid unrelated rewrites")
    changed = corrected(cities, rules)
    if changed and not args.write:
        raise SystemExit(f"{changed} reviewed corrections missing")
    if changed:
        require(CATALOG.read_bytes() == original, "catalog changed during validation")
        temp = CATALOG.with_suffix(".json.tmp")
        with temp.open("xb") as handle:
            handle.write(encode())
        temp.replace(CATALOG)
    print(f"{len(rules)} reviewed locations, {changed} corrections applied")


if __name__ == "__main__":
    main()
