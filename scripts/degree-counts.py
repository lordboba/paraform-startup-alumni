"""Rebuild data/degree-counts.json from public NCES IPEDS completions.

From the repo root run python3 scripts/degree-counts.py /path/to/cache
The cache holds annual source ZIPs and is safe to reuse.
"""
import csv
import io
import json
import re
import sys
import urllib.request
import zipfile
from collections import Counter
from pathlib import Path

# IPEDS UNITIDs checked against the HD2024 institution directory.
SCHOOLS = {
    "243744": "Stanford",
    "166027": "Harvard",
    "166683": "MIT",
    "211440": "Carnegie Mellon",
    "110635": "UC Berkeley",
    "186131": "Princeton",
    "123961": "USC",
    "193900": "NYU",
    "215062": "Penn",
    "190150": "Columbia",
    "190415": "Cornell",
    "110662": "UCLA",
    "110404": "Caltech",
    "236948": "University of Washington",
    "130794": "Yale",
    "182670": "Dartmouth",
    "131496": "Georgetown",
    "139755": "Georgia Tech",
    "234076": "University of Virginia",
    "240444": "University of Wisconsin–Madison",
    "228778": "UT Austin",
    "165015": "Brandeis",
    "173258": "Carleton",
    "161086": "Colby",
    "198419": "Duke",
    "151351": "Indiana University Bloomington",
    "203535": "Kenyon College",
    "169983": "Kettering",
    "171128": "Michigan Technological University",
    "147767": "Northwestern",
    "204501": "Oberlin College",
    "441982": "Olin College of Engineering",
    "179159": "Saint Louis University",
    "110653": "UC Irvine",
    "110705": "UC Santa Barbara",
    "110714": "UC Santa Cruz",
    "104179": "University of Arizona",
    "144050": "University of Chicago",
    "139959": "University of Georgia",
    "170976": "University of Michigan",
    "180489": "University of Montana",
    "215293": "University of Pittsburgh",
    "240365": "University of Wisconsin–Oshkosh",
    "233921": "Virginia Tech",
    "130697": "Wesleyan",
}

FIELDS = {
    "cs": "11.0701",
    "computing": "11.",
    "engineering": "14.",
    "computerEngineering": "14.09",
    "electrical": "14.10",
    "mechanical": "14.19",
    "business": "52.",
    "math": "27.",
    "economics": "45.06",
    "biology": "26.",
    "physical": "40.",
    "physics": "40.08",
}
LEVELS = {5: "bachelors", 7: "masters"}
YEARS = range(2005, 2025)


def read_year(cache, year):
    path = cache / f"C{year}_A.zip"
    if not path.exists():
        url = "https://nces.ed.gov/ipeds/datacenter/data/" + path.name
        tmp = path.with_suffix(".part")
        urllib.request.urlretrieve(url, tmp)
        tmp.replace(path)
    rows = {key: Counter() for key in SCHOOLS}
    with zipfile.ZipFile(path) as archive:
        files = [n for n in archive.namelist() if n.lower().endswith(".csv")]
        # Revised and original files can share the archive. Use exactly one.
        source = max(files, key=lambda name: "_rv" in name.lower())
        print(source)
        with io.TextIOWrapper(archive.open(source), encoding="utf-8-sig") as f:
            records = csv.reader(f)
            columns = [c.strip().upper() for c in next(records)]
            if columns[:4] != ["UNITID", "CIPCODE", "MAJORNUM", "AWLEVEL"]:
                raise ValueError((year, "Unexpected columns"))
            total = columns.index("CTOTALT" if "CTOTALT" in columns else "CRACE24")
            for row in records:
                if not row or row[0] not in SCHOOLS or row[2] != "1" or int(row[3]) not in LEVELS:
                    continue
                key, code = row[0], row[1].strip()
                level, count = LEVELS[int(row[3])], int(row[total])
                if code == "99":
                    rows[key][level, "total"] = count
                elif re.fullmatch(r"\d{2}\.\d{4}", code):
                    rows[key][level, "all"] += count
                    for field, prefix in FIELDS.items():
                        if code.startswith(prefix):
                            rows[key][level, field] += count
    for key, values in rows.items():
        # Olin's first graduating class was in 2006.
        if year == 2005 and key == "441982":
            continue
        if not values["bachelors", "total"]:
            raise ValueError((year, SCHOOLS[key], "Missing bachelor's total"))
        for level in LEVELS.values():
            if values[level, "all"] != values[level, "total"]:
                raise ValueError((year, SCHOOLS[key], level, "CIP totals do not reconcile"))
    return rows


def main(cache):
    cache.mkdir(parents=True, exist_ok=True)
    annual = [read_year(cache, year) for year in YEARS]
    schools = {}
    for key, name in SCHOOLS.items():
        schools[name] = {"unitId": key}
        for level in LEVELS.values():
            for label, data in [(level, annual[10:]), ("prior_" + level, annual[:10])]:
                schools[name][label] = {
                    field: sum(row[key][level, field] for row in data)
                    for field in ["all", *FIELDS]
                }
    output = {"priorYear": YEARS.start, "firstYear": YEARS.start + 10, "lastYear": YEARS.stop - 1, "cip": FIELDS, "schools": schools}
    Path("data/degree-counts.json").write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
