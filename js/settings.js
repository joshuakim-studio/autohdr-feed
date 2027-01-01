/* Credits & Plans (Demo plans) and Settings. Everything stays in this browser; no payment is charged. */
(function () {
  const AH = window.AH, esc = AH.esc, icon = AH.icon;
  const KEY = "ah_settings_v1", USE_KEY = "ah_usage_v1", CLEAR_KEY = "ah_proto_v2";
  const FORMATS = {
    jpg: { mime: "image/jpeg", ext: "jpg", label: "JPG" },
    png: { mime: "image/png", ext: "png", label: "PNG" },
    webp: { mime: "image/webp", ext: "webp", label: "WebP" },
  };
  const DEFAULTS = { format: "jpg", naming: "photo-tool", plan: "Free" };
  const NAMINGS = ["photo-tool", "listing-photo-tool"];

  function load() {
    let raw = {};
    try { raw = JSON.parse(AH.pref(KEY)) || {}; } catch (e) {}
    const s = Object.assign({}, DEFAULTS, raw && typeof raw === "object" ? raw : {});
    if (!FORMATS[s.format]) s.format = DEFAULTS.format;
    if (NAMINGS.indexOf(s.naming) < 0) s.naming = DEFAULTS.naming;
    if (typeof s.plan !== "string" || !s.plan) s.plan = DEFAULTS.plan;
    return s;
  }
  let current = load();
  AH.settings = {
    formats: FORMATS,
    get: () => Object.assign({}, current),
    set(patch) {
      current = Object.assign({}, current, patch);
      if (!FORMATS[current.format]) current.format = DEFAULTS.format;
      if (NAMINGS.indexOf(current.naming) < 0) current.naming = DEFAULTS.naming;
      try { AH.pref(KEY, JSON.stringify(current)); } catch (e) {}
      window.dispatchEvent(new CustomEvent("ah:settings"));
      return Object.assign({}, current);
    },
    // The Workspace Download name, e.g. primary-suite-iris.jpg or 418-coast-hwy-primary-suite-iris.jpg.
    fileName(f, toolTitle, listingName, format, naming) {
      const fmt = FORMATS[format || current.format] || FORMATS.jpg;
      const nm = naming || current.naming;
      const base = String((f && f.name) || "photo").replace(/\.\w+$/, "") || "photo";
      const parts = [];
      if (nm === "listing-photo-tool" && listingName) parts.push(listingName);
      parts.push(base);
      if (toolTitle) parts.push(toolTitle);
      return parts.map((x) => AH.slug(x)).join("-") + "." + fmt.ext;
    },
    // Draws the picture again in the chosen format. Browsers without that encoder fall back to JPG.
    async exportImage(url, format) {
      const fmt = FORMATS[format || current.format] || FORMATS.jpg;
      if (!url) return null;
      let srcUrl = "";
      try {
        const blob = await (await fetch(url)).blob();
        srcUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.src = srcUrl;
        await img.decode();
        if (!img.naturalWidth || !img.naturalHeight) throw new Error("No picture");
        const c = document.createElement("canvas");
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const g = c.getContext("2d");
        const encode = async (mime) => {
          if (mime === "image/jpeg") { g.fillStyle = "#ffffff"; g.fillRect(0, 0, c.width, c.height); }
          g.drawImage(img, 0, 0);
          const out = await new Promise((ok) => c.toBlob(ok, mime, 0.92));
          return out && out.type === mime && out.size ? out : null;
        };
        let mime = fmt.mime, ext = fmt.ext, out = await encode(mime);
        if (!out && mime !== "image/jpeg") { mime = "image/jpeg"; ext = "jpg"; out = await encode(mime); }
        if (out) return { url: URL.createObjectURL(out), ext, mime, fallback: ext !== fmt.ext };
      } catch (e) {
      } finally { if (srcUrl) URL.revokeObjectURL(srcUrl); }
      return { url, ext: "jpg", mime: "image/jpeg", fallback: true };
    },
  };

  // ---------- recent credit use ----------
  function readUsage() {
    try { const a = JSON.parse(AH.pref(USE_KEY)); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  AH.usage = {
    list: () => readUsage(),
    add(text, cost) {
      const item = { text: String(text || "Edit"), cost: Math.max(0, Math.floor(Number(cost) || 0)), at: new Date().toISOString() };
      try { AH.pref(USE_KEY, JSON.stringify([item].concat(readUsage()).slice(0, 6))); } catch (e) {}
      window.dispatchEvent(new CustomEvent("ah:usage"));
    },
  };

  // ---------- demo plans ----------
  const PLANS = {
    monthly: [
      { id: "starter", name: "Starter", label: "Starter (demo)", price: "$0", per: "/mo", credits: 20,
        lines: ["20 demo credits", "Standard HDR & Brighten", "Single photo export"], cta: "Use Starter demo", hot: false },
      { id: "pro", name: "Pro", label: "Pro (demo)", price: "$29", per: "/mo", credits: 120,
        lines: ["120 demo credits", "Full Listing batch + ZIP", "Priority presets & video demo"], cta: "Add +120 demo credits", hot: true },
      { id: "studio", name: "Studio", label: "Studio (demo)", price: "$79", per: "/mo", credits: 400,
        lines: ["400 demo credits", "Multi-shoot library", "Team-ready naming & export"], cta: "Add +400 demo credits", hot: false },
    ],
    payg: [
      { id: "pack25", name: "25 credits", label: "Pay as you go: 25 credits", price: "$9", per: "", credits: 25,
        lines: ["25 demo credits", "Use on any photo tool", "No monthly plan"], cta: "Add +25 demo credits", hot: false },
      { id: "pack100", name: "100 credits", label: "Pay as you go: 100 credits", price: "$29", per: "", credits: 100,
        lines: ["100 demo credits", "Use on any photo tool", "No monthly plan"], cta: "Add +100 demo credits", hot: true },
      { id: "pack300", name: "300 credits", label: "Pay as you go: 300 credits", price: "$69", per: "", credits: 300,
        lines: ["300 demo credits", "Use on any photo tool", "No monthly plan"], cta: "Add +300 demo credits", hot: false },
    ],
  };

  function pricingHTML() {
    return '<p class="pr-sub">Sample pricing for this prototype. No payment is charged.</p>' +
      '<div class="pr-balance">' +
      '<div class="pr-bal"><b id="prBal">' + AH.credits.balance + '</b><span>credits remaining</span>' +
      '<span class="pr-plan">Active demo plan: <b id="prPlan">' + esc(AH.settings.get().plan) + '</b></span></div>' +
      '<button class="btn sm" type="button" id="prReset">Reset to 42</button>' +
      '</div>' +
      '<div class="pr-toggle" role="group" aria-label="Billing">' +
      '<button type="button" data-billing="monthly" aria-pressed="true">Monthly</button>' +
      '<button type="button" data-billing="payg" aria-pressed="false">Pay as you go</button>' +
      '</div>' +
      '<div class="pr-cards" id="prCards"></div>' +
      '<p class="pr-foot">Video tools are free in this demo because the starter kit does not list video credit costs.</p>';
  }

  AH.openPricing = function () {
    const open = document.querySelector("dialog.pricing-dlg");
    if (open) return open;
    const d = AH.dialog("Credits & Plans", pricingHTML(), "pricing-dlg");
    const head = d.querySelector(".sheet-head h2");
    if (head) head.insertAdjacentHTML("afterend", '<span class="pr-badge">Demo plans</span>');
    const cards = d.querySelector("#prCards"), bal = d.querySelector("#prBal"), planEl = d.querySelector("#prPlan");
    let billing = "monthly";
    const planNow = () => AH.settings.get().plan;
    const cardHTML = (p) =>
      '<article class="pr-card' + (p.hot ? " hot" : "") + (planNow() === p.label ? " active" : "") + '" data-card="' + p.id + '">' +
      '<div class="pr-card-head"><h3>' + esc(p.name) + '</h3><span class="pr-demo">Demo</span></div>' +
      '<div class="pr-price"><b>' + esc(p.price) + '</b>' + (p.per ? '<span>' + esc(p.per) + '</span>' : '') + '</div>' +
      '<ul>' + p.lines.map((l) => '<li>' + icon("check", "sm") + '<span>' + esc(l) + '</span></li>').join("") + '</ul>' +
      '<button class="btn' + (p.hot ? " white" : "") + '" type="button" data-plan="' + p.id + '">' + esc(p.cta) + '</button>' +
      '</article>';
    const drawCards = () => { cards.innerHTML = PLANS[billing].map(cardHTML).join(""); };
    const sync = () => {
      bal.textContent = AH.credits.balance;
      planEl.textContent = planNow();
      cards.querySelectorAll(".pr-card").forEach((c) => {
        const p = PLANS[billing].find((x) => x.id === c.dataset.card);
        c.classList.toggle("active", !!p && planNow() === p.label);
      });
    };
    drawCards();
    d.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-billing]");
      if (tab) {
        billing = tab.dataset.billing === "payg" ? "payg" : "monthly";
        d.querySelectorAll("[data-billing]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.billing === billing ? "true" : "false"));
        drawCards();
        return;
      }
      if (e.target.closest("#prReset")) {
        AH.credits.reset();
        AH.toast("Credits reset to 42 (demo)", "refresh");
        return;
      }
      const addBtn = e.target.closest("[data-plan]");
      if (addBtn) {
        const p = PLANS[billing].find((x) => x.id === addBtn.dataset.plan);
        if (!p) return;
        AH.credits.add(p.credits);
        AH.settings.set({ plan: p.label });
        AH.toast("Added +" + p.credits + " demo credits (demo)", "bolt");
      }
    });
    const onState = () => sync();
    window.addEventListener("ah:state", onState);
    window.addEventListener("ah:settings", onState);
    d.addEventListener("close", () => { window.removeEventListener("ah:state", onState); window.removeEventListener("ah:settings", onState); });
    return d;
  };

  // ---------- settings ----------
  function settingsHTML() {
    const st = AH.settings.get();
    const example = (format, naming) => AH.settings.fileName({ name: "primary-suite.jpg" }, "Iris", "418 Coast Hwy", format, naming);
    return '<div class="st-sec">' +
      '<h3>Default export format</h3>' +
      '<p class="st-note">Used by Download in the workspace and My Library.</p>' +
      '<div class="st-seg" role="group" aria-label="Default export format">' +
      Object.keys(FORMATS).map((k) => '<button type="button" data-format="' + k + '" aria-pressed="' + (k === st.format) + '">' + FORMATS[k].label + '</button>').join("") +
      '</div>' +
      '</div>' +
      '<div class="st-sec">' +
      '<h3>File naming</h3>' +
      '<div class="st-opts" role="group" aria-label="File naming">' +
      '<button class="st-opt" type="button" data-naming="photo-tool" aria-pressed="' + (st.naming === "photo-tool") + '"><b>Photo and tool</b><span data-ex="photo-tool">' + esc(example(st.format, "photo-tool")) + '</span></button>' +
      '<button class="st-opt" type="button" data-naming="listing-photo-tool" aria-pressed="' + (st.naming === "listing-photo-tool") + '"><b>Listing, photo and tool</b><span data-ex="listing-photo-tool">' + esc(example(st.format, "listing-photo-tool")) + '</span></button>' +
      '</div>' +
      '<p class="st-preview">Example file name: <b id="stPreview">' + esc(example(st.format, st.naming)) + '</b></p>' +
      '</div>' +
      '<div class="st-sec">' +
      '<h3>Credits &amp; recent usage</h3>' +
      '<div class="st-row"><span>Current balance</span><b id="stBal">' + AH.credits.balance + ' credits</b></div>' +
      '<div class="st-row"><span>Active demo plan</span><b id="stPlan">' + esc(st.plan) + '</b></div>' +
      '<ul class="st-usage" id="stUsage"></ul>' +
      '<button class="btn sm" type="button" id="stReset">Reset credits to 42</button>' +
      '</div>' +
      '<div class="st-sec">' +
      '<h3>Local storage</h3>' +
      '<div class="st-row"><span>Saved photos</span><b id="stSaved"></b></div>' +
      '<p class="st-note">Photos, settings and credits stay in this browser only. Nothing is uploaded.</p>' +
      '<div class="st-clear" id="stClear"><button class="btn sm" type="button" id="stClearBtn">Clear local demo data</button></div>' +
      '</div>';
  }

  async function clearAll() {
    [KEY, USE_KEY, "ah_credits_v1", "ah_library_v1", CLEAR_KEY, "ah_city", "ah_panel_hidden"].forEach((k) => AH.pref(k, null));
    await new Promise((ok) => {
      let done = false;
      const fin = () => { if (!done) { done = true; ok(); } };
      try {
        const rq = indexedDB.deleteDatabase("ah_proto_files");
        rq.onsuccess = rq.onerror = rq.onblocked = fin;
      } catch (e) { fin(); }
      setTimeout(fin, 1500);
    });
    location.reload();
  }

  AH.openSettings = function () {
    const open = document.querySelector("dialog.settings-dlg");
    if (open) return open;
    const d = AH.dialog("Settings", settingsHTML(), "settings-dlg");
    const usage = d.querySelector("#stUsage"), saved = d.querySelector("#stSaved"), clearBox = d.querySelector("#stClear");
    const drawUsage = () => {
      const items = AH.usage.list();
      usage.innerHTML = items.length
        ? items.map((it) => '<li><b>' + esc(it.text) + '</b><span>' + (it.cost ? esc(it.cost + " credits") + " · " : "") + esc(AH.lib.ago(it.at)) + '</span></li>').join("")
        : '<li class="st-empty"><b>No edits in this session yet</b></li>';
    };
    const drawSaved = () => {
      const lim = AH.lib.limits.photos;
      saved.textContent = (lim - AH.lib.room()) + " / " + lim + " photos saved locally";
    };
    const drawAll = () => {
      const st = AH.settings.get();
      const bal = d.querySelector("#stBal"), plan = d.querySelector("#stPlan"), prev = d.querySelector("#stPreview");
      if (bal) bal.textContent = AH.credits.balance + " credits";
      if (plan) plan.textContent = st.plan;
      if (prev) prev.textContent = AH.settings.fileName({ name: "primary-suite.jpg" }, "Iris", "418 Coast Hwy", st.format);
      d.querySelectorAll("[data-format]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.format === st.format ? "true" : "false"));
      d.querySelectorAll("[data-naming]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.naming === st.naming ? "true" : "false"));
      d.querySelectorAll("[data-ex]").forEach((el) => {
        el.textContent = AH.settings.fileName({ name: "primary-suite.jpg" }, "Iris", "418 Coast Hwy", st.format, el.dataset.ex);
      });
      drawUsage();
    };
    const showClearButton = () => {
      clearBox.innerHTML = '<button class="btn sm" type="button" id="stClearBtn">Clear local demo data</button>';
    };
    clearBox.addEventListener("click", (e) => {
      if (e.target.closest("#stClearBtn")) {
        clearBox.innerHTML = '<span class="st-clear-msg">Clear all demo data?</span>' +
          '<button class="btn sm" type="button" data-clear-cancel>Cancel</button>' +
          '<button class="btn sm white" type="button" data-clear-yes>Confirm clear</button>';
        const cancel = clearBox.querySelector("[data-clear-cancel]");
        if (cancel) cancel.focus();
        return;
      }
      if (e.target.closest("[data-clear-cancel]")) { showClearButton(); return; }
      if (e.target.closest("[data-clear-yes]")) { clearAll(); }
    });
    d.addEventListener("click", (e) => {
      const f = e.target.closest("[data-format]");
      if (f) { AH.settings.set({ format: f.dataset.format }); return; }
      const n = e.target.closest("[data-naming]");
      if (n) { AH.settings.set({ naming: n.dataset.naming }); return; }
      if (e.target.closest("#stReset")) {
        AH.credits.reset();
        AH.toast("Credits reset to 42 (demo)", "refresh");
      }
    });
    const onState = () => { if (d.isConnected) { drawAll(); drawSaved(); } };
    const onUsage = () => { if (d.isConnected) drawUsage(); };
    window.addEventListener("ah:state", onState);
    window.addEventListener("ah:settings", onState);
    window.addEventListener("ah:lib", onState);
    window.addEventListener("ah:usage", onUsage);
    d.addEventListener("close", () => {
      window.removeEventListener("ah:state", onState);
      window.removeEventListener("ah:settings", onState);
      window.removeEventListener("ah:lib", onState);
      window.removeEventListener("ah:usage", onUsage);
    });
    drawUsage();
    drawSaved();
    return d;
  };

  // Header avatar menu and footer links open the two dialogs.
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-pricing]")) { e.preventDefault(); AH.openPricing(); return; }
    if (e.target.closest("[data-open-settings]")) { e.preventDefault(); AH.openSettings(); }
  });
})();
