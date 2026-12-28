/* CuppaShot – névtelen visszajelző űrlap (Never Island) */
(() => {
  "use strict";
  const urlap = document.getElementById("visszajelzes"); if (!urlap) return;
  const en = document.documentElement.lang.startsWith("en"), $ = (id) => document.getElementById(id);
  const T = en ? { tortent: "Please write a few words about what happened.", ures: "Please give a rating or write at least one thing.", kep: "This image could not be opened. Try another one, or send it without.", sokkep: "You can attach up to 3 images.", sok: "Too many messages came in at once. Please try again in an hour.", halo: "It could not be sent. Check your connection and try again. Your text is still here.", kuld: "Sending…", torol: (n) => `Remove image ${n}` }
    : { tortent: "Írd le pár szóban, mi történt.", ures: "Adj egy értékelést, vagy írj legalább egy dolgot.", kep: "Ezt a képet nem sikerült megnyitni. Próbálj másikat, vagy küldd el kép nélkül.", sokkep: "Legfeljebb 3 képet csatolhatsz.", sok: "Most túl sok üzenet érkezett. Próbáld újra egy óra múlva.", halo: "Nem sikerült elküldeni. Nézd meg, van-e internet, és próbáld újra. Amit írtál, megmaradt.", kuld: "Küldés…", torol: (n) => `${n}. kép törlése` };
  const baj = $("baj"), gomb = $("kuldes"), felirat = gomb.textContent, lista = $("kepek"), LEG = 3; let kepek = [];
  const szol = (s) => { baj.textContent = s; baj.hidden = !s; };
  const fajta = () => urlap.elements.fajta.value;
  const valt = () => { urlap.querySelectorAll("[data-fajta]").forEach((r) => { r.hidden = r.dataset.fajta !== fajta(); }); szol(""); };
  urlap.querySelectorAll('[name="fajta"]').forEach((r) => r.addEventListener("change", valt)); valt();
  urlap.elements.tortent.addEventListener("input", (e) => e.target.removeAttribute("aria-invalid"));

  /* A játékból nyitva a verziószám a cím # utáni részében jön; ezt a böngésző nem küldi el a szervernek. */
  const ver = /^#v=(\d+(?:\.\d+){1,3})$/.exec(location.hash); if (ver && !urlap.elements.verzio.value) urlap.elements.verzio.value = ver[1];

  /* A képet a böngésző újrarajzolja: kisebb lesz, és a helyadat meg a többi rejtett adat nem kerül bele. */
  const kicsinyit = async (f) => {
    const url = URL.createObjectURL(f);
    try {
      const im = new Image(); im.src = url; await im.decode();
      for (const [oldal, min] of [[1920, .85], [1920, .7], [1600, .6], [1200, .5]]) {
        const a = Math.min(1, oldal / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * a)); c.height = Math.max(1, Math.round(im.naturalHeight * a));
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); const k = c.toDataURL("image/jpeg", min); if (k.length < 1_200_000) return k;
      }
      return null;
    } catch { return null; } finally { URL.revokeObjectURL(url); }
  };
  const rajzol = () => {
    lista.replaceChildren(...kepek.map((k, i) => { const li = document.createElement("li"), im = document.createElement("img"), b = document.createElement("button"); im.src = k; im.alt = ""; b.type = "button"; b.textContent = "×"; b.setAttribute("aria-label", T.torol(i + 1)); b.addEventListener("click", () => { kepek.splice(i, 1); rajzol(); $("m-kepek").focus(); }); li.append(im, b); return li; }));
  };
  $("m-kepek").addEventListener("change", async (e) => {
    const uj = [...e.target.files]; e.target.value = ""; szol(""); gomb.disabled = true;
    for (const f of uj) { if (kepek.length >= LEG) { szol(T.sokkep); break; } const k = await kicsinyit(f); if (k) { kepek.push(k); rajzol(); } else szol(T.kep); }
    gomb.disabled = false;
  });

  urlap.addEventListener("submit", async (e) => {
    e.preventDefault(); if (gomb.disabled) return; szol("");
    const be = { nyelv: en ? "en" : "hu" }; for (const [k, v] of new FormData(urlap)) if (typeof v === "string") be[k] = v.trim();
    if (be.fajta === "hiba" && !be.tortent) { szol(T.tortent); urlap.elements.tortent.setAttribute("aria-invalid", "true"); urlap.elements.tortent.focus(); return; }
    if (be.fajta === "velemeny" && !be.ertekeles && !be.tetszett && !be.nemtetszett && !be.hianyzik) { szol(T.ures); return; }
    if (be.fajta === "hiba") be.kepek = kepek.map((k) => k.slice(k.indexOf(",") + 1));
    gomb.disabled = true; gomb.textContent = T.kuld;
    try {
      const r = await fetch("/api/visszajelzes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(be) });
      if (r.status === 429) szol(T.sok); else if (!r.ok) szol(T.halo); else { $("kod").textContent = (await r.json()).kod; urlap.hidden = true; $("kesz").hidden = false; $("kesz").focus(); $("kesz").scrollIntoView({ block: "center" }); }
    } catch { szol(T.halo); }
    gomb.disabled = false; gomb.textContent = felirat;
  });
  /* Új üzenet: a készülék adatai maradnak, a szöveg és a képek törlődnek. */
  $("ujabb").addEventListener("click", () => {
    urlap.querySelectorAll("[data-fajta] textarea, [data-fajta] select").forEach((m) => { m.value = ""; }); urlap.querySelectorAll('[name="ertekeles"]').forEach((m) => { m.checked = false; });
    kepek = []; rajzol(); valt(); $("kesz").hidden = true; urlap.hidden = false; urlap.elements.fajta[0].focus(); urlap.scrollIntoView({ block: "start" });
  });
})();
