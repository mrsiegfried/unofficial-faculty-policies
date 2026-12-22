// Lets readers search by section number, such as "4.1.2", "8.1.1 C" or "Section 11.3".
// Sphinx's own search skips numbers. Also labels each result Handbook or Procedures.
(function () {
  "use strict";

  // Read the Docs opens its own search window when the box gets focus. Keep the site's search page.
  document.addEventListener("focusin", function (event) {
    if (event.target.closest && event.target.closest("#rtd-search-form, [role='search']")) {
      event.stopImmediatePropagation();
    }
  }, true);

  const names = { hb: "Handbook", pm: "Procedures" };

  function parse(query) {
    const match = query.trim().match(
      /^(?:(?:mines|faculty)\s+)*(handbook|procedures?(?:\s+manual)?)?[\s,]*(?:sections?|sec\.?|§)?\s*(\d{1,2}(?:\.\d{1,2}){0,2})\.?\s*\(?([a-z])?\)?(?:\.?\s*\d{1,2})?[\s,.]*(handbook|procedures?(?:\s+manual)?)?$/i
    );
    if (!match) return null;
    const which = (match[1] || match[4] || "").toLowerCase();
    return {
      number: match[2],
      letter: (match[3] || "").toUpperCase(),
      doc: which.startsWith("h") ? "hb" : which.startsWith("p") ? "pm" : "",
    };
  }

  function find(want) {
    const list = window.SECTION_LIST.filter((s) => !want.doc || s[0] === want.doc);
    const exact = list.filter((s) => s[1] === want.number);
    const clause = want.letter ? list.filter((s) => s[1] === want.number + " " + want.letter) : [];
    // Show what sits one level below, too.
    const below = want.letter ? [] : list.filter((s) => {
      const rest = s[1].startsWith(want.number + ".") ? s[1].slice(want.number.length + 1) : "";
      return /^\d+$/.test(rest);
    });
    const order = (a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1], "en", { numeric: true });
    return { top: clause.concat(exact).sort((a, b) => b[1].length - a[1].length || order(a, b)), below: below.sort(order) };
  }

  function item(section) {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.href = section[3];
    link.textContent = section[2] || "Section " + section[1];
    const label = document.createElement("span");
    label.className = "doc-label";
    label.textContent = names[section[0]];
    li.append(link, " ", label);
    return li;
  }

  function showSections(query, results) {
    const want = parse(query);
    if (!want) return;
    const found = find(want);
    const box = document.createElement("div");
    box.className = "section-matches";
    const heading = document.createElement("h2");
    box.append(heading);
    if (!found.top.length && !found.below.length) {
      heading.textContent = "No section numbered " + want.number;
      results.before(box);
      return;
    }
    heading.textContent = "Sections by number";
    [found.top, found.below].forEach((group, i) => {
      if (!group.length) return;
      const list = document.createElement("ul");
      if (i) list.className = "below";
      group.forEach((s) => list.append(item(s)));
      box.append(list);
    });
    results.before(box);
    // The ordinary results would only match the clause letter or the word "section", so hide them,
    // and stop Sphinx from highlighting those on the page that opens.
    document.body.classList.add("has-section-matches");
    box.addEventListener("click", () => localStorage.removeItem("sphinx_highlight_terms"));
  }

  function labelResults(results) {
    results.querySelectorAll("ul.search > li").forEach((li) => {
      const link = li.querySelector("a");
      if (!link || li.querySelector(".doc-label")) return;
      const path = link.getAttribute("href") || "";
      const doc = /(^|\/)handbook\//.test(path) ? "Handbook" : /(^|\/)procedures\//.test(path) ? "Procedures" : "";
      if (!doc) return;
      const label = document.createElement("span");
      label.className = "doc-label";
      label.textContent = doc;
      link.after(" ", label);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    const results = document.getElementById("search-results");
    if (!results) return;
    const query = new URLSearchParams(window.location.search).get("q") || "";
    new MutationObserver(() => labelResults(results)).observe(results, { childList: true, subtree: true });
    const script = document.createElement("script");
    script.src = "_static/section-list.js";
    script.onload = () => showSections(query, results);
    document.head.append(script);
  });
})();
