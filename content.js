(() => {
  if (window.__EI_LOADED__) return;
  window.__EI_LOADED__ = true;

  console.log("[Element Insight] Loaded.");

  // === Overlay HTML ===
  const overlay = document.createElement("div");
  overlay.innerHTML = `
    <div id="ei-toolbar">
      <button id="ei-start">🕵️ Inspect</button>
      <button id="ei-copy">📋 Copy JSON</button>
      <button id="ei-close">✖️ Close</button>
    </div>
    <div id="ei-panel" style="display:none;">
      <div id="ei-tabs">
        <button class="ei-tab active" data-tab="html">HTML</button>
        <button class="ei-tab" data-tab="css">CSS</button>
        <button class="ei-tab" data-tab="accessibility">Accessibility</button>
      </div>
      <div id="ei-tab-content">
        <div id="tab-html" class="tab active">
          <h3>HTML Structure</h3>
          <pre id="ei-html"></pre>
        </div>
        <div id="tab-css" class="tab">
          <h3>CSS Details</h3>
          <details open><summary>Inline Styles</summary><pre id="ei-inline"></pre></details>
          <details><summary>Computed Styles</summary><pre id="ei-computed"></pre></details>
          <details><summary>Matched Rules</summary><pre id="ei-matched"></pre></details>
        </div>
        <div id="tab-accessibility" class="tab">
          <h3>Accessibility Info</h3>
          <pre id="ei-accessibility"></pre>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  // === Variables ===
  let inspecting = false;
  let selectedElement = null;
  let observer = null;
  let lastHighlighted = null;

  const startBtn = document.getElementById("ei-start");
  const copyBtn = document.getElementById("ei-copy");
  const closeBtn = document.getElementById("ei-close");
  const panel = document.getElementById("ei-panel");

  // === Toolbar events ===
  startBtn.onclick = () => {
    inspecting = !inspecting;
    startBtn.textContent = inspecting ? "✅ Stop" : "🕵️ Inspect";
    inspecting ? enableInspect() : disableInspect();
  };

  closeBtn.onclick = () => {
    disableInspect();
    overlay.remove();
    if (observer) observer.disconnect();
  };

  copyBtn.onclick = () => {
    if (!selectedElement) return alert("No element selected yet!");
    const text = panel.dataset.json || "";
    navigator.clipboard.writeText(text);
    copyBtn.textContent = "✅ Copied!";
    setTimeout(() => (copyBtn.textContent = "📋 Copy JSON"), 1200);
  };

  // === Tabs ===
  document.querySelectorAll(".ei-tab").forEach(tab => {
    tab.onclick = (e) => {
      document.querySelectorAll(".ei-tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      e.target.classList.add("active");
      document.getElementById("tab-" + e.target.dataset.tab).classList.add("active");
    };
  });

  // === Inspect Mode ===
  function enableInspect() {
    document.body.style.cursor = "crosshair";
    document.addEventListener("mouseover", highlightElement);
    document.addEventListener("click", selectElement, true);
  }

  function disableInspect() {
    document.body.style.cursor = "default";
    document.removeEventListener("mouseover", highlightElement);
    document.removeEventListener("click", selectElement, true);
    if (lastHighlighted) lastHighlighted.style.outline = "";
  }

  function highlightElement(e) {
    if (lastHighlighted) lastHighlighted.style.outline = "";
    e.target.style.outline = "2px solid #00bfff";
    lastHighlighted = e.target;
  }

  function selectElement(e) {
    e.preventDefault();
    e.stopPropagation();
    disableInspect();

    selectedElement = e.target;
    selectedElement.style.outline = "2px solid #00bfff";
    panel.style.display = "block";
    startBtn.textContent = "🕵️ Inspect";
    inspecting = false;

    updatePanel(selectedElement);
    watchElement(selectedElement);
  }

  // === Info Update ===
  function updatePanel(el) {
    const computed = window.getComputedStyle(el);
    const matchedRules = getMatchedRulesSafe(el);
    const info = {
      tag: el.tagName.toLowerCase(),
      id: el.id || "",
      classes: [...el.classList],
      inlineStyle: el.getAttribute("style") || "",
      html: el.outerHTML.trim().slice(0, 1000) + "...",
      path: getPath(el),
      computedStyles: Object.fromEntries([...computed].map(k => [k, computed.getPropertyValue(k)])),
      matchedRules,
      accessibility: {
        role: el.getAttribute("role") || "—",
        ariaLabel: el.getAttribute("aria-label") || "—",
        alt: el.getAttribute("alt") || "—",
        tabIndex: el.getAttribute("tabindex") || "—",
      }
    };

    document.getElementById("ei-html").textContent = info.html;
    document.getElementById("ei-inline").textContent = info.inlineStyle || "No inline styles.";
    document.getElementById("ei-computed").textContent = JSON.stringify(info.computedStyles, null, 2);
    document.getElementById("ei-matched").textContent = JSON.stringify(info.matchedRules, null, 2);
    document.getElementById("ei-accessibility").textContent = JSON.stringify(info.accessibility, null, 2);
    panel.dataset.json = JSON.stringify(info, null, 2);
  }

  function getPath(el) {
    const path = [];
    while (el.parentElement) {
      let selector = el.tagName.toLowerCase();
      if (el.id) selector += `#${el.id}`;
      else if (el.className) selector += `.${el.className.split(" ").join(".")}`;
      path.unshift(selector);
      el = el.parentElement;
    }
    return path.join(" > ");
  }

  function getMatchedRulesSafe(el) {
    const rules = [];
    for (const sheet of document.styleSheets) {
      try {
        if (!sheet.cssRules) continue;
        for (const rule of sheet.cssRules) {
          if (rule.selectorText && el.matches(rule.selectorText)) {
            rules.push({
              selector: rule.selectorText,
              source: sheet.href || "inline <style>",
              cssText: rule.cssText
            });
          }
        }
      } catch {
        rules.push({
          selector: "⚠️ Cross-origin stylesheet",
          source: sheet.href || "unknown",
          cssText: "Access denied by browser."
        });
      }
    }
    return rules.slice(0, 10);
  }

  function watchElement(el) {
    if (observer) observer.disconnect();
    observer = new MutationObserver(() => updatePanel(el));
    observer.observe(el, { attributes: true, childList: true, subtree: true });
  }
})();
