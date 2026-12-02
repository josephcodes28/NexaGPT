(() => {
  "use strict";

  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));

  function makePreviewDocument(html, css, js, game = false) {
    const source = html || "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1,viewport-fit=cover'></head><body></body></html>";
    const parsed = new DOMParser().parseFromString(source, "text/html");
    if (!parsed.head) parsed.documentElement.insertBefore(parsed.createElement("head"), parsed.body || null);
    if (!parsed.body) parsed.documentElement.appendChild(parsed.createElement("body"));
    const style = parsed.createElement("style");
    style.textContent = game
      ? `${css || ""}
        *,*::before,*::after{box-sizing:border-box}
        html,body{margin:0!important;width:100%!important;height:100%!important;min-height:100%!important;overflow:hidden!important}
        body{min-height:100dvh!important;min-height:100svh!important;touch-action:manipulation;-webkit-user-select:none;user-select:none}
        canvas{display:block;max-width:100%;max-height:100%;touch-action:none}
        button{touch-action:manipulation}
        `
      : `${css || ""}
        html{min-height:100%;height:auto!important;overflow-y:auto!important;overscroll-behavior-y:auto!important}
        body{min-height:100%;height:auto!important;overflow-y:auto!important;overscroll-behavior-y:auto!important;-webkit-overflow-scrolling:touch}
        body,html{touch-action:pan-y}`;
    parsed.head.appendChild(style);
    const script = parsed.createElement("script");
    script.textContent = js || "";
    parsed.body.appendChild(script);
    return "<!doctype html>\n" + parsed.documentElement.outerHTML;
  }

  function mountConcepts(container, concepts, metadata = {}) {
    const grid = document.createElement("div");
    grid.className = "concept-grid";
    (concepts || []).slice(0, 5).forEach((concept, index) => {
      const card = document.createElement("article");
      card.className = "concept-card" + (concept.kind === "game" ? " game-concept-card" : "");
      const preview = concept.previewHtml
        ? `<iframe class="concept-preview" title="${esc(concept.title)} visual sample" sandbox=""></iframe>`
        : `<div class="concept-preview-fallback"><span>${esc(concept.title)}</span><small>${esc((concept.structure || concept.mechanics || []).slice(0, 3).join(" · "))}</small></div>`;
      card.innerHTML = `<span class="concept-number">CONCEPT ${index + 1}${concept.dimension ? " · " + esc(concept.dimension) : ""}</span>${preview}<strong>${esc(concept.title)}</strong><p>${esc(concept.description)}</p><button class="primary-btn" type="button">Choose this game</button>`;
      if (concept.previewHtml) {
        const frame = card.querySelector("iframe");
        frame.srcdoc = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:Arial,sans-serif}*{box-sizing:border-box}</style></head><body>${concept.previewHtml}</body></html>`;
      }
      card.querySelector("button").addEventListener("click", () => container.dispatchEvent(new CustomEvent("nexa:concept-selected", { bubbles: true, detail: { concept, metadata } })));
      grid.appendChild(card);
    });
    container.appendChild(grid);
  }

  function downloadFile(name, content) {
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function mount(container, artifact) {
    const isGame = artifact.type === "game";
    const wrap = document.createElement("section");
    wrap.className = isGame ? "artifact game-artifact" : "artifact";
    const files = artifact.files || {};
    const html = files.html || artifact.indexHtml || "";
    const css = files.css || artifact.styleCss || "";
    const js = files.js || artifact.scriptJs || "";
    const doc = makePreviewDocument(html, css, js, isGame);
    const setup = Array.isArray(artifact.ownerSetupNeeded) ? artifact.ownerSetupNeeded : [];
    wrap.innerHTML = `<div class="artifact-heading"><h3>${esc(artifact.title || "Project preview")}</h3><p>${esc(artifact.summary || "Preview your project below.")}</p></div>${isGame ? '<p class="game-preview-hint">Android game preview · expand to fill your phone screen</p>' : ""}${setup.length ? `<div class="owner-setup"><strong>Details to confirm before publishing</strong><ul>${setup.map(item => `<li>${esc(item)}</li>`).join("")}</ul></div>` : ""}<div class="preview-actions"><button class="secondary-btn" type="button" data-full>${isGame ? "Play full screen" : "Full screen"}</button><button class="secondary-btn" type="button" data-download>Download files</button></div><iframe title="Generated project preview" class="project-preview" ${isGame ? 'allow="fullscreen; autoplay; gamepad"' : ""} sandbox="allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox"></iframe>`;
    const frame = wrap.querySelector("iframe");
    frame.srcdoc = doc;
    container.appendChild(wrap);

    const fullButton = wrap.querySelector("[data-full]");
    fullButton.addEventListener("click", async () => {
      try {
        if (document.fullscreenElement === wrap) {
          await document.exitFullscreen();
          return;
        }
        if (wrap.requestFullscreen) await wrap.requestFullscreen();
        else wrap.classList.add("preview-expanded");
        if (isGame) {
          try { await screen.orientation?.lock?.("landscape"); } catch {}
        }
      } catch {
        wrap.classList.toggle("preview-expanded");
      }
    });
    document.addEventListener("fullscreenchange", () => {
      if (isGame && !document.fullscreenElement) {
        try { screen.orientation?.unlock?.(); } catch {}
      }
    }, { once: true });

    wrap.querySelector("[data-download]").addEventListener("click", () => {
      downloadFile("index.html", html);
      setTimeout(() => downloadFile("style.css", css), 180);
      setTimeout(() => downloadFile("script.js", js), 360);
    });
  }

  window.NexaProjectRenderer = { mount, mountConcepts };
})();