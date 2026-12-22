"""Sphinx settings for the Mines Handbook and Procedures example site."""

import json
import os
import re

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
html_js_files = ["section-search.js"]
templates_path = ["_templates"]
html_show_sourcelink = False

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


def setup(app):
    app.connect("build-finished", write_section_list)
