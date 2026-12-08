"""Download raw data: S&P 500 list, SEC tickers, investor.gov glossary, EDGAR-CORPUS 2020 (S&P 500 only)."""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import requests
from bs4 import BeautifulSoup

from moneta.config import DATA_DIR, RESOURCES_DIR

RAW = DATA_DIR / "raw"
UA = {"User-Agent": "Mozilla/5.0 moneta-class-project"}
SEC_UA = {"User-Agent": "Mozilla/5.0 moneta-class-project moneta-class-project@example.com"}  # sec.gov requires contact info
WIKI = "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies"
SEC_TICKERS = "https://www.sec.gov/files/company_tickers.json"
GLOSSARY = "https://www.investor.gov/introduction-investing/investing-basics/glossary"
EDGAR = "https://huggingface.co/datasets/eloukas/edgar-corpus/resolve/main/2020/{split}.jsonl"
SP500_CSV = RESOURCES_DIR / "sp500_ciks.csv"


def get(url: str, **kw) -> requests.Response:
    """GET with 3 retries and 2 s backoff."""
    last: Exception | None = None
    for _ in range(3):
        try:
            r = requests.get(url, headers=SEC_UA if "sec.gov" in url else UA, timeout=60, **kw)
            r.raise_for_status()
            return r
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(2)
    raise RuntimeError(f"failed {url}: {last}")


def sp500() -> None:
    if SP500_CSV.exists():
        print("sp500_ciks.csv exists")
        return
    soup = BeautifulSoup(get(WIKI).text, "html.parser")
    table = soup.select_one("table#constituents")
    if table is None:
        raise SystemExit("table#constituents missing on Wikipedia; provide backend/resources/sp500_ciks.csv by hand")
    rows = table.select("tbody tr")
    head = [th.get_text(strip=True) for th in rows[0].find_all("th")]
    i_sym, i_sec, i_cik = head.index("Symbol"), head.index("Security"), head.index("CIK")
    out = []
    for tr in rows[1:]:
        td = tr.find_all("td")
        if len(td) <= i_cik:
            continue
        out.append((int(td[i_cik].get_text(strip=True)), td[i_sym].get_text(strip=True), td[i_sec].get_text(strip=True)))
    with SP500_CSV.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["cik", "ticker", "name"])
        w.writerows(out)
    print(f"sp500: {len(out)} rows")


def sec_tickers() -> None:
    p = RAW / "sec_company_tickers.json"
    if p.exists():
        return
    p.write_text(get(SEC_TICKERS).text, encoding="utf-8")
    have = {int(v["cik_str"]) for v in json.loads(p.read_text(encoding="utf-8")).values()}
    with SP500_CSV.open(newline="", encoding="utf-8") as f:
        miss = [r["ticker"] for r in csv.DictReader(f) if int(r["cik"]) not in have]
    print("S&P CIKs missing from SEC ticker list:", miss)


def glossary() -> None:
    p = RAW / "glossary_raw.jsonl"
    if p.exists():
        print("glossary_raw exists")
        return
    soup = BeautifulSoup(get(GLOSSARY).text, "html.parser")
    rows = soup.select(".view-glossary .views-row")
    print(f"glossary index rows: {len(rows)}")
    out = []
    for i, row in enumerate(rows):
        a = row.select_one("h2 a[href]")
        if a is None:
            continue
        href = a["href"]
        slug = href.rstrip("/").rsplit("/", 1)[-1]
        title = a.get_text(strip=True)
        alt = row.select_one(".views-field-field-alternate-name")
        aliases = [s.strip() for s in re.split(r"[,;]", alt.get_text(" ", strip=True)) if s.strip()] if alt else []
        summ = row.select_one(".entity-list-summary")
        definition = summ.get_text(" ", strip=True) if summ else ""
        try:
            page = BeautifulSoup(get("https://www.investor.gov" + href).text, "html.parser")
            body = page.select_one(".field--name-body")
            if body is not None and body.get_text(strip=True):
                definition = body.get_text(" ", strip=True)
            else:
                print("no body, using summary:", slug)
        except RuntimeError as e:
            print("fallback to summary:", slug, e)
        out.append({"slug": slug, "title": title, "aliases": aliases, "definition": definition})
        if i % 50 == 0:
            print(f"  glossary {i}/{len(rows)}")
        time.sleep(0.5)
    with p.open("w", encoding="utf-8") as f:
        for r in out:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")


def edgar() -> None:
    p = RAW / "edgar_2020_sp500.jsonl"
    if p.exists():
        print("edgar exists")
        return
    with SP500_CSV.open(newline="", encoding="utf-8") as f:
        ciks = {int(r["cik"]) for r in csv.DictReader(f)}
    seen: set[int] = set()
    tmp = p.with_suffix(".tmp")
    with tmp.open("w", encoding="utf-8") as out:
        for split in ("train", "validate", "test"):
            n = 0
            with requests.get(EDGAR.format(split=split), headers=UA, stream=True, timeout=120) as r:
                r.raise_for_status()
                for line in r.iter_lines():
                    if not line:
                        continue
                    n += 1
                    row = json.loads(line)
                    cik = int(row["cik"])
                    if cik not in ciks or cik in seen:
                        continue
                    seen.add(cik)
                    out.write(json.dumps({
                        "cik": cik, "filename": row.get("filename"), "year": row.get("year"),
                        "section_1": row.get("section_1", ""), "section_1A": row.get("section_1A", ""),
                        "section_7": row.get("section_7", ""),
                    }) + "\n")
            print(f"edgar {split}: {n} rows scanned, {len(seen)} S&P companies kept")
    tmp.replace(p)
    print("companies kept:", len(seen))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true", help="redo every stage")
    args = ap.parse_args()
    RAW.mkdir(parents=True, exist_ok=True)
    if args.force:
        for f in ("sec_company_tickers.json", "glossary_raw.jsonl", "edgar_2020_sp500.jsonl"):
            (RAW / f).unlink(missing_ok=True)
        SP500_CSV.unlink(missing_ok=True)
    sp500()
    sec_tickers()
    glossary()
    edgar()


if __name__ == "__main__":
    main()
