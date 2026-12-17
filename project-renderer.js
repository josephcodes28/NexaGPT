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

    // The generated CSS and JS are embedded below. Leaving their original
    // relative file references in srcdoc can load NexaGPT's own app assets
    // instead of the generated project assets, causing broken/blank previews.
    const isBundledProjectAsset = (value, expected) => {
      try {
        const path = new URL(value, "https://preview.invalid/").pathname;
        return path.split("/").pop().toLowerCase() === expected;
      } catch { return String(value || "").split(/[?#]/)[0].split("/").pop().toLowerCase() === expected; }
    };
    parsed.querySelectorAll('link[rel~="stylesheet"][href]').forEach(link => {
      if (isBundledProjectAsset(link.getAttribute("href"), "style.css")) link.remove();
    });
    parsed.querySelectorAll("script[src]").forEach(scriptNode => {
      if (isBundledProjectAsset(scriptNode.getAttribute("src"), "script.js")) scriptNode.remove();
    });

    // Surface JavaScript failures inside the preview instead of leaving users
    // with a silent white screen and no explanation.
    const diagnostics = parsed.createElement("script");
    diagnostics.textContent = `(() => {
      const show = (message) => {
        let panel = document.getElementById("__nexa_preview_error");
        if (!panel) {
          panel = document.createElement("pre");
          panel.id = "__nexa_preview_error";
          panel.style.cssText = "position:fixed;z-index:2147483647;left:8px;right:8px;bottom:8px;max-height:35vh;overflow:auto;margin:0;padding:12px;border:1px solid #b45309;border-radius:10px;background:#fff7ed;color:#7c2d12;font:12px/1.5 monospace;white-space:pre-wrap";
          (document.body || document.documentElement).appendChild(panel);
        }
        panel.textContent = "Preview script error: " + String(message || "Unknown error").slice(0, 900);
      };
      window.addEventListener("error", event => show(event.message || event.error?.message || "Script failed to load"));
      window.addEventListener("unhandledrejection", event => show(event.reason?.message || event.reason || "Async script failed"));
    })();`;
    parsed.head.insertBefore(diagnostics, parsed.head.firstChild);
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
    const usesModuleSyntax = /^\s*(?:import\s|export\s)/m.test(js || "");
    if (usesModuleSyntax) {
      script.type = "module";
      // Generated Three.js projects often use the documented bare specifiers
      // "three" and "three/addons/...". srcdoc has no bundler, so provide an
      // explicit import map before the module script when one was not supplied.
      const needsThreeMap = /(?:from\s*|import\s*)["']three(?:\/[^"']*)?["']/.test(js || "");
      const hasImportMap = Boolean(parsed.querySelector('script[type="importmap"]'));
      if (needsThreeMap && !hasImportMap) {
        const importMap = parsed.createElement("script");
        importMap.type = "importmap";
        importMap.textContent = JSON.stringify({
          imports: {
            "three": "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js",
            "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/"
          }
        });
        parsed.head.appendChild(importMap);
      }
    }
    script.textContent = js || "";
    parsed.body.appendChild(script);
    return "<!doctype html>\n" + parsed.documentElement.outerHTML;
  }

  function conceptFallbackPreview(concept, kind, index) {
    const palettes = [['#f5eee4','#24211d','#c58b42'],['#edf3fa','#17243a','#3977c8'],['#111827','#f8fafc','#d6b36a'],['#fce9e5','#34252c','#e56b55'],['#e9eee7','#26352d','#71977b']];
    const p = palettes[index % palettes.length];
    const title = esc(concept.title || (kind + ' concept'));
    if (kind === 'app') return '<div style="height:135px;background:'+p[0]+';color:'+p[1]+';padding:9px;display:flex;justify-content:center;font:11px Arial"><div style="width:72px;border:4px solid '+p[1]+';border-radius:13px;background:#fff;padding:7px;box-shadow:0 3px 12px #0003"><b style="font-size:8px">'+title+'</b><div style="height:23px;background:'+p[2]+';border-radius:5px;margin:7px 0"></div><div style="height:6px;background:#d8dde5;margin:5px 0;border-radius:4px"></div><div style="height:6px;background:#d8dde5;margin:5px 0;border-radius:4px"></div><div style="display:flex;gap:4px;margin-top:8px"><i style="height:18px;flex:1;background:#e8edf3;border-radius:4px"></i><i style="height:18px;flex:1;background:#e8edf3;border-radius:4px"></i></div></div></div>';
    if (kind === 'game') return '<div style="height:135px;position:relative;overflow:hidden;background:linear-gradient(160deg,'+p[0]+','+p[2]+');color:'+p[1]+';font:10px Arial;padding:8px"><b>'+title+'</b><span style="float:right">SCORE 0120</span><div style="position:absolute;left:12%;bottom:20px;width:19px;height:28px;background:'+p[1]+';border-radius:8px 8px 4px 4px"></div><div style="position:absolute;left:48%;bottom:14px;width:24px;height:18px;background:#fff8;border-radius:4px;transform:rotate(25deg)"></div><div style="position:absolute;right:12%;bottom:20px;width:23px;height:23px;border-radius:50%;background:#ffe08a;box-shadow:0 0 14px #fff"></div><div style="position:absolute;left:0;right:0;bottom:0;height:12px;background:'+p[1]+';opacity:.75"></div><span style="position:absolute;right:10px;bottom:17px">▶ PLAY</span></div>';
    return '<div style="height:135px;background:'+p[0]+';color:'+p[1]+';padding:13px;font:10px Arial"><div style="display:flex;justify-content:space-between;border-bottom:1px solid #999;padding-bottom:7px"><b>'+title+'</b><span>HOME　 ABOUT　 CONTACT</span></div><h2 style="font-size:18px;margin:17px 0 5px">A better experience starts here.</h2><p style="margin:0 0 9px">Discover services, products and useful details.</p><span style="background:'+p[2]+';color:white;padding:6px 10px;border-radius:4px">Explore</span></div>';
  }

  function mountConcepts(container, concepts, metadata = {}) {
    const grid = document.createElement('div');
    grid.className = 'concept-grid';
    const supplied = Array.isArray(concepts) ? concepts.slice(0, 5) : [];
    const kind = (supplied.find(item => item && item.kind)?.kind || metadata.kind || 'website').toLowerCase();
    const labels = { website: 'website', app: 'app', game: 'game' };
    while (supplied.length < 5) {
      const n = supplied.length + 1;
      supplied.push({ id: kind + '-fallback-' + n, kind, title: ['Classic','Modern','Premium','Bold','Minimal'][n - 1] + ' ' + labels[kind] + ' concept', description: 'A distinct visual direction. Select it to generate the complete ' + labels[kind] + '.', designBrief: 'Create a distinct, polished ' + labels[kind] + ' design with working core interactions.' });
    }
    supplied.forEach((concept, index) => {
      concept = { ...concept, kind: (concept.kind || kind).toLowerCase() };
      const card = document.createElement('article');
      card.className = 'concept-card' + (concept.kind === 'game' ? ' game-concept-card' : '') + (concept.kind === 'app' ? ' app-concept-card' : '');
      const preview = concept.previewHtml
        ? '<iframe class="concept-preview" title="' + esc(concept.title) + ' visual sample" sandbox=""></iframe>'
        : '<div class="concept-preview concept-preview-fallback"></div>';
      card.innerHTML = '<span class="concept-number">' + labels[concept.kind] + ' · CONCEPT ' + (index + 1) + (concept.dimension ? ' · ' + esc(concept.dimension) : '') + '</span>' + preview + '<strong>' + esc(concept.title) + '</strong><p>' + esc(concept.description || '') + '</p><button class="primary-btn" type="button">Choose this ' + (labels[concept.kind] || 'design') + '</button>';
      if (concept.previewHtml) {
        const frame = card.querySelector('iframe');
        frame.srcdoc = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:Arial,sans-serif}*{box-sizing:border-box}</style></head><body>' + concept.previewHtml + '</body></html>';
      } else {
        card.querySelector('.concept-preview').innerHTML = conceptFallbackPreview(concept, concept.kind, index);
      }
      card.querySelector('button').addEventListener('click', () => container.dispatchEvent(new CustomEvent('nexa:concept-selected', { bubbles: true, detail: { concept, metadata } })));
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

  function previewArtifactProblem(artifact = {}) {
    const files = artifact.files || {};
    const html = files["index.html"] || files.html || artifact.indexHtml || artifact.indexHtmlContent || "";
    if (!String(html).trim()) {
      return "This project preview cannot open because the generated index.html file is missing or empty. No blank preview will be shown. Go back and ask NexaGPT to regenerate the project.";
    }
    return "";
  }

  function mount(container, artifact = {}) {
    const problem = previewArtifactProblem(artifact);
    if (problem) {
      const notice = document.createElement("div");
      notice.className = "artifact-error";
      notice.setAttribute("role", "alert");
      notice.style.cssText = "margin:16px 0;padding:18px;border:1px solid #b45309;border-radius:12px;background:#fff7ed;color:#7c2d12;font:14px/1.6 system-ui,sans-serif;white-space:normal";
      notice.textContent = problem;
      container.appendChild(notice);
      return;
    }
    const isGame = artifact.type === "game";
    const wrap = document.createElement("section");
    wrap.className = isGame ? "artifact game-artifact" : "artifact";
    const files = artifact.files || {};
    const html = files["index.html"] || files.html || artifact.indexHtml || artifact.indexHtmlContent || "";
    const css = files["style.css"] || files.css || artifact.styleCss || "";
    const js = files["script.js"] || files.js || artifact.scriptJs || "";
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
      const entries=Object.entries(files);
      entries.forEach(([name,content],index)=>setTimeout(()=>downloadFile(name,content),index*180));
    });
  }

  window.NexaProjectRenderer = { mount, mountConcepts, previewArtifactProblem };
})();