#!/usr/bin/env python3
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[4]
docs = ROOT / "docs"

req_path = docs / "REQUIREMENTS.md"
summary = docs / "SUMMARY.md"

req_ids = []
if req_path.exists():
    text = req_path.read_text(encoding="utf-8", errors="ignore")
    req_ids = sorted(set(re.findall(r"REQ-[A-Z0-9-]+|REQ-\d+", text)))

print("Context audit helper")
print("====================")
print(f"Docs directory: {docs}")
print(f"Requirements found: {len(req_ids)}")
for req_id in req_ids:
    print(f" - {req_id}")

print("\nManual next steps:")
print("1. Compare implemented modules against these requirement IDs.")
print("2. Confirm docs/STATE.md reflects the real active phase and blockers.")
print("3. Append findings to docs/SUMMARY.md.")
