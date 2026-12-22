# Mines Handbook and Procedures docs (example)

An example documentation site for the Colorado School of Mines Faculty Handbook 2026-2027 and Procedures Manual (Updated Summer 2026), built with Sphinx and the Read the Docs theme. It is not an official Mines site. Cross check any information with the official [Handbook](https://facultyhandbook.mines.edu/facultyhandbook/) and [Procedures](https://academicaffairs.mines.edu/procedures-manual/) documents for anything important, and use this at your own risk

## Host it on Read the Docs

1. Create a public repository on GitHub and put everything in this folder at its top level, including `.readthedocs.yaml`. Files whose names start with a dot can be hidden on your computer, so check that it made it across.
2. Sign in at [app.readthedocs.org](https://app.readthedocs.org/) with GitHub.
3. Select **Add project**, choose the repository, then **Continue** and **Next**.
4. Select **This file exists** when asked about the configuration file. The first build then starts.

The project name you choose becomes the web address, so pick one that does not look official, such as `handbook-procedures-example`.

After that, each push to GitHub rebuilds the site. A build stops if a link is broken or a page has an error, and the last good version stays online.

## Edit the text

`docs/handbook` and `docs/procedures` each hold a folder per section, with one Markdown file per numbered section, such as `docs/handbook/section-4/4-1-faculty-ranks-and-titles.md`.

- Section numbers are typed in the headings. The site never generates them.
- A line such as `(hb-4-1-2)=` above a heading is that section's link name: `hb` for the Handbook, `pm` for Procedures. Leave it in place, and link to it with `[4.1.2](#hb-4-1-2)`. Search by section number uses these names too.
- Searching for words in quotation marks finds that exact wording, in either case. `docs/_static/phrase-search.js` does this with a copy of the text that `docs/conf.py` saves at each build, so new pages are included automatically.
- Every table needs at least one row under its headings, even an empty one, or the PDF build fails.
- `{style=upper-alpha}` above a list letters it A, B, C. `{style=lower-alpha}` gives a, b, c.
- "Site note" boxes are not part of the documents.

To add a page, create the file and add its name, without `.md`, to the `toctree` list in that section's `index.md`. Keep the `toctree` above any `##` heading in that file, or the menu nests the pages under the heading.

When Mines updates a document, change the text, the source line at the bottom of its pages, `docs/index.md`, `docs/about-the-text.md`, and the label in `docs/_templates/layout.html`.

The unofficial label is in `docs/_templates/layout.html`. The same file asks search engines not to list the site.

The colors are at the top of `docs/_static/custom.css`. They come from the [Mines brand palette](https://brand.mines.edu/fonts/).

## Preview it on your computer

You need Python 3.13 or later.

```
python3 -m venv .venv
.venv/bin/pip install -r docs/requirements.txt
.venv/bin/sphinx-build -W docs docs/_build/html
```

Then open `docs/_build/html/index.html`. On Windows, use `.venv\Scripts\` in place of `.venv/bin/`.
