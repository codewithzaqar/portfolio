#!/usr/bin/env python3
"""Download Source Code Pro (variable, latin subset, woff2) for self-hosting.

Stdlib only. Run from anywhere:  python3 tools/fetch_fonts.py
"""
import re
import sys
import urllib.request
from pathlib import Path

# A modern UA is required so the API answers with woff2 instead of ttf.
UA = ("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
CSS_URL = ("https://fonts.googleapis.com/css2"
           "?family=Source+Code+Pro:wght@200..900&display=swap")
DEST = (Path(__file__).resolve().parent.parent
        / "fonts" / "source-code-pro-latin-var.woff2")


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as res:
        return res.read()


def main() -> None:
    css = fetch(CSS_URL).decode("utf-8")
    block = re.search(r"/\* latin \*/\s*@font-face\s*{([^}]+)}", css)
    if not block:
        sys.exit("error: latin @font-face block not found (API layout changed?)")
    url = re.search(r"url\((https://[^)]+\.woff2)\)", block.group(1))
    if not url:
        sys.exit("error: no woff2 URL in the latin block")
    data = fetch(url.group(1))
    DEST.parent.mkdir(parents=True, exist_ok=True)
    DEST.write_bytes(data)
    print(f"saved {DEST} ({len(data)} bytes)")


if __name__ == "__main__":
    main()
