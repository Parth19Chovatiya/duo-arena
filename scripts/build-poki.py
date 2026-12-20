"""Build a clean, POSIX-path Poki HTML5 ZIP with Poki SDK v2 enabled.

- Strips `?v=...` query strings from CSS & ES module imports.
- Removes Google AdSense & PWA manifest link (Poki prohibits external ads).
- Injects Poki SDK v2 script into <head> and enables `provider: 'poki'`.
- Includes local about/privacy/terms/contact HTML pages linked from the footer.
- Excludes non-game files (worker/, server/, scripts/, docs, deploy configs, .git).
"""

import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_ZIP = ROOT.parent / "duo-arena-poki.zip"

def transform_html(text: str) -> str:
    text = re.sub(r'(href|src)="([^"]+?)\?v=[^"]*"', r'\1="\2"', text)
    text = re.sub(r'\s*<link rel="manifest"[^>]*/>\s*\n', '\n', text)
    text = re.sub(r'\s*<script[^>]*googlesyndication\.com[^>]*></script>\s*\n', '\n', text)
    sdk_tag = '  <script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>\n'
    if 'poki-sdk.js' not in text:
        text = text.replace('</head>', sdk_tag + '</head>', 1)
    text = text.replace('<title>DUO ARENA — 2-Player Party Games</title>', '<title>DUO ARENA — 2-4 Player Party Games</title>')
    return text

def transform_js(rel_posix: str, text: str) -> str:
    text = re.sub(r"(from\s+['\"][^'\"]+?)\?v=[^'\"]*(['\"])", r"\1\2", text)
    if rel_posix == "src/core/ads.js":
        text = re.sub(r"enabled:\s*(?:true|false),.*", "enabled: true,          // Active for Poki SDK v2", text, count=1)
        text = re.sub(r"provider:\s*'[^']+',", "provider: 'poki',", text, count=1)
        text = re.sub(r"adsenseClient:\s*'[^']*',", "adsenseClient: '',", text, count=1)
    return text

def build():
    entries = []
    if OUT_ZIP.exists():
        OUT_ZIP.unlink()

    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        zf.writestr("index.html", transform_html(html).encode("utf-8"))
        entries.append("index.html")

        zf.writestr("styles.css", (ROOT / "styles.css").read_bytes())
        entries.append("styles.css")

        for page in ("about.html", "privacy.html", "terms.html", "contact.html"):
            p = ROOT / page
            if p.exists():
                zf.writestr(page, p.read_bytes())
                entries.append(page)

        for p in sorted((ROOT / "src").rglob("*.js")):
            rel_posix = p.relative_to(ROOT).as_posix()
            zf.writestr(rel_posix, transform_js(rel_posix, p.read_text(encoding="utf-8")).encode("utf-8"))
            entries.append(rel_posix)

    with zipfile.ZipFile(OUT_ZIP, "r") as zf:
        bad = zf.testzip()
        assert bad is None, f"Corrupt zip entry: {bad}"
        names = zf.namelist()
        assert all("\\" not in n for n in names), "Backslash found in zip path!"
        assert "index.html" in names and "styles.css" in names and "src/main.js" in names
        h = zf.read("index.html").decode("utf-8")
        a = zf.read("src/core/ads.js").decode("utf-8")
        assert "googlesyndication" not in h and "1934168841382425" not in h and "1934168841382425" not in a
        assert "poki-sdk.js" in h

    print(f"OK: {OUT_ZIP} ({len(entries)} files, {OUT_ZIP.stat().st_size / 1024:.1f} KB)")

if __name__ == "__main__":
    build()
