// Finds exact wording, such as "his or her". Sphinx's own search skips common words and ignores word order.
// Runs when the search has quotation marks, or when every word in it is one that Sphinx skips.
(function () {
  "use strict";

  // Same length in and out, so positions still line up with the page.
  function plain(text) {
    return text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[‐‑–—]/g, "-").replace(/\s/g, " ");
  }

  function pattern(phrase, matchCase) {
    const body = plain(phrase).trim().split(/ +/)
      .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(" +");
    // Whole words only, so "or her" does not match "for her".
    return new RegExp("(?<![\\p{L}\\p{N}])" + body + "(?![\\p{L}\\p{N}])", matchCase ? "gu" : "giu");
  }

  // A single word in capitals, such as IT, matches only capitals.
  const isAbbreviation = (phrase) => /^[A-Z]{2,}$/.test(phrase);

  function parse(query, commonWords) {
    const phrases = [];
    const rest = plain(query).replace(/"([^"]*)"/g, (all, phrase) => {
      if (/[\p{L}\p{N}]/u.test(phrase)) phrases.push(phrase.trim());
      return " ";
    }).replace(/"/g, " ").trim();
    if (phrases.length) return { phrases, words: rest ? rest.split(/ +/) : [], quoted: true };
    const words = rest.toLowerCase().split(/ +/).filter(Boolean);
    if (words.length && words.every((word) => commonWords.has(word))) {
      return { phrases: [rest], words: [], quoted: false };
    }
    return null;
  }

  function matches(text, regex) {
    return [...plain(text).matchAll(regex)].map((m) => [m.index, m.index + m[0].length]);
  }

  function snippet(text, start, end) {
    let from = Math.max(0, start - 90);
    let to = Math.min(text.length, end + 90);
    if (from) from = text.indexOf(" ", from) + 1 || from;
    if (from > start) from = start;
    if (to < text.length) to = Math.max(end, text.lastIndexOf(" ", to));
    const quote = document.createElement("blockquote");
    const mark = document.createElement("mark");
    mark.className = "phrase-highlight";
    mark.textContent = text.slice(start, end);
    quote.append((from ? "… " : "") + text.slice(from, start), mark, text.slice(end, to) + (to < text.length ? " …" : ""));
    return quote;
  }

  function showResults(query, results) {
    const search = parse(query, new Set(window.PAGE_TEXT.commonWords));
    if (!search) return;
    const regexes = search.phrases.map((p) => pattern(p, isAbbreviation(p)));
    const words = search.words.map((w) => pattern(w, false));
    const box = document.createElement("div");
    const heading = document.createElement("h2");
    box.className = "phrase-matches";
    box.append(heading);
    let count = 0;
    let sections = 0;
    window.PAGE_TEXT.sections.forEach(([title, address, blocks]) => {
      const everyOne = regexes.concat(words).every((regex) => blocks.some((b) => matches(b, regex).length));
      if (!everyOne) return;
      const item = document.createElement("div");
      item.className = "phrase-match";
      const link = document.createElement("a");
      const [page, anchor] = address.split("#");
      const phrases = search.phrases.map((p) => "phrase=" + encodeURIComponent(p)).join("&");
      link.href = page + "?" + phrases + "#" + anchor;
      link.textContent = title;
      item.append(link);
      const name = page.startsWith("handbook/") ? "Handbook" : page.startsWith("procedures/") ? "Procedures" : "";
      if (name) {
        const label = document.createElement("span");
        label.className = "doc-label";
        label.textContent = name;
        item.append(" ", label);
      }
      blocks.forEach((block) => regexes.forEach((regex) => matches(block, regex).forEach(([start, end]) => {
        item.append(snippet(block, start, end));
        count += 1;
      })));
      sections += 1;
      box.append(item);
    });
    const shown = search.phrases.map((p) => "“" + p + "”").join(" and ") + (words.length ? " with " + search.words.join(", ") : "");
    if (count) {
      heading.textContent = `${shown}: ${count} exact ${count === 1 ? "match" : "matches"} in ${sections} ${sections === 1 ? "section" : "sections"}`;
      document.body.classList.add("has-phrase-matches");
      // Stop Sphinx from highlighting each word separately on the page that opens.
      box.addEventListener("click", () => localStorage.removeItem("sphinx_highlight_terms"));
    } else {
      heading.textContent = "No exact match for " + shown;
    }
    results.before(box);
  }

  // Highlights the phrase on the page that a result opens, also where it runs through a link or bold text.
  function highlight(phrases) {
    const article = document.querySelector("[itemprop='articleBody']");
    if (!article) return;
    const blockTags = "p, h1, h2, h3, h4, h5, h6, td, th, li";
    const groups = new Map();
    const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const block = node.parentElement.closest(blockTags);
      if (!block || node.parentElement.closest(".headerlink, .source, .toctree-wrapper")) continue;
      if (!groups.has(block)) groups.set(block, []);
      groups.get(block).push(node);
    }
    groups.forEach((textNodes) => {
      const text = textNodes.map((node) => node.data).join("");
      const ranges = phrases.flatMap((p) => matches(text, pattern(p, isAbbreviation(p))));
      let offset = 0;
      textNodes.forEach((node) => {
        const start = offset;
        offset += node.data.length;
        ranges.map(([a, b]) => [Math.max(a - start, 0), Math.min(b - start, node.data.length)])
          .filter(([a, b]) => a < b).sort((x, y) => y[0] - x[0])
          .forEach(([a, b]) => {
            const range = document.createRange();
            range.setStart(node, a);
            range.setEnd(node, b);
            const mark = document.createElement("mark");
            mark.className = "phrase-highlight";
            range.surroundContents(mark);
          });
      });
    });
    const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    const marks = [...article.querySelectorAll(".phrase-highlight")];
    const first = marks.find((mark) => !target || target.contains(mark) ||
      target.compareDocumentPosition(mark) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (first) window.addEventListener("load", () => setTimeout(() => first.scrollIntoView({ block: "center" }), 50));
  }

  document.addEventListener("DOMContentLoaded", function () {
    const address = new URLSearchParams(window.location.search);
    const results = document.getElementById("search-results");
    if (!results) {
      const phrases = address.getAll("phrase").filter((p) => p.trim());
      if (phrases.length) highlight(phrases);
      return;
    }
    const query = address.get("q") || "";
    if (!query.trim()) return;
    const script = document.createElement("script");
    script.src = "_static/page-text.js";
    script.onload = () => showResults(query, results);
    document.head.append(script);
  });
})();
