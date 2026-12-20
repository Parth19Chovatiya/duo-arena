"""Build a clean, POSIX-path CrazyGames HTML5 ZIP with SDK v3 enabled.

- Strips `?v=...` query strings from CSS & ES module imports (so static CDNs never 404).
- Injects CrazyGames SDK v3 script into <head> and enables `provider: 'crazygames'`.
- Removes manifest link (not needed inside CrazyGames iframe).
- Excludes non-game files (worker/, server/, scripts/, docs, deploy configs, .git).
- Uses forward slashes (/) strictly inside the ZIP (avoids Windows backslash extraction bugs).
"""

import os
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_ZIP = ROOT.parent / "duo-arena-crazygames.zip"

def transform_html(text: str) -> str:
    # Remove query-string cache busters
    text = re.sub(r'(href|src)="([^"]+?)\?v=[^"]*"', r'\1="\2"', text)
    # Remove PWA manifest link (not used in portal iframes)
    text = re.sub(r'\s*<link rel="manifest"[^>]*/>\s*\n', '\n', text)
    # Remove Google AdSense (CrazyGames strictly forbids external ads!)
    text = re.sub(r'\s*<script[^>]*googlesyndication\.com[^>]*></script>\s*\n', '\n', text)
    # Inject CrazyGames SDK v3 before </head>
    sdk_tag = '  <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n'
    if 'crazygames-sdk-v3.js' not in text:
        text = text.replace('</head>', sdk_tag + '</head>', 1)
    # Slightly clearer CrazyGames-safe title
    text = text.replace('<title>DUO ARENA — 2-Player Party Games</title>', '<title>DUO ARENA — 2-4 Player Party Games</title>')
    return text

def transform_js(rel_posix: str, text: str) -> str:
    # Strip ?v=... from ES module imports
    text = re.sub(r"(from\s+['\"][^'\"]+?)\?v=[^'\"]*(['\"])", r"\1\2", text)
    if rel_posix == "src/core/ads.js":
        text = re.sub(r"enabled:\s*(?:true|false),.*", "enabled: true,          // Active for CrazyGames SDK v3", text, count=1)
        text = re.sub(r"provider:\s*'[^']+',", "provider: 'crazygames',", text, count=1)
        text = re.sub(r"adsenseClient:\s*'[^']*',", "adsenseClient: '',", text, count=1)
    return text

def build():
    entries = []
    if OUT_ZIP.exists():
        OUT_ZIP.unlink()

    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        # 1. index.html
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        zf.writestr("index.html", transform_html(html).encode("utf-8"))
        entries.append("index.html")

        # 2. styles.css
        css = (ROOT / "styles.css").read_bytes()
        zf.writestr("styles.css", css)
        entries.append("styles.css")

        # 2b. Legal / Info HTML pages (supports CrazyGames Privacy/Terms check!)
        for page in ("about.html", "privacy.html", "terms.html", "contact.html"):
            p = ROOT / page
            if p.exists():
                zf.writestr(page, p.read_bytes())
                entries.append(page)

        # 3. src/**/*.js (sorted, strict POSIX paths)
        src_dir = ROOT / "src"
        for p in sorted(src_dir.rglob("*.js")):
            rel_posix = p.relative_to(ROOT).as_posix()
            js = p.read_text(encoding="utf-8")
            zf.writestr(rel_posix, transform_js(rel_posix, js).encode("utf-8"))
            entries.append(rel_posix)

    # Sanity-verify CRC and POSIX paths
    with zipfile.ZipFile(OUT_ZIP, "r") as zf:
        bad = zf.testzip()
        assert bad is None, f"Corrupt zip entry: {bad}"
        names = zf.namelist()
        assert all("\\" not in n for n in names), "Backslash found in zip path!"
        assert "index.html" in names and "styles.css" in names and "src/main.js" in names

    size_kb = OUT_ZIP.stat().st_size / 1024
    print(f"OK: {OUT_ZIP} ({len(entries)} files, {size_kb:.1f} KB)")
    for n in entries:
        print("  " + n)

if __name__ == "__main__":
    build()
