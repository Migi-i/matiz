
      "use strict";
      var $ = function (id) { return document.getElementById(id); };

      /* ============ cor: conversões ============ */
      function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
      function hexToRgb(hex) {
        hex = hex.replace("#", "");
        if (hex.length === 3) hex = hex.split("").map(function (c) { return c + c; }).join("");
        var n = parseInt(hex, 16);
        return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
      }
      function rgbToHex(r, g, b) {
        function p(v) { return clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0"); }
        return ("#" + p(r) + p(g) + p(b)).toUpperCase();
      }
      function rgbToHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        var max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0, s = 0, l = (max + min) / 2;
        if (max !== min) {
          var d = max - min;
          s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
          if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
          else if (max === g) h = (b - r) / d + 2;
          else h = (r - g) / d + 4;
          h *= 60;
        }
        return { h: h, s: s * 100, l: l * 100 };
      }
      function hslToHex(h, s, l) {
        h = ((h % 360) + 360) % 360; s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
        var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
        var r = 0, g = 0, b = 0;
        if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
        else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
        else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
        return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
      }
      function hexToHsl(hex) { var c = hexToRgb(hex); return rgbToHsl(c.r, c.g, c.b); }
      function isHex(v) { return /^#?[0-9a-fA-F]{6}$/.test(v.trim()) || /^#?[0-9a-fA-F]{3}$/.test(v.trim()); }
      function normHex(v) {
        v = v.trim(); if (v[0] !== "#") v = "#" + v;
        var c = hexToRgb(v); return rgbToHex(c.r, c.g, c.b);
      }

      /* ============ contraste WCAG ============ */
      function luminance(hex) {
        var c = hexToRgb(hex);
        function f(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
      }
      function contrast(a, b) {
        var l1 = luminance(a), l2 = luminance(b);
        if (l1 < l2) { var t = l1; l1 = l2; l2 = t; }
        return (l1 + 0.05) / (l2 + 0.05);
      }
      /* preto puro, nao um quase-preto: so assim o melhor dos dois (branco ou
         preto) passa de 4,5:1 sobre qualquer cor, inclusive as medias */
      function bestInk(hex) { return contrast(hex, "#FFFFFF") >= contrast(hex, "#000000") ? "#FFFFFF" : "#000000"; }
      function fmtRatio(r) { return (Math.round(r * 100) / 100).toFixed(2).replace(".", ","); }

      function colorName(hex) {
        var hsl = hexToHsl(hex), h = hsl.h, s = hsl.s, l = hsl.l;
        if (l < 7) return "quase preto";
        if (l > 95) return "quase branco";
        if (s < 10) return l < 30 ? "grafite" : l < 60 ? "cinza" : "cinza claro";
        var base;
        if (h < 14 || h >= 345) base = "vermelho";
        else if (h < 42) base = "laranja";
        else if (h < 62) base = "amarelo";
        else if (h < 92) base = "verde-lima";
        else if (h < 155) base = "verde";
        else if (h < 185) base = "verde-azulado";
        else if (h < 205) base = "ciano";
        else if (h < 250) base = "azul";
        else if (h < 282) base = "violeta";
        else if (h < 315) base = "magenta";
        else base = "rosa";
        if (l < 26) return base + " escuro";
        if (l > 76) return base + " clarinho";
        if (l > 64) return base + " claro";
        if (s < 32) return base + " acinzentado";
        return base;
      }

      /* ============ estado ============ */
      var HARMONIES = [
        { id: "analoga", label: "Análoga", recipe: [[-46, .95, -26], [-23, .9, 20], [0, 1, 0], [23, .85, 32], [46, .95, -12]] },
        { id: "complementar", label: "Complementar", recipe: [[0, 1, -24], [0, .8, 24], [180, 1, -4], [180, .85, -28], [0, .3, 34]] },
        { id: "triade", label: "Tríade", recipe: [[0, 1, -6], [120, .9, 22], [240, .95, -22], [0, .75, 30], [120, .8, -26]] },
        { id: "tetradica", label: "Tetrádica", recipe: [[0, 1, -10], [60, .9, 24], [180, 1, -24], [240, .85, 28], [0, .35, 34]] },
        { id: "mono", label: "Monocromática", recipe: [[0, .95, -26], [0, 1, -12], [0, 1, 0], [0, .85, 16], [0, .6, 32]] },
        { id: "pastel", label: "Pastel", recipe: [[-50, 62, 78], [-25, 68, 72], [0, 72, 80], [25, 64, 74], [50, 58, 82]], absolute: true }
      ];
      var state = {
        base: "#B33A2B",
        harmony: "analoga",
        palette: [],
        fg: "#FFFFFF",
        bg: "#B33A2B",
        exportFmt: "css",
        extracted: [],
        paletteName: null
      };
      var undoStack = [];
      /* desfazer guarda um passo por sessao de edicao (abrir o editor, mexer
         no seletor da cor base), nao um por movimento de slider */
      var editHistoryPushed = false;
      var baseHistoryPushed = false;
      var editingIndex = -1;
      /* onde a pessoa estava antes de abrir o editor, para voltar ao fechar */
      var editorReturn = null;

      function generate() {
        var hsl = hexToHsl(state.base);
        var harm = HARMONIES.filter(function (x) { return x.id === state.harmony; })[0];
        /* cor base acromatica (cinza, branco, preto) nao tem matiz de verdade:
           forcar saturacao minima pintava a paleta de vermelho, porque o
           matiz de um cinza e 0. Nela a saturacao fica a da base, e a luz
           parte de uma faixa central para os deslocamentos nao colidirem
           no teto nem no piso (branco monocromatico gerava cores iguais). */
        var achromatic = hsl.s < 14;
        var baseL = achromatic ? clamp(hsl.l, 40, 60) : hsl.l;
        var triples = harm.recipe.map(function (step) {
          if (harm.absolute) {
            return { h: hsl.h + step[0], s: achromatic ? hsl.s : step[1], l: step[2] };
          }
          return {
            h: hsl.h + step[0],
            s: achromatic ? hsl.s * step[1] : clamp(hsl.s * step[1], 14, 96),
            l: clamp(baseL + step[2], 13, 87)
          };
        });
        var hexes = triples.map(function (t) { return hslToHex(t.h, t.s, t.l); });
        /* extremos de luz (base quase branca ou quase preta) achatam varios
           deslocamentos no mesmo tom: afasta a luz da repetida ate separar */
        for (var i = 1; i < hexes.length; i++) {
          if (hexes.slice(0, i).indexOf(hexes[i]) === -1) continue;
          var deltas = [-10, 10, -18, 18, -26, 26, -34, 34, -42, 42, -50, 50];
          for (var d = 0; d < deltas.length; d++) {
            var candL = clamp(triples[i].l + deltas[d], 8, 92);
            var cand = hslToHex(triples[i].h, triples[i].s, candL);
            if (hexes.slice(0, i).indexOf(cand) === -1) {
              triples[i].l = candL; hexes[i] = cand; break;
            }
          }
        }
        return hexes;
      }
      function applyGenerated() {
        var next = generate();
        state.palette = next.map(function (hex, i) {
          var old = state.palette[i];
          return { hex: old && old.locked ? old.hex : hex, locked: !!(old && old.locked) };
        });
      }
      function pushHistory() {
        undoStack.push(JSON.stringify({ base: state.base, harmony: state.harmony, palette: state.palette }));
        if (undoStack.length > 40) undoStack.shift();
        $("btn-undo").disabled = false;
      }
      function scrollBehavior() {
        return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      }
      /* resultados dinamicos para leitor de tela, sem depender do toast visual.
         Um anuncio pendente e substituido pelo seguinte: duas chamadas na
         mesma acao nao viram duas leituras. */
      var announceTimer = null;
      function announce(msg) {
        var el = $("sr-announcer");
        if (!el) return;
        clearTimeout(announceTimer);
        el.textContent = "";
        announceTimer = setTimeout(function () { el.textContent = msg; }, 40);
      }
      function announcePalette(prefix) {
        announce(prefix + " Paleta: " + state.palette.map(function (p) { return p.hex; }).join(", ") + ".");
      }
      /* re-render recria os botoes e o foco de teclado caia no body: quem
         tinha foco guarda uma chave estavel e recupera o foco no gemeo novo */
      function captureFocusKey() {
        var ae = document.activeElement;
        return ae && ae.dataset && ae.dataset.focusKey ? ae.dataset.focusKey : null;
      }
      function restoreFocusKey(key) {
        if (!key || document.activeElement !== document.body) return;
        var el = document.querySelector('[data-focus-key="' + key + '"]');
        if (el) el.focus({ preventScroll: true });
      }

      /* ============ toast / copiar ============ */
      var toastTimer = null;
      /* o toast e so visual (aria-hidden no HTML): quem anuncia para leitor
         de tela e o sr-announcer, uma vez so. Quando a acao ja anuncia a
         paleta inteira, o toast entra mudo para nao duplicar a leitura. */
      function toast(msg, silent) {
        var t = $("toast"); t.textContent = msg; t.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2200);
        if (!silent) announce(msg);
      }
      function copyText(text, msg) {
        function done() { toast(msg || ("Copiado: " + text)); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () { fallback(); });
        } else fallback();
        function fallback() {
          var ta = document.createElement("textarea");
          ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
          document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); done(); } catch (e) { toast(text); }
          document.body.removeChild(ta);
        }
      }

      /* ============ salvar paleta / compartilhar por link ============ */
      var SAVED_KEY = "matiz.paletas.v1";
      var SAVED_LIMIT = 60;
      /* endereço público do Matiz: é para ele que o link compartilhado aponta */
      var CANONICAL_URL = "https://matiz-cores.vercel.app/";

      function validColors(colors) {
        return Array.isArray(colors) && colors.length === 5 && colors.every(function (c) {
          return typeof c === "string" && /^#?[0-9a-fA-F]{6}$/.test(c.trim());
        });
      }
      function cleanPaletteData(data) {
        if (!data || !validColors(data.colors)) return null;
        var harmony = HARMONIES.some(function (h) { return h.id === data.harmony; }) ? data.harmony : state.harmony;
        return {
          name: typeof data.name === "string" && data.name.trim() ? data.name.trim().slice(0, 60) : null,
          colors: data.colors.map(normHex),
          base: typeof data.base === "string" && isHex(data.base) ? normHex(data.base) : normHex(data.colors[0]),
          harmony: harmony
        };
      }
      function currentPaletteData() {
        return {
          name: state.paletteName,
          colors: state.palette.map(function (p) { return p.hex; }),
          base: state.base,
          harmony: state.harmony
        };
      }
      function applyPaletteData(data) {
        state.palette = data.colors.map(function (hex) { return { hex: hex, locked: false }; });
        state.base = data.base;
        state.harmony = data.harmony;
        state.paletteName = data.name;
        state.bg = data.base;
        state.fg = bestInk(data.base);
      }

      /* --- guardadas neste navegador --- */
      function loadSaved() {
        try {
          var raw = window.localStorage.getItem(SAVED_KEY);
          if (!raw) return [];
          var list = JSON.parse(raw);
          if (!Array.isArray(list)) return [];
          return list.map(function (item) {
            var clean = cleanPaletteData(item);
            if (!clean) return null;
            clean.id = typeof item.id === "string" && /^[A-Za-z0-9_-]+$/.test(item.id) ? item.id : Math.random().toString(36).slice(2);
            if (!clean.name) clean.name = "Paleta sem nome";
            clean.createdAt = typeof item.createdAt === "number" ? item.createdAt : Date.now();
            return clean;
          }).filter(Boolean).slice(0, SAVED_LIMIT);
        } catch (e) { return []; }
      }
      var savedPalettes = loadSaved();
      var pendingDeleteId = null;
      var pendingDeleteTimer = null;
      var savedRenderSig = "";

      function persistSaved() {
        try {
          window.localStorage.setItem(SAVED_KEY, JSON.stringify(savedPalettes));
          return true;
        } catch (e) { return false; }
      }
      function harmonyLabel(id) {
        var h = HARMONIES.filter(function (x) { return x.id === id; })[0];
        return h ? h.label : "";
      }
      function savedDate(ts) {
        try {
          return new Date(ts).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" });
        } catch (e) { return ""; }
      }
      function renderSaved() {
        var current = state.palette.map(function (p) { return p.hex; }).join("-");
        var sig = current + "|" + pendingDeleteId + "|" + savedPalettes.map(function (p) {
          return p.id + p.name + p.colors.join("-");
        }).join("|");
        if (sig === savedRenderSig) return;
        savedRenderSig = sig;
        var focusKey = captureFocusKey();
        var grid = $("saved-grid");
        grid.innerHTML = "";
        $("saved-empty").style.display = savedPalettes.length ? "none" : "";
        savedPalettes.forEach(function (pal) {
          var isCurrent = pal.colors.join("-") === current;
          var card = document.createElement("article");
          card.className = "saved-card" + (isCurrent ? " current" : "");
          card.dataset.id = pal.id;

          var strip = document.createElement("button");
          strip.type = "button";
          strip.className = "saved-strip";
          strip.setAttribute("aria-label", "Abrir a paleta " + pal.name);
          strip.dataset.focusKey = "salva-" + pal.id + "-abrir-faixa";
          strip.title = "Abrir esta paleta";
          pal.colors.forEach(function (hex) {
            var seg = document.createElement("i");
            seg.style.background = hex;
            strip.appendChild(seg);
          });
          strip.addEventListener("click", function () { openSaved(pal.id); });
          card.appendChild(strip);

          var body = document.createElement("div");
          body.className = "saved-body";
          var title = document.createElement("div");
          title.className = "saved-title";
          var h3 = document.createElement("h3");
          h3.textContent = pal.name;
          title.appendChild(h3);
          if (isCurrent) {
            var badge = document.createElement("span");
            badge.className = "saved-current";
            badge.textContent = "atual";
            title.appendChild(badge);
          }
          body.appendChild(title);

          var hexes = document.createElement("div");
          hexes.className = "saved-hexes";
          hexes.textContent = pal.colors.join("  ");
          body.appendChild(hexes);

          var meta = document.createElement("div");
          meta.className = "saved-meta";
          meta.textContent = harmonyLabel(pal.harmony) + " · salva em " + savedDate(pal.createdAt);
          body.appendChild(meta);

          var actions = document.createElement("div");
          actions.className = "saved-actions";
          var openBtn = document.createElement("button");
          openBtn.type = "button"; openBtn.className = "btn small primary"; openBtn.textContent = "Abrir";
          openBtn.dataset.focusKey = "salva-" + pal.id + "-abrir";
          openBtn.addEventListener("click", function () { openSaved(pal.id); });
          var linkBtn = document.createElement("button");
          linkBtn.type = "button"; linkBtn.className = "btn small"; linkBtn.textContent = "Copiar link";
          linkBtn.setAttribute("aria-label", "Copiar o link da paleta " + pal.name);
          linkBtn.dataset.focusKey = "salva-" + pal.id + "-link";
          linkBtn.addEventListener("click", function () { copyPaletteLink(pal); });
          var delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "btn small danger" + (pendingDeleteId === pal.id ? " confirm" : "");
          delBtn.textContent = pendingDeleteId === pal.id ? "Confirmar exclusão" : "Excluir";
          delBtn.setAttribute("aria-label", (pendingDeleteId === pal.id ? "Confirmar a exclusão da paleta " : "Excluir a paleta ") + pal.name);
          delBtn.dataset.focusKey = "salva-" + pal.id + "-excluir";
          delBtn.addEventListener("click", function () { deleteSaved(pal.id); });
          actions.appendChild(openBtn);
          actions.appendChild(linkBtn);
          actions.appendChild(delBtn);
          body.appendChild(actions);
          card.appendChild(body);
          grid.appendChild(card);
        });
        restoreFocusKey(focusKey);
      }
      function openSaved(id) {
        var pal = savedPalettes.filter(function (p) { return p.id === id; })[0];
        if (!pal) return;
        closeEditor(false);
        pushHistory();
        applyPaletteData(pal);
        update();
        document.getElementById("paleta").scrollIntoView({ behavior: scrollBehavior(), block: "start" });
        $("stage").focus({ preventScroll: true });
        toast("Paleta “" + pal.name + "” aberta.", true);
        announcePalette("Paleta “" + pal.name + "” aberta.");
      }
      function deleteSaved(id) {
        var pal = savedPalettes.filter(function (p) { return p.id === id; })[0];
        if (!pal) return;
        if (pendingDeleteId !== id) {
          pendingDeleteId = id;
          clearTimeout(pendingDeleteTimer);
          pendingDeleteTimer = setTimeout(function () {
            pendingDeleteId = null;
            renderSaved();
          }, 4000);
          renderSaved();
          var btn = document.querySelector('.saved-card[data-id="' + id + '"] .btn.danger');
          if (btn) btn.focus();
          return;
        }
        clearTimeout(pendingDeleteTimer);
        pendingDeleteId = null;
        savedPalettes = savedPalettes.filter(function (p) { return p.id !== id; });
        persistSaved();
        renderSaved();
        $("saved-title").focus({ preventScroll: true });
        toast("Paleta “" + pal.name + "” excluída.");
      }
      function flashSaved(id) {
        var card = document.querySelector('.saved-card[data-id="' + id + '"]');
        if (!card) return;
        card.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
        card.classList.add("flash");
        setTimeout(function () { card.classList.remove("flash"); }, 1800);
      }
      /* salvar fecha o painel que tinha o foco e re-renderiza a lista: sem
         isto o foco caia no body. Ele vai para o cartao da paleta, que e
         para onde a tela rola. */
      function focusSaved(id) {
        var btn = document.querySelector('[data-focus-key="salva-' + id + '-abrir"]');
        if (btn) btn.focus({ preventScroll: true });
        else $("btn-save").focus({ preventScroll: true });
      }

      /* --- painel de salvar --- */
      function suggestedName() {
        if (state.paletteName) return state.paletteName;
        var base = colorName(state.base);
        var name = base.charAt(0).toUpperCase() + base.slice(1) + " " + harmonyLabel(state.harmony).toLowerCase();
        var taken = savedPalettes.map(function (p) { return p.name.toLowerCase(); });
        if (taken.indexOf(name.toLowerCase()) === -1) return name;
        for (var n = 2; ; n++) {
          if (taken.indexOf((name + " " + n).toLowerCase()) === -1) return name + " " + n;
        }
      }
      function openSavePanel() {
        var preview = $("save-preview");
        preview.innerHTML = "";
        state.palette.forEach(function (p) {
          var seg = document.createElement("i");
          seg.style.background = p.hex;
          preview.appendChild(seg);
        });
        $("save-name").value = suggestedName();
        $("save-panel").hidden = false;
        $("btn-save").setAttribute("aria-expanded", "true");
        $("save-name").focus();
        $("save-name").select();
      }
      function closeSavePanel(returnFocus) {
        if ($("save-panel").hidden) return;
        $("save-panel").hidden = true;
        $("btn-save").setAttribute("aria-expanded", "false");
        if (returnFocus) $("btn-save").focus({ preventScroll: true });
      }
      $("btn-save").addEventListener("click", function () {
        if ($("save-panel").hidden) openSavePanel();
        else closeSavePanel(true);
      });
      $("btn-save-cancel").addEventListener("click", function () { closeSavePanel(true); });
      $("save-panel").addEventListener("submit", function (e) {
        e.preventDefault();
        var data = currentPaletteData();
        var existing = savedPalettes.filter(function (p) {
          return p.colors.join("-") === data.colors.join("-");
        })[0];
        closeSavePanel(false);
        if (existing) {
          toast("Essa paleta já está salva como “" + existing.name + "”.");
          flashSaved(existing.id);
          focusSaved(existing.id);
          return;
        }
        if (savedPalettes.length >= SAVED_LIMIT) {
          toast("Você já tem " + SAVED_LIMIT + " paletas salvas. Exclua alguma para salvar outra.");
          document.getElementById("salvas").scrollIntoView({ behavior: scrollBehavior() });
          $("saved-title").focus({ preventScroll: true });
          return;
        }
        data.name = $("save-name").value.trim().slice(0, 60) || suggestedName();
        data.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        data.createdAt = Date.now();
        savedPalettes.unshift(data);
        state.paletteName = data.name;
        var persisted = persistSaved();
        renderSaved();
        flashSaved(data.id);
        focusSaved(data.id);
        toast(persisted
          ? "Paleta “" + data.name + "” salva neste navegador."
          : "Paleta “" + data.name + "” salva nesta sessão. Este navegador não permitiu guardar para depois.");
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !$("save-panel").hidden) closeSavePanel(true);
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
          e.preventDefault();
          if ($("save-panel").hidden) openSavePanel();
        }
      });

      /* --- link da paleta: as cores vão no endereço --- */
      function paletteHash(data) {
        var params = new URLSearchParams();
        params.set("paleta", data.colors.map(function (c) { return c.replace("#", ""); }).join("-"));
        params.set("harmonia", data.harmony);
        params.set("base", data.base.replace("#", ""));
        if (data.name) params.set("nome", data.name);
        return "#" + params.toString();
      }
      function paletteFromHash() {
        var hash = window.location.hash.slice(1);
        if (hash.indexOf("paleta=") !== 0) return null;
        var params = new URLSearchParams(hash);
        return cleanPaletteData({
          name: params.get("nome"),
          colors: (params.get("paleta") || "").split("-"),
          base: params.get("base"),
          harmony: params.get("harmonia")
        });
      }
      function copyPaletteLink(data) {
        /* o link sempre aponta para o endereço oficial do Matiz, não importa
           onde a página esteja aberta (Vercel, GitHub Pages ou arquivo local) */
        var link = CANONICAL_URL + paletteHash(data);
        copyText(link, "Link copiado. Quem abrir vê esta paleta.");
      }
      $("btn-share").addEventListener("click", function () {
        var data = currentPaletteData();
        try { window.history.replaceState(null, "", paletteHash(data)); } catch (e) { /* sem permissão: o link copiado continua válido */ }
        copyPaletteLink(data);
      });
      /* se a página foi aberta por um link de paleta, o endereço acompanha
         as mudanças, para copiar da barra de endereço também funcionar */
      function syncPaletteHash() {
        if (window.location.hash.indexOf("#paleta=") !== 0) return;
        try { window.history.replaceState(null, "", paletteHash(currentPaletteData())); } catch (e) { /* ignora */ }
      }
      window.addEventListener("hashchange", function () {
        var data = paletteFromHash();
        if (!data) return;
        if (data.colors.join("-") === state.palette.map(function (p) { return p.hex; }).join("-")) return;
        closeEditor(false);
        pushHistory();
        applyPaletteData(data);
        update();
        toast(data.name ? "Paleta “" + data.name + "” carregada do link." : "Paleta do link carregada.", true);
        announcePalette("Paleta do link carregada.");
      });

      /* ============ render: paleta ============ */
      function renderPalette() {
        var focusKey = captureFocusKey();
        var stage = $("stage");
        stage.innerHTML = "";
        state.palette.forEach(function (item, i) {
          var ink = bestInk(item.hex);
          var col = document.createElement("div");
          col.className = "swatch";
          col.setAttribute("role", "listitem");
          col.style.background = item.hex;
          col.style.setProperty("--swatch", item.hex);
          col.style.setProperty("--swatch-ink", ink);
          col.style.color = ink;
          col.dataset.index = i;
          var copyIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="9" width="11" height="11"></rect><path d="M5 15H4V4h11v1"></path></svg>';
          var editIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20h9"></path><path d="M16.4 3.6a2.1 2.1 0 0 1 3 3L7.5 18.5 3 20l1.5-4.5Z"></path></svg>';
          var lockIcon = item.locked
            ? '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="9"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path><path d="M12 15v2"></path></svg>'
            : '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="9"></rect><path d="M8 11V7a4 4 0 0 1 7.7-1.4"></path><path d="M12 15v2"></path></svg>';
          col.innerHTML =
            '<div class="info">' +
              '<div class="name">' + colorName(item.hex) + "</div>" +
              '<button class="hex" type="button" data-act="copy" data-focus-key="paleta-' + i + '-hex" aria-label="Copiar ' + item.hex + '">' + item.hex + "</button>" +
              '<div class="ratios"><span title="Contraste com texto branco">branco ' + fmtRatio(contrast(item.hex, "#FFFFFF")) + ':1</span>' +
              '<span title="Contraste com texto preto">preto ' + fmtRatio(contrast(item.hex, "#000000")) + ":1</span></div>" +
            "</div>" +
            '<div class="actions">' +
              '<button class="icon-btn" type="button" data-act="copy" data-focus-key="paleta-' + i + '-copiar" aria-label="Copiar ' + item.hex + '" title="Copiar">' + copyIcon + "</button>" +
              '<button class="icon-btn' + (item.locked ? " locked" : "") + '" type="button" data-act="lock" data-focus-key="paleta-' + i + '-travar" aria-pressed="' + item.locked + '" aria-label="' + (item.locked ? "Destravar cor " : "Travar cor ") + item.hex + '" title="' + (item.locked ? "Destravar" : "Travar") + '">' + lockIcon + "</button>" +
              '<button class="icon-btn" type="button" data-act="edit" data-focus-key="paleta-' + i + '-editar" aria-expanded="' + (editingIndex === i) + '" aria-controls="editor" aria-label="Editar cor ' + item.hex + '" title="Editar">' + editIcon + "</button>" +
              '<button class="txt-btn" type="button" data-act="test" data-focus-key="paleta-' + i + '-testar">testar</button>' +
            "</div>";
          stage.appendChild(col);
        });
        if (document.activeElement !== $("base-color")) $("base-color").value = state.base;
        if (document.activeElement !== $("base-hex")) $("base-hex").value = state.base;
        restoreFocusKey(focusKey);
      }

      $("stage").addEventListener("click", function (e) {
        var btn = e.target.closest("[data-act]");
        if (!btn) return;
        var col = e.target.closest(".swatch");
        var i = Number(col.dataset.index);
        var item = state.palette[i];
        if (btn.dataset.act === "copy") copyText(item.hex);
        else if (btn.dataset.act === "edit") openEditor(i);
        else if (btn.dataset.act === "lock") {
          item.locked = !item.locked;
          toast(item.locked ? item.hex + " travada. Ela fica nas próximas paletas." : item.hex + " destravada.");
          renderPalette();
        } else if (btn.dataset.act === "test") {
          closeEditor(false);
          state.bg = item.hex;
          state.fg = bestInk(item.hex);
          renderContrast();
          document.getElementById("contraste").scrollIntoView({ behavior: scrollBehavior(), block: "start" });
          toast("Testando texto sobre " + item.hex);
        }
      });
      /* ============ editor de cor: abre com todas as opções de uma vez ============ */
      function syncEditor() {
        if (editingIndex < 0) return;
        var hex = state.palette[editingIndex].hex;
        var hsl = hexToHsl(hex), rgb = hexToRgb(hex);
        var h = Math.round(hsl.h), s = Math.round(hsl.s), l = Math.round(hsl.l);
        $("editor-preview").style.background = hex;
        $("editor-name").textContent = "· " + colorName(hex);
        $("editor-hex").textContent = hex;
        if (document.activeElement !== $("editor-hex-input")) $("editor-hex-input").value = hex;
        if (document.activeElement !== $("editor-system")) $("editor-system").value = hex;
        $("fmt-hex-val").textContent = hex;
        $("fmt-rgb-val").textContent = "rgb(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ")";
        $("fmt-hsl-val").textContent = "hsl(" + h + ", " + s + "%, " + l + "%)";
        [["h", h], ["s", s], ["l", l], ["r", rgb.r], ["g", rgb.g], ["b", rgb.b]].forEach(function (f) {
          var sl = $("sl-" + f[0]), num = $("num-" + f[0]);
          if (document.activeElement !== sl) sl.value = f[1];
          if (document.activeElement !== num) num.value = f[1];
        });
        $("sl-h").style.setProperty("--track", "linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)");
        $("sl-s").style.setProperty("--track", "linear-gradient(90deg,hsl(" + h + ",0%," + l + "%),hsl(" + h + ",100%," + l + "%))");
        $("sl-l").style.setProperty("--track", "linear-gradient(90deg,#000,hsl(" + h + "," + s + "%,50%),#fff)");
        $("sl-r").style.setProperty("--track", "linear-gradient(90deg,rgb(0," + rgb.g + "," + rgb.b + "),rgb(255," + rgb.g + "," + rgb.b + "))");
        $("sl-g").style.setProperty("--track", "linear-gradient(90deg,rgb(" + rgb.r + ",0," + rgb.b + "),rgb(" + rgb.r + ",255," + rgb.b + "))");
        $("sl-b").style.setProperty("--track", "linear-gradient(90deg,rgb(" + rgb.r + "," + rgb.g + ",0),rgb(" + rgb.r + "," + rgb.g + ",255))");
        var focusKey = captureFocusKey();
        var vars = $("editor-variations");
        vars.innerHTML = "";
        [14, 26, 38, 50, 62, 74, 86].forEach(function (stepL) {
          var vHex = hslToHex(hsl.h, hsl.s, stepL);
          var b = document.createElement("button");
          b.type = "button";
          b.dataset.focusKey = "variacao-" + stepL;
          b.style.background = vHex;
          b.title = vHex;
          b.setAttribute("aria-label", "Usar a variação " + vHex);
          b.setAttribute("aria-pressed", String(vHex === hex));
          b.addEventListener("click", function () { applyEdit(vHex); });
          vars.appendChild(b);
        });
        restoreFocusKey(focusKey);
      }
      function applyEdit(hex) {
        if (editingIndex < 0) return;
        hex = hex.toUpperCase();
        if (hex !== state.palette[editingIndex].hex && !editHistoryPushed) {
          pushHistory();
          editHistoryPushed = true;
        }
        state.palette[editingIndex].hex = hex;
        state.paletteName = null;
        update();
        syncEditor();
      }
      function openEditor(i) {
        if (editingIndex === i && !$("editor").hidden) { closeEditor(true); return; }
        /* só guarda a posição na abertura; trocar de cor com o editor
           aberto mantém o lugar de onde a pessoa veio */
        if ($("editor").hidden) {
          var btn = document.querySelector('.swatch[data-index="' + i + '"] [data-act="edit"]');
          editorReturn = {
            index: i,
            x: window.scrollX,
            y: window.scrollY,
            btnTop: btn ? btn.getBoundingClientRect().top : null
          };
        }
        editingIndex = i;
        editHistoryPushed = false;
        $("editor").hidden = false;
        renderPalette();
        syncEditor();
        $("editor").scrollIntoView({
          behavior: scrollBehavior(),
          block: window.matchMedia("(max-width: 759px)").matches ? "start" : "nearest"
        });
        $("editor").focus({ preventScroll: true });
      }
      function closeEditor(returnFocus) {
        if (editingIndex < 0) return;
        var i = editingIndex;
        var back = editorReturn;
        editorReturn = null;
        editingIndex = -1;
        editHistoryPushed = false;
        $("editor").hidden = true;
        renderPalette();
        if (returnFocus) {
          var btn = document.querySelector('.swatch[data-index="' + i + '"] [data-act="edit"]');
          /* preventScroll: quem manda na rolagem é a volta abaixo,
             não o foco, senão a tela pula para o lápis */
          if (btn) btn.focus({ preventScroll: true });
          if (back) {
            /* volta para o mesmo ponto da tela de antes de abrir: o lápis
               clicado retorna à mesma altura na janela em que estava */
            var anchor = document.querySelector('.swatch[data-index="' + back.index + '"] [data-act="edit"]');
            var top = (anchor && back.btnTop !== null)
              ? anchor.getBoundingClientRect().top + window.scrollY - back.btnTop
              : back.y;
            window.scrollTo({
              left: back.x,
              top: Math.max(0, top),
              behavior: scrollBehavior()
            });
          }
        }
      }
      $("editor-close").addEventListener("click", function () { closeEditor(true); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && editingIndex >= 0) closeEditor(true);
      });

      ["h", "s", "l"].forEach(function (k) {
        var max = k === "h" ? 360 : 100;
        function setHsl(v) {
          if (editingIndex < 0 || isNaN(v)) return;
          var hsl = hexToHsl(state.palette[editingIndex].hex);
          hsl[k] = clamp(v, 0, max);
          applyEdit(hslToHex(hsl.h, hsl.s, hsl.l));
        }
        $("sl-" + k).addEventListener("input", function () { setHsl(Number(this.value)); });
        $("num-" + k).addEventListener("input", function () {
          if (this.value !== "") setHsl(Number(this.value));
        });
        $("num-" + k).addEventListener("change", syncEditor);
      });
      ["r", "g", "b"].forEach(function (k) {
        function setRgb(v) {
          if (editingIndex < 0 || isNaN(v)) return;
          var rgb = hexToRgb(state.palette[editingIndex].hex);
          rgb[k] = clamp(Math.round(v), 0, 255);
          applyEdit(rgbToHex(rgb.r, rgb.g, rgb.b));
        }
        $("sl-" + k).addEventListener("input", function () { setRgb(Number(this.value)); });
        $("num-" + k).addEventListener("input", function () {
          if (this.value !== "") setRgb(Number(this.value));
        });
        $("num-" + k).addEventListener("change", syncEditor);
      });
      $("editor-hex-input").addEventListener("input", function () {
        if (/^#?[0-9a-fA-F]{6}$/.test(this.value.trim())) applyEdit(normHex(this.value));
      });
      $("editor-hex-input").addEventListener("change", function () {
        if (isHex(this.value)) applyEdit(normHex(this.value));
        else { syncEditor(); toast("Código inválido. Use o formato #RRGGBB."); }
      });
      $("fmt-hex").addEventListener("click", function () { copyText($("fmt-hex-val").textContent); });
      $("fmt-rgb").addEventListener("click", function () { copyText($("fmt-rgb-val").textContent); });
      $("fmt-hsl").addEventListener("click", function () { copyText($("fmt-hsl-val").textContent); });
      $("editor-system").addEventListener("input", function () { applyEdit(this.value); });
      if (window.EyeDropper) {
        var dropBtn = $("editor-eyedropper");
        dropBtn.hidden = false;
        dropBtn.addEventListener("click", function () {
          new window.EyeDropper().open().then(function (res) {
            applyEdit(res.sRGBHex);
          }).catch(function () { /* pessoa cancelou o conta-gotas */ });
        });
      }

      /* ============ render: harmonias ============ */
      function renderHarmonies() {
        var focusKey = captureFocusKey();
        var box = $("harmonies");
        box.innerHTML = "";
        HARMONIES.forEach(function (h) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "pill"; b.textContent = h.label;
          b.dataset.focusKey = "harmonia-" + h.id;
          b.setAttribute("aria-pressed", String(state.harmony === h.id));
          b.addEventListener("click", function () {
            if (state.harmony === h.id) return;
            closeEditor(false);
            pushHistory();
            state.harmony = h.id;
            state.paletteName = null;
            applyGenerated();
            update();
            announcePalette("Harmonia " + h.label + ".");
          });
          box.appendChild(b);
        });
        restoreFocusKey(focusKey);
      }

      /* ============ render: contraste ============ */
      var LEVELS = [
        { id: "aa", label: "AA", desc: "Texto comum", min: 4.5 },
        { id: "aa-large", label: "AA grande", desc: "Títulos e texto ≥ 18pt", min: 3 },
        { id: "aaa", label: "AAA", desc: "Texto comum, nível máximo", min: 7 },
        { id: "aaa-large", label: "AAA grande", desc: "Títulos, nível máximo", min: 4.5 }
      ];
      function renderContrast() {
        var focusKey = captureFocusKey();
        var r = contrast(state.fg, state.bg);
        if (document.activeElement !== $("fg-color")) $("fg-color").value = state.fg;
        if (document.activeElement !== $("bg-color")) $("bg-color").value = state.bg;
        if (document.activeElement !== $("fg-hex")) $("fg-hex").value = state.fg;
        if (document.activeElement !== $("bg-hex")) $("bg-hex").value = state.bg;
        $("ratio-num").textContent = fmtRatio(r) + ":1";
        $("ratio-verdict").textContent =
          r >= 7 ? "Passa no AAA." :
          r >= 4.5 ? "Passa no AA." :
          r >= 3 ? "Serve só para texto grande." :
          "Não passa nos critérios.";
        var badges = $("badges");
        badges.innerHTML = "";
        LEVELS.forEach(function (lv) {
          var pass = r >= lv.min;
          var d = document.createElement("div");
          d.className = "badge " + (pass ? "pass" : "fail");
          d.innerHTML = "<div><b>" + lv.label + "</b><small>" + lv.desc + ", mínimo " + String(lv.min).replace(".", ",") + ":1</small></div>" +
            '<span class="status">' + (pass ? "passa" : "não passa") + "</span>";
          badges.appendChild(d);
        });
        var preview = $("preview");
        preview.style.background = state.bg;
        preview.style.color = state.fg;
        var pbtn = $("preview-btn");
        pbtn.style.background = state.fg;
        pbtn.style.color = state.bg;

        var candidates = ["#FFFFFF", "#000000"].concat(state.palette.map(function (p) { return p.hex; }));
        var seen = {}, passing = [];
        candidates.forEach(function (hex) {
          if (seen[hex] || hex === state.bg) return;
          seen[hex] = true;
          var cr = contrast(hex, state.bg);
          if (cr >= 4.5) passing.push({ hex: hex, ratio: cr });
        });
        passing.sort(function (a, b) { return b.ratio - a.ratio; });
        $("suggest-label").textContent = passing.length
          ? "Textos que passam no AA sobre esse fundo. Clique para aplicar:"
          : "Nenhuma cor da paleta passa no AA sobre esse fundo. Use o botão de correção:";
        var chips = $("suggest-chips");
        chips.innerHTML = "";
        passing.slice(0, 6).forEach(function (c) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "chip";
          b.dataset.focusKey = "sugestao-" + c.hex;
          b.innerHTML = '<i style="background:' + c.hex + '"></i>' + c.hex + " · " + fmtRatio(c.ratio) + ":1";
          b.addEventListener("click", function () { state.fg = c.hex; renderContrast(); });
          chips.appendChild(b);
        });
        restoreFocusKey(focusKey);
      }

      function fixContrast(target) {
        if (contrast(state.fg, state.bg) >= target) {
          toast("Já passa: " + fmtRatio(contrast(state.fg, state.bg)) + ":1 (meta " + String(target).replace(".", ",") + ":1).");
          return;
        }
        var hsl = hexToHsl(state.fg);
        function search(dir) {
          for (var l = hsl.l; l >= 0 && l <= 100; l += dir * 0.5) {
            var hex = hslToHex(hsl.h, hsl.s, l);
            if (contrast(hex, state.bg) >= target) return { hex: hex, dist: Math.abs(l - hsl.l) };
          }
          return null;
        }
        var darker = search(-1), lighter = search(1);
        var best = !darker ? lighter : !lighter ? darker : (darker.dist <= lighter.dist ? darker : lighter);
        if (!best) { toast("Não dá para atingir essa meta só mexendo no texto. Troque o fundo."); return; }
        state.fg = best.hex;
        renderContrast();
        toast("Texto ajustado para " + best.hex + ", agora " + fmtRatio(contrast(state.fg, state.bg)) + ":1.");
      }
      $("btn-fix").addEventListener("click", function () { fixContrast(4.5); });
      $("btn-fix-aaa").addEventListener("click", function () { fixContrast(7); });
      $("btn-swap").addEventListener("click", function () {
        var t = state.fg; state.fg = state.bg; state.bg = t; renderContrast();
      });

      function bindPair(colorId, hexId, key) {
        $(colorId).addEventListener("input", function (e) {
          state[key] = e.target.value.toUpperCase(); renderContrast();
        });
        $(hexId).addEventListener("change", function (e) {
          if (isHex(e.target.value)) { state[key] = normHex(e.target.value); renderContrast(); }
          else { e.target.value = state[key]; toast("Código inválido. Use o formato #RRGGBB."); }
        });
      }
      bindPair("fg-color", "fg-hex", "fg");
      bindPair("bg-color", "bg-hex", "bg");

      /* ============ render: matriz ============ */
      function renderMatrix() {
        var focusKey = captureFocusKey();
        var m = $("matrix");
        m.innerHTML = "";
        var corner = document.createElement("div");
        corner.className = "corner"; corner.textContent = "texto ↓ · fundo →";
        m.appendChild(corner);
        state.palette.forEach(function (p) {
          var h = document.createElement("div");
          h.className = "head"; h.style.background = p.hex; h.title = p.hex;
          m.appendChild(h);
        });
        var pairs = 0, passing = 0;
        state.palette.forEach(function (row, ri) {
          var head = document.createElement("div");
          head.className = "head"; head.style.background = row.hex; head.title = row.hex;
          m.appendChild(head);
          state.palette.forEach(function (col, ci) {
            var cell = document.createElement("button");
            cell.type = "button"; cell.className = "cell";
            cell.dataset.focusKey = "matriz-" + ri + "-" + ci;
            if (ri === ci) {
              cell.classList.add("diag"); cell.textContent = "—"; cell.disabled = true;
            } else {
              var r = contrast(row.hex, col.hex);
              pairs++; if (r >= 4.5) passing++;
              cell.style.background = col.hex;
              cell.style.color = row.hex;
              cell.innerHTML = fmtRatio(r) + "<small>" + (r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA GRANDE" : "✕") + "</small>";
              cell.setAttribute("aria-label", "Texto " + row.hex + " sobre fundo " + col.hex + ": " + fmtRatio(r) + " para 1");
              cell.addEventListener("click", function () {
                state.fg = row.hex; state.bg = col.hex; renderContrast();
                document.getElementById("contraste").scrollIntoView({ behavior: scrollBehavior() });
              });
            }
            m.appendChild(cell);
          });
        });
        $("matrix-summary").textContent = passing + " de " + pairs + " pares da paleta passam no AA (4,5:1) para texto comum." +
          (passing === 0 ? " Considere incluir um tom bem claro e um bem escuro." : "");
        restoreFocusKey(focusKey);
      }

      /* ============ render: daltonismo ============ */
      var BLIND = [
        { label: "Protanopia", desc: "sem o vermelho", m: [[.567, .433, 0], [.558, .442, 0], [0, .242, .758]] },
        { label: "Deuteranopia", desc: "sem o verde, a mais comum", m: [[.625, .375, 0], [.7, .3, 0], [0, .3, .7]] },
        { label: "Tritanopia", desc: "sem o azul", m: [[.95, .05, 0], [0, .433, .567], [0, .475, .525]] },
        { label: "Acromatopsia", desc: "só tons de cinza", m: [[.299, .587, .114], [.299, .587, .114], [.299, .587, .114]] }
      ];
      function simulate(hex, m) {
        var c = hexToRgb(hex);
        return rgbToHex(
          m[0][0] * c.r + m[0][1] * c.g + m[0][2] * c.b,
          m[1][0] * c.r + m[1][1] * c.g + m[1][2] * c.b,
          m[2][0] * c.r + m[2][1] * c.g + m[2][2] * c.b
        );
      }
      function rgbDist(a, b) {
        var x = hexToRgb(a), y = hexToRgb(b);
        return Math.sqrt(Math.pow(x.r - y.r, 2) + Math.pow(x.g - y.g, 2) + Math.pow(x.b - y.b, 2));
      }
      function renderBlind() {
        var card = $("blind-card");
        card.innerHTML = '<div class="ctl-label" style="margin-bottom:14px">Simulação de daltonismo</div>';
        var orig = document.createElement("div");
        orig.className = "blind-row";
        orig.innerHTML = '<div class="blabel"><b>Visão típica</b><span>sem simulação</span></div>' +
          '<div class="blind-strip">' + state.palette.map(function (p) { return '<i style="background:' + p.hex + '"></i>'; }).join("") + "</div>";
        card.appendChild(orig);
        BLIND.forEach(function (type) {
          var sim = state.palette.map(function (p) { return simulate(p.hex, type.m); });
          var warnings = [];
          for (var i = 0; i < sim.length; i++) {
            for (var j = i + 1; j < sim.length; j++) {
              if (rgbDist(sim[i], sim[j]) < 42 && rgbDist(state.palette[i].hex, state.palette[j].hex) >= 42) {
                warnings.push((i + 1) + " e " + (j + 1));
              }
            }
          }
          var row = document.createElement("div");
          row.className = "blind-row";
          row.innerHTML = '<div class="blabel"><b>' + type.label + "</b><span>" +
            (warnings.length
              ? '<span class="warn">atenção: as cores ' + warnings.join(", ") + " ficam parecidas</span>"
              : type.desc + " · cores seguem distinguíveis") +
            '</span></div><div class="blind-strip">' +
            sim.map(function (hex) { return '<i style="background:' + hex + '"></i>'; }).join("") + "</div>";
          card.appendChild(row);
        });
      }

      /* ============ render: escala ============ */
      var STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
      var STEP_L = [97, 93, 86, 76, 64, 52, 42, 33, 25, 17, 11];
      function renderScale() {
        var focusKey = captureFocusKey();
        var hsl = hexToHsl(state.base);
        var box = $("scale");
        box.innerHTML = "";
        STEPS.forEach(function (step, i) {
          var sat = hsl.s < 14 ? hsl.s : clamp(hsl.s * (i < 3 ? 0.75 : i > 8 ? 0.85 : 1), 8, 96);
          var hex = hslToHex(hsl.h, sat, STEP_L[i]);
          var b = document.createElement("button");
          b.type = "button";
          b.dataset.focusKey = "tom-" + step;
          b.style.background = hex;
          b.style.color = bestInk(hex);
          b.innerHTML = '<span class="aa">' + (contrast(hex, "#FFFFFF") >= 4.5 ? "AA" : "") + '</span>' +
            '<span class="step">' + step + '</span><span class="shex">' + hex + "</span>";
          b.setAttribute("aria-label", "Copiar tom " + step + ", " + hex);
          b.addEventListener("click", function () { copyText(hex); });
          box.appendChild(b);
        });
        restoreFocusKey(focusKey);
      }

      /* ============ exportar ============ */
      var FORMATS = [
        { id: "css", label: "CSS", file: "matiz-paleta.css" },
        { id: "tailwind", label: "Tailwind", file: "matiz-tailwind.js" },
        { id: "scss", label: "SCSS", file: "matiz-paleta.scss" },
        { id: "json", label: "JSON", file: "matiz-paleta.json" }
      ];
      function exportCode() {
        var hexes = state.palette.map(function (p) { return p.hex; });
        var names = state.palette.map(function (p) { return colorName(p.hex); });
        if (state.exportFmt === "css") {
          return ":root {\n" + hexes.map(function (h, i) {
            return "  --cor-" + (i + 1) + ": " + h + "; /* " + names[i] + " */";
          }).join("\n") + "\n}";
        }
        if (state.exportFmt === "tailwind") {
          return "// tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n        matiz: {\n" +
            hexes.map(function (h, i) { return "          " + (i + 1) + ": '" + h + "', // " + names[i]; }).join("\n") +
            "\n        },\n      },\n    },\n  },\n};";
        }
        if (state.exportFmt === "scss") {
          return hexes.map(function (h, i) { return "$cor-" + (i + 1) + ": " + h + "; // " + names[i]; }).join("\n");
        }
        return JSON.stringify({
          nome: "Paleta Matiz",
          harmonia: state.harmony,
          cores: hexes.map(function (h, i) {
            var c = hexToRgb(h), hsl = hexToHsl(h);
            return {
              nome: names[i], hex: h,
              rgb: "rgb(" + c.r + ", " + c.g + ", " + c.b + ")",
              hsl: "hsl(" + Math.round(hsl.h) + ", " + Math.round(hsl.s) + "%, " + Math.round(hsl.l) + "%)",
              contrasteComBranco: Number(contrast(h, "#FFFFFF").toFixed(2)),
              contrasteComPreto: Number(contrast(h, "#000000").toFixed(2))
            };
          })
        }, null, 2);
      }
      function renderExport() {
        var focusKey = captureFocusKey();
        var tabs = $("export-tabs");
        tabs.innerHTML = "";
        FORMATS.forEach(function (f) {
          var b = document.createElement("button");
          b.type = "button"; b.className = "pill"; b.textContent = f.label;
          b.dataset.focusKey = "exportar-" + f.id;
          b.setAttribute("aria-pressed", String(state.exportFmt === f.id));
          b.addEventListener("click", function () {
            state.exportFmt = f.id; renderExport();
            announce("Código da paleta em " + f.label + " pronto para copiar.");
          });
          tabs.appendChild(b);
        });
        $("export-code").textContent = exportCode();
        restoreFocusKey(focusKey);
      }
      $("btn-copy-code").addEventListener("click", function () {
        copyText(exportCode(), "Código copiado.");
      });
      function download(name, blob) {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
      }
      $("btn-download-code").addEventListener("click", function () {
        var f = FORMATS.filter(function (x) { return x.id === state.exportFmt; })[0];
        download(f.file, new Blob([exportCode() + "\n"], { type: "text/plain;charset=utf-8" }));
        toast("Arquivo " + f.file + " baixado.");
      });
      $("btn-png").addEventListener("click", function () {
        var canvas = document.createElement("canvas");
        canvas.width = 1600; canvas.height = 900;
        var ctx = canvas.getContext("2d");
        var w = canvas.width / state.palette.length;
        state.palette.forEach(function (p, i) {
          ctx.fillStyle = p.hex;
          ctx.fillRect(i * w, 0, w + 1, canvas.height);
          ctx.fillStyle = bestInk(p.hex);
          ctx.font = "600 44px 'IBM Plex Mono', monospace";
          ctx.fillText(p.hex, i * w + 36, canvas.height - 90);
          ctx.font = "italic 500 32px 'IBM Plex Serif', Georgia, serif";
          ctx.fillText(colorName(p.hex), i * w + 36, canvas.height - 140);
        });
        canvas.toBlob(function (blob) {
          download("matiz-paleta.png", blob);
          toast("PNG da paleta baixado.");
        }, "image/png");
      });

      /* ============ imagem -> paleta ============ */
      function extractColors(img) {
        var size = 140;
        var canvas = document.createElement("canvas");
        var scale = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        var data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        var samples = [];
        for (var i = 0; i < data.length; i += 16) {
          if (data[i + 3] < 200) continue;
          samples.push([data[i], data[i + 1], data[i + 2]]);
        }
        if (!samples.length) return [];
        var K = 6;
        var centers = [];
        for (var k = 0; k < K; k++) centers.push(samples[Math.floor((k + 0.5) * samples.length / K)].slice());
        var counts = new Array(K).fill(0);
        for (var iter = 0; iter < 14; iter++) {
          var sums = centers.map(function () { return [0, 0, 0, 0]; });
          samples.forEach(function (px) {
            var best = 0, bestD = Infinity;
            centers.forEach(function (c, ci) {
              var d = Math.pow(px[0] - c[0], 2) + Math.pow(px[1] - c[1], 2) + Math.pow(px[2] - c[2], 2);
              if (d < bestD) { bestD = d; best = ci; }
            });
            sums[best][0] += px[0]; sums[best][1] += px[1]; sums[best][2] += px[2]; sums[best][3]++;
          });
          centers = sums.map(function (s, ci) {
            return s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : centers[ci];
          });
          counts = sums.map(function (s) { return s[3]; });
        }
        var result = centers.map(function (c, ci) {
          return { hex: rgbToHex(c[0], c[1], c[2]), share: counts[ci] / samples.length };
        }).filter(function (r) { return r.share > 0.01; })
          .sort(function (a, b) { return b.share - a.share; });
        var dedup = [];
        result.forEach(function (r) {
          if (!dedup.some(function (d) { return rgbDist(d.hex, r.hex) < 26; })) dedup.push(r);
        });
        return dedup;
      }
      function handleFile(file) {
        if (!file || !/^image\//.test(file.type)) { toast("Isso não parece uma imagem."); return; }
        var url = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function () {
          $("img-preview").src = url;
          state.extracted = extractColors(img);
          var box = $("extracted");
          box.innerHTML = "";
          state.extracted.forEach(function (c) {
            var b = document.createElement("button");
            b.type = "button";
            b.style.background = c.hex;
            b.style.color = bestInk(c.hex);
            b.style.flexGrow = String(Math.max(0.35, c.share * 3));
            b.textContent = c.hex;
            b.setAttribute("aria-label", "Copiar " + c.hex + " (" + Math.round(c.share * 100) + "% da imagem)");
            b.addEventListener("click", function () { copyText(c.hex); });
            box.appendChild(b);
          });
          $("img-result").style.display = "block";
          toast(state.extracted.length + " cores encontradas na imagem.");
        };
        img.onerror = function () { toast("Não consegui ler essa imagem."); };
        img.src = url;
      }
      var drop = $("drop");
      drop.addEventListener("click", function () { $("file").click(); });
      drop.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("file").click(); }
      });
      ["dragover", "dragenter"].forEach(function (ev) {
        drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("over"); });
      });
      ["dragleave", "drop"].forEach(function (ev) {
        drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("over"); });
      });
      drop.addEventListener("drop", function (e) { handleFile(e.dataTransfer.files[0]); });
      $("file").addEventListener("change", function (e) { handleFile(e.target.files[0]); e.target.value = ""; });
      $("btn-apply-img").addEventListener("click", function () {
        if (!state.extracted.length) return;
        closeEditor(false);
        pushHistory();
        var picks = state.extracted.slice(0, 5).map(function (c) { return c.hex; });
        while (picks.length < 5) picks.push(picks[picks.length - 1]);
        state.palette = picks.map(function (hex, i) {
          return { hex: state.palette[i] && state.palette[i].locked ? state.palette[i].hex : hex, locked: !!(state.palette[i] && state.palette[i].locked) };
        });
        state.base = picks[0];
        state.paletteName = null;
        update();
        document.getElementById("paleta").scrollIntoView({ behavior: scrollBehavior() });
        $("stage").focus({ preventScroll: true });
        toast("Paleta da imagem aplicada.", true);
        announcePalette("Paleta da imagem aplicada.");
      });

      /* ============ ações gerais ============ */
      function randomPalette() {
        if (state.palette.every(function (p) { return p.locked; })) {
          toast("Todas as cores estão travadas. Destrave alguma para gerar outra paleta.");
          return;
        }
        closeEditor(false);
        pushHistory();
        state.paletteName = null;
        state.base = hslToHex(Math.random() * 360, 52 + Math.random() * 36, 42 + Math.random() * 18);
        applyGenerated();
        update();
        announcePalette("Nova paleta gerada.");
      }
      $("btn-random").addEventListener("click", randomPalette);
      $("btn-random-top").addEventListener("click", randomPalette);

      /* tecla Espaço desenhada acima da paleta: clicável e afunda com o atalho físico */
      $("space-key").addEventListener("click", randomPalette);
      $("btn-undo").addEventListener("click", function () {
        if (!undoStack.length) return;
        /* desabilitar o botao focado no ultimo passo jogava o foco no body,
           e fechar o editor escondia o controle focado: guarda os dois
           casos para devolver o foco a um vizinho visivel depois */
        var undoHadFocus = document.activeElement === $("btn-undo");
        var editorFocusIndex = editingIndex >= 0 && $("editor").contains(document.activeElement)
          ? editingIndex : -1;
        closeEditor(false);
        var prev = JSON.parse(undoStack.pop());
        state.base = prev.base; state.harmony = prev.harmony; state.palette = prev.palette;
        state.paletteName = null;
        $("btn-undo").disabled = !undoStack.length;
        update();
        if ($("btn-undo").disabled && undoHadFocus) {
          $("btn-png").focus({ preventScroll: true });
        } else if (editorFocusIndex >= 0 && document.activeElement !== document.body
            && $("editor").contains(document.activeElement)) {
          var editBtn = document.querySelector(
            '.swatch[data-index="' + editorFocusIndex + '"] [data-act="edit"]');
          if (editBtn) editBtn.focus({ preventScroll: true });
        }
        toast("Paleta anterior de volta.", true);
        announcePalette("Desfeito.");
      });
      document.addEventListener("keydown", function (e) {
        var tag = (e.target.tagName || "").toLowerCase();
        if (tag === "input" || tag === "textarea" || tag === "select") return;
        if (e.code === "Space") {
          $("space-key").classList.add("pressed");
          if (e.target === document.body) {
            e.preventDefault(); randomPalette();
          }
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
          e.preventDefault(); $("btn-undo").click();
        }
      });
      document.addEventListener("keyup", function (e) {
        if (e.code === "Space") $("space-key").classList.remove("pressed");
      });
      $("base-color").addEventListener("input", function (e) {
        closeEditor(false);
        if (!baseHistoryPushed) {
          pushHistory();
          baseHistoryPushed = true;
        }
        state.paletteName = null;
        state.base = e.target.value.toUpperCase();
        applyGenerated();
        update();
      });
      $("base-color").addEventListener("change", function () {
        baseHistoryPushed = false;
        announcePalette("Cor base " + state.base + ".");
      });
      $("base-hex").addEventListener("change", function (e) {
        if (isHex(e.target.value)) {
          closeEditor(false);
          pushHistory();
          state.paletteName = null;
          state.base = normHex(e.target.value);
          applyGenerated();
          update();
          announcePalette("Cor base " + state.base + ".");
        } else { e.target.value = state.base; toast("Código inválido. Use o formato #RRGGBB."); }
      });

      function update() {
        renderPalette();
        renderHarmonies();
        renderContrast();
        renderMatrix();
        renderBlind();
        renderScale();
        renderExport();
        renderSaved();
        syncPaletteHash();
      }

      /* abrir por um link compartilhado já mostra a paleta do link */
      var linkedPalette = paletteFromHash();
      if (linkedPalette) applyPaletteData(linkedPalette);
      else applyGenerated();
      update();
      if (linkedPalette) {
        toast(linkedPalette.name
          ? "Paleta “" + linkedPalette.name + "” carregada do link."
          : "Paleta do link carregada.");
      }
    