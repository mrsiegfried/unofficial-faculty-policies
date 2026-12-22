"""Sphinx settings for the Mines Handbook and Procedures example site."""

import json
import os
import re

from docutils import nodes
from sphinx.search.en import SearchEnglish

project = "Mines Handbook and Procedures (unofficial)"
author = "Example site"
copyright = "text belongs to its original publisher"

extensions = ["myst_parser", "sphinx_rtd_theme"]
source_suffix = {".md": "markdown"}
exclude_patterns = ["_build"]
language = "en"

# attrs_block sets the A, B, C and a, b, c numbering on lists.
myst_enable_extensions = ["attrs_block"]

# Keep hyphens and quotation marks exactly as they are in the documents.
smartquotes = False

html_theme = "sphinx_rtd_theme"
html_title = project
html_theme_options = {
    "navigation_depth": 4,
    "collapse_navigation": False,
    "style_external_links": True,
}
html_static_path = ["_static"]
html_css_files = ["custom.css"]
html_js_files = ["section-search.js", "phrase-search.js"]
templates_path = ["_templates"]
html_show_sourcelink = False

# PDF download. Keep the documents' own section numbers instead of adding LaTeX's,
# and define a symbol that LaTeX does not know.
latex_elements = {
    "preamble": r"""
\setcounter{secnumdepth}{-1}
\setcounter{tocdepth}{2}
\DeclareUnicodeCharacter{2265}{\ensuremath{\geq}}
""",
}

# Read the Docs supplies this address when it builds the site.
html_baseurl = os.environ.get("READTHEDOCS_CANONICAL_URL", "")


def write_section_list(app, exception):
    """Save every section number and its address, for searching by number.

    The numbers come from the link names in the pages, such as (hb-4-1-2)=.
    """
    if exception or app.builder.format != "html":
        return
    labels = app.env.get_domain("std")
    sections = []
    for name, (page, anchor) in labels.anonlabels.items():
        match = re.fullmatch(r"(hb|pm)((?:-\d+)+)(-[a-z])?", name)
        if not match:
            continue
        number = match[2][1:].replace("-", ".") + (match[3] or "").replace("-", " ").upper()
        title = labels.labels.get(name, ("", "", ""))[2] if not match[3] else ""
        sections.append([match[1], number, title, app.builder.get_target_uri(page) + "#" + anchor])
    path = os.path.join(app.outdir, "_static", "section-list.js")
    with open(path, "w", encoding="utf-8") as file:
        file.write("window.SECTION_LIST = " + json.dumps(sections) + ";\n")


def block_text(block):
    """Text of one paragraph, heading or table cell, on a single line."""
    parts = []
    for node in block.findall():
        if isinstance(node, nodes.raw):
            parts.append(" ")  # a line break
        elif isinstance(node, nodes.Text) and not isinstance(node.parent, nodes.raw):
            parts.append(str(node))
    return " ".join("".join(parts).split())


def write_page_text(app, exception):
    """Save the text of every section, for searching by exact phrase.

    Sphinx's own search ignores word order and skips common words such as "or".
    """
    if exception or app.builder.format != "html":
        return
    sections = []
    for page in sorted(app.env.found_docs):
        if not page.startswith(("handbook/", "procedures/")):
            continue  # the home page and notes are not part of either document
        doctree = app.env.get_doctree(page)
        page_title = app.env.titles[page].astext()
        entries = {}
        for section in doctree.findall(nodes.section):
            title = block_text(section.next_node(nodes.title))
            named = [i for i in section["ids"] if re.match(r"(hb|pm)-\d", i)]
            anchor = (named or section["ids"])[0]
            if title != page_title and not re.match(r"\d", title):
                title = page_title + " > " + title
            entries[section] = [title, app.builder.get_target_uri(page) + "#" + anchor, []]
        for block in doctree.findall(nodes.TextElement):
            if isinstance(block.parent, nodes.TextElement) or "source" in block.get("classes", []):
                continue
            parent = block.parent
            while parent is not None and not isinstance(parent, nodes.section):
                parent = parent.parent
            text = block_text(block)
            if parent is not None and text:
                entries[parent][2].append(text)
        sections.extend(entries.values())
    data = {"commonWords": sorted(SearchEnglish.stopwords), "sections": sections}
    path = os.path.join(app.outdir, "_static", "page-text.js")
    with open(path, "w", encoding="utf-8") as file:
        file.write("window.PAGE_TEXT = " + json.dumps(data, ensure_ascii=False) + ";\n")


def prepare_tables_for_pdf(app, doctree, page):
    """In the PDF, let tables run over several pages and keep the <br> breaks in their cells."""
    if app.builder.format != "latex":
        return
    for table in doctree.findall(nodes.table):
        table["classes"].append("longtable")
    for node in list(doctree.findall(nodes.raw)):
        if node.astext().startswith("<br"):
            node.replace_self(nodes.raw("", r"\newline ", format="latex"))


def setup(app):
    app.connect("doctree-resolved", prepare_tables_for_pdf)
    app.connect("build-finished", write_section_list)
    app.connect("build-finished", write_page_text)
