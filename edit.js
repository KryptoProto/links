// The editor for this page. It opens after sign in, and the server checks the sign-in on every load and save.
window.LinksEditor = (() => {
  const CSS = `
.ed { position: relative; z-index: 1; max-width: 580px; margin: 0 auto; padding-bottom: 96px; }
.ed h2 { font-size: 17px; font-weight: 700; margin: 34px 0 12px; }
.ed .who { display: grid; grid-template-columns: 88px 1fr; gap: 16px; align-items: start; }
.ed label, .ed-form label { display: grid; gap: 6px; font-size: 14px; font-weight: 600; }
.ed label + label, .ed-form label + label { margin-top: 14px; }
.ed input[type=text], .ed input[type=url], .ed textarea, .ed-form input[type=text], .ed-form input[type=url] {
  width: 100%; min-height: 46px; padding: 11px 14px; border: 0; border-radius: 12px; background: #fff; color: #2a1340; font: 400 16px/1.4 Inter, sans-serif; }
.ed textarea { resize: vertical; min-height: 74px; display: block; }
.ed :focus-visible, .ed-form :focus-visible, .ed-bar :focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
.ed-pic { display: grid; gap: 8px; justify-items: center; }
.ed-pic img, .ed-pic i { width: 80px; height: 80px; border-radius: 50%; object-fit: cover; background: #8f4fb4; display: block; }
.ed-text { min-height: 44px; border: 0; background: none; color: #fff; font: 600 14px Inter, sans-serif; text-decoration: underline; text-underline-offset: 4px; cursor: pointer; padding: 0 6px; }
.ed li { display: grid; grid-template-columns: 1fr 44px 44px; align-items: center; background: var(--btn); color: var(--btn-text); border-radius: 20px; padding: 6px 6px 6px 8px; }
.ed li.off { background: #8a55a8; }
.ed li .row { display: grid; grid-template-columns: 48px 1fr; gap: 12px; align-items: center; min-height: 56px; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; min-width: 0; border-radius: 14px; }
.ed li img, .ed li i { width: 48px; height: 48px; border-radius: 50%; object-fit: cover; background: #8f4fb4; }
.ed li b { display: block; font-size: 15px; font-weight: 600; overflow-wrap: anywhere; line-height: 1.3; }
.ed li small { display: block; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ed li span { min-width: 0; }
.ed li .move { width: 44px; height: 44px; border: 0; border-radius: 12px; background: none; color: inherit; cursor: pointer; display: grid; place-items: center; }
.ed li .move:disabled { opacity: .25; cursor: default; }
.ed li .move svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.ed .add { width: 100%; min-height: 54px; margin-top: 14px; border: 2px dashed rgba(255,255,255,.65); border-radius: 20px; background: none; color: #fff; font: 600 16px Inter, sans-serif; cursor: pointer; }
.ed-bar { position: fixed; z-index: 9; left: 0; right: 0; bottom: 0; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); background: #4a2272; }
.ed-bar div { max-width: 580px; margin: 0 auto; display: flex; gap: 10px; }
body:has(.ed-bar) .edit-note { bottom: calc(92px + env(safe-area-inset-bottom)); }
.ed-form { max-height: 92svh; overflow-y: auto; }
.ed-form h2 { margin-bottom: 18px; }
.ed-form .ed-pic { grid-template-columns: auto auto 1fr; justify-items: start; align-items: center; margin-top: 16px; }
.ed-form .ed-pic img, .ed-form .ed-pic i { width: 56px; height: 56px; }
.ed-form .tick { display: flex; align-items: center; justify-content: space-between; min-height: 48px; font-size: 15px; font-weight: 500; }
.ed-form .tick + .tick { margin-top: 0; border-top: 1px solid rgba(255,255,255,.18); }
.ed-form .tick input { width: 24px; height: 24px; accent-color: #cb9fdf; }
.ed-form .bad { color: #ffd0e4; font-size: 14px; min-height: 20px; margin: 10px 0 0; opacity: 1; }`;
  const DRAFT = "links-draft";
  const h = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
  const arrow = (d) => { const s = h("span"); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; return s.firstChild; };
  const keep = (v) => { try { v ? sessionStorage.setItem(DRAFT, JSON.stringify(v)) : sessionStorage.removeItem(DRAFT); } catch {} };
  const kept = () => { try { return JSON.parse(sessionStorage.getItem(DRAFT)); } catch { return null; } };
  const face = (src) => (src ? h("img", { src, alt: "" }) : h("i"));

  // Cuts a chosen picture to a small square, so the page stays quick to load.
  const shrink = (file, size) => new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error("picture")); };
    img.onload = () => {
      const c = h("canvas", { width: size, height: size }), g = c.getContext("2d");
      const w = img.naturalWidth, t = img.naturalHeight, s = Math.min(w, t);
      g.fillStyle = "#fff"; g.fillRect(0, 0, size, size);
      g.imageSmoothingQuality = "high";
      g.drawImage(img, (w - s) / 2, (t - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", .86));
    };
    img.src = url;
  });
  function choose(size, done, fail) {
    const input = h("input", { type: "file", accept: "image/*" });
    input.onchange = () => { if (input.files[0]) shrink(input.files[0], size).then(done, fail); };
    input.click();
  }
  function address(v) {
    v = v.trim();
    if (v && !/^[a-z][a-z0-9+.-]*:/i.test(v)) v = "https://" + v;
    try { const u = new URL(v); return u.protocol === "mailto:" || (/^https?:$/.test(u.protocol) && u.hostname.includes(".")) ? u.href : ""; } catch { return ""; }
  }

  let opts, box, bar, P, v, dirty, saving, isOpen = false;
  async function call(path, body) {
    const token = await Gate.token();
    if (!token) throw new Error("signed_out");
    const r = await fetch(opts.server + path, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify(body || {}) });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) { await Gate.signOut(); throw new Error("signed_out"); }
    if (!r.ok) throw new Error(d.error || "server");
    return d;
  }
  const warn = (e) => { if (dirty) e.preventDefault(); };
  function changed() { dirty = true; keep({ page: P, v }); }

  // "Check for updates" in the site menu calls this just before it reloads the page. The editor opens again
  // afterwards with the changes still in it. The browser asks first if they can't all be brought back.
  window.beforeUpdate = () => {
    if (!isOpen) return;
    history.replaceState(null, "", "#edit");
    const draft = kept();
    if (document.querySelector(".ed-form")) dirty = true;
    else if (dirty && draft && JSON.stringify(draft) === JSON.stringify({ page: P, v })) dirty = false;
  };

  async function open(o) {
    opts = o;
    const d = await call("/load"), draft = kept();
    P = d.page; v = d.v; dirty = false;
    let say = "";
    if (draft && draft.v === v) { P = draft.page; dirty = true; say = "Your unsaved changes are back."; } else if (draft) keep(null);
    if (!document.getElementById("ed-css")) document.head.append(h("style", { id: "ed-css", textContent: CSS }));
    isOpen = true;
    opts.main.hidden = opts.button.hidden = true;
    box = h("div", { className: "ed" });
    const save = h("button", { type: "button", className: "btn primary", textContent: "Save", onclick: () => store(save) });
    const stop = h("button", { type: "button", className: "btn", textContent: "Cancel", onclick: () => { if (!saving && (!dirty || confirm("Leave without saving your changes?"))) close(); } });
    bar = h("div", { className: "ed-bar" }, h("div", {}, stop, save));
    document.body.append(box, bar);
    addEventListener("beforeunload", warn);
    paint(); scrollTo(0, 0);
    if (say) flash(say);
  }
  function close() {
    keep(null); dirty = false; isOpen = false;
    removeEventListener("beforeunload", warn);
    box.remove(); bar.remove();
    opts.main.hidden = opts.button.hidden = false;
    opts.note(""); scrollTo(0, 0);
  }
  let timer;
  function flash(text) { clearTimeout(timer); opts.note(text); timer = setTimeout(() => opts.note(""), 4000); }

  const SAYS = {
    conflict: "The page was changed on another device since you opened it. Cancel and tap Edit again to get the latest version.",
    name: "Add your name first.", label: "Every link needs a name.", address: "One of the links has an address that won't work.", picture: "One of the pictures couldn't be saved. Try a different one.",
  };
  async function store(button) {
    if (saving) return;
    saving = true; button.disabled = true; button.textContent = "Saving…"; clearTimeout(timer); opts.note("");
    // The draft stays on this device until the save goes through, so nothing is lost if signing in again leaves the page.
    const had = dirty; keep({ page: P, v }); dirty = false;
    history.replaceState(null, "", "#edit");
    try {
      const d = await call("/save", { page: P, v });
      opts.saved(d.page); close(); flash("Saved. Your page is updated.");
    } catch (e) {
      console.error(e); dirty = had;
      if (e.message === "signed_out") { dirty = false; opts.note("Your sign-in ran out. Your changes are safe. Sign in, come back in this tab and tap Edit.", "Open the dashboard"); }
      else opts.note(SAYS[e.message] || "That didn't save. Check your connection and try again.");
    } finally { history.replaceState(null, "", location.pathname + location.search); saving = false; button.disabled = false; button.textContent = "Save"; }
  }

  function paint() {
    const y = scrollY;
    const pic = h("div", { className: "ed-pic" }, face(P.avatar), h("button", { type: "button", className: "ed-text", textContent: "Change", onclick: () => choose(288, (d) => { P.avatar = d; changed(); paint(); }, () => flash("That picture didn't open. Try another one.")) }));
    pic.lastChild.setAttribute("aria-label", "Change your picture");
    const name = h("input", { type: "text", value: P.name, maxLength: 60, oninput: (e) => { P.name = e.target.value; changed(); } });
    const bio = h("textarea", { value: P.bio, maxLength: 300, rows: 2, oninput: (e) => { P.bio = e.target.value; changed(); } });
    const list = (all, icon) => h("ul", {}, ...all.map((l, i) => {
      const facts = [l.hidden && "Hidden", l.sensitive && "18+ check", l.url.replace(/^https?:\/\/(www\.)?/, "")].filter(Boolean).join(" · ");
      const row = h("button", { type: "button", className: "row", onclick: () => form(all, i, icon) }, icon ? h("i") : face(l.thumb), h("span", {}, h("b", { textContent: l.label }), h("small", { textContent: facts })));
      row.setAttribute("aria-label", "Edit " + l.label);
      if (icon) row.firstChild.style.cssText = "background:#000 center/24px no-repeat url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23fff'%3E%3Cpath d='M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z'/%3E%3C/svg%3E\")";
      const move = (by, word, d) => {
        const b = h("button", { type: "button", className: "move", disabled: !all[i + by], onclick: () => {
          [all[i], all[i + by]] = [all[i + by], all[i]]; changed(); paint();
          const li = box.querySelectorAll(icon ? ".icons li" : ".main li")[i + by], same = li.querySelector(`[data-by="${by}"]`);
          (same.disabled ? li.querySelector(`[data-by="${-by}"]`) : same).focus({ preventScroll: true });
        } }, arrow(d));
        b.dataset.by = by; b.setAttribute("aria-label", `Move ${l.label} ${word}`);
        return b;
      };
      return h("li", { className: l.hidden ? "off" : "" }, row, all.length > 1 && move(-1, "up", "M6 15l6-6 6 6"), all.length > 1 && move(1, "down", "M6 9l6 6 6-6"));
    }));
    const links = list(P.links), icons = list(P.socials, true);
    links.className = "main"; icons.className = "icons";
    box.replaceChildren(h("div", { className: "who" }, pic, h("div", {}, h("label", {}, "Name", name), h("label", {}, "Bio", bio))),
      h("h2", { textContent: "Links" }), links,
      h("button", { type: "button", className: "add", textContent: "Add a link", onclick: () => form(P.links, -1) }),
      P.socials.length ? h("h2", { textContent: "Icon under your bio" }) : "", P.socials.length ? icons : "");
    scrollTo(0, y);
  }

  function form(all, i, icon) {
    const fresh = i < 0, l = fresh ? { label: "", url: "" } : { ...all[i] }, back = document.activeElement;
    const label = h("input", { type: "text", value: l.label, maxLength: 80 });
    const url = h("input", { type: "url", value: l.url, maxLength: 1000, placeholder: "https://", autocapitalize: "none", spellcheck: false });
    const sub = h("input", { type: "text", value: l.sub || "", maxLength: 100 });
    const tick = (on) => h("input", { type: "checkbox", checked: on });
    const adult = tick(!!l.sensitive), show = tick(!l.hidden);
    const bad = h("p", { className: "bad" }); bad.setAttribute("role", "alert");
    const pic = h("div", { className: "ed-pic" });
    const face2 = () => pic.replaceChildren(face(l.thumb),
      h("button", { type: "button", className: "ed-text", textContent: l.thumb ? "Change picture" : "Add a picture", onclick: () => choose(192, (d) => { l.thumb = d; face2(); }, () => { bad.textContent = "That picture didn't open. Try another one."; }) }),
      l.thumb ? h("button", { type: "button", className: "ed-text", textContent: "Remove", onclick: () => { l.thumb = ""; face2(); } }) : "");
    face2();
    const shut = () => { shade.remove(); removeEventListener("keydown", esc); if (back && back.isConnected) back.focus({ preventScroll: true }); };
    const esc = (e) => { if (e.key === "Escape") shut(); };
    const f = h("form", { className: "dialog ed-form", noValidate: true, onsubmit: (e) => {
      e.preventDefault();
      const to = address(url.value);
      if (!label.value.trim()) { bad.textContent = "Give the link a name."; return label.focus(); }
      if (!to) { bad.textContent = "That address doesn't look right. It should look like https://example.com."; return url.focus(); }
      Object.assign(l, { label: label.value.trim(), url: to, sub: sub.value.trim(), sensitive: adult.checked, hidden: !show.checked });
      if (fresh) {
        const used = new Set([...P.links, ...P.socials].map((x) => x.id));
        const word = l.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 28) || "link";
        do l.id = word + "-" + Math.random().toString(36).slice(2, 6); while (used.has(l.id));
        all.push(l);
      } else all[i] = l;
      changed(); shut(); paint();
    } },
      h("h2", { id: "ed-title", textContent: fresh ? "Add a link" : "Edit link" }),
      h("label", {}, "Name", label), h("label", {}, "Address", url),
      icon ? null : h("label", {}, "Small text below the name (optional)", sub), icon ? null : pic,
      h("label", { className: "tick", style: "margin-top:12px" }, "Show on the page", show),
      h("label", { className: "tick" }, "Ask for age first (18+)", adult), bad,
      h("div", { className: "actions" }, h("button", { type: "button", className: "btn", textContent: "Cancel", onclick: shut }), h("button", { className: "btn primary", textContent: fresh ? "Add" : "Done" })),
      fresh || icon ? null : h("button", { type: "button", className: "ed-text", style: "display:block;margin:10px auto 0", textContent: "Delete this link", onclick: () => { if (confirm(`Delete "${l.label}"? You can hide it instead if you might want it back.`)) { all.splice(i, 1); changed(); shut(); paint(); } } }));
    const shade = h("div", { className: "overlay open", onclick: (e) => { if (e.target === shade) shut(); } }, f);
    shade.setAttribute("role", "dialog"); shade.setAttribute("aria-modal", "true"); shade.setAttribute("aria-labelledby", "ed-title");
    document.body.append(shade); addEventListener("keydown", esc);
    (fresh ? label : f.querySelector("h2")).focus({ preventScroll: true });
  }
  return { open, isOpen: () => isOpen };
})();
