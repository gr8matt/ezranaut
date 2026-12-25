#!/usr/bin/env python3
"""Builds the website into _site/. Every project folder becomes a planet.

GitHub runs this by itself after each upload. To preview on your own computer:
    python3 build.py && python3 -m http.server -d _site
"""
import json, re, shutil, sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent).resolve()
OUT = ROOT / "_site"


class Info(HTMLParser):
    """Reads a page's <title> and description."""
    def __init__(self):
        super().__init__()
        self.title, self.about, self.inside = "", "", False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title" and not self.title:
            self.inside = True
        elif tag == "meta" and (a.get("name") or "").lower() == "description":
            self.about = a.get("content") or ""

    def handle_endtag(self, tag):
        if tag == "title":
            self.inside = False

    def handle_data(self, data):
        if self.inside:
            self.title += data


def read(page):
    info = Info()
    info.feed(page.read_text("utf-8", errors="replace"))
    return " ".join(info.title.split()), " ".join(info.about.split())


def front_page(folder):
    """index.html, or the only web page in the folder."""
    pages = sorted(p for p in folder.iterdir() if p.is_file() and p.suffix.lower() in (".html", ".htm"))
    for p in pages:
        if p.stem.lower() == "index":
            return p
    return pages[0] if len(pages) == 1 else None


def ignore(folder, names):
    return [n for n in names if n.startswith(".") or (Path(folder) / n).is_symlink()]


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(ROOT / "_home", OUT, ignore=ignore)
    taken = {p.name.lower() for p in OUT.iterdir()}
    planets = []

    def address(name):
        base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "planet"
        slug, n = base, 2
        while slug in taken:
            slug, n = f"{base}-{n}", n + 1
        taken.add(slug)
        return slug

    def add(name, slug, page):
        title, about = read(page)
        planets.append({"slug": slug, "title": title or name, "about": about})
        print(f"Planet: {title or name}  ->  /{slug}/")

    for item in sorted(ROOT.iterdir(), key=lambda p: p.name.lower()):
        if item.name[0] in "._" or item.is_symlink():
            continue
        if item.is_dir():
            page = front_page(item)
            if not page:
                print(f"::warning::Skipped folder '{item.name}': it has no index.html")
                continue
            slug = address(item.name)
            shutil.copytree(item, OUT / slug, ignore=ignore)
            if page.name != "index.html":
                (OUT / slug / page.name).rename(OUT / slug / "index.html")
            add(item.name, slug, page)
        elif item.suffix.lower() in (".html", ".htm"):
            # A single loose page becomes a planet too.
            name = item.stem if item.stem.lower() != "index" else read(item)[0] or "new planet"
            slug = address(name)
            (OUT / slug).mkdir()
            shutil.copyfile(item, OUT / slug / "index.html")
            add(name, slug, item)

    (OUT / "planets.js").write_text("const PLANETS = " + json.dumps(planets, indent=1) + ";\n", "utf-8")
    print(f"{len(planets)} planet(s) ready in {OUT}")


main()
