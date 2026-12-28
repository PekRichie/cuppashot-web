/* A beérkezett visszajelzések olvasója. Csak a cuppashot-…-projects.vercel.app címeken válaszol, amelyeket a Vercel bejelentkezéshez köt
   (Deployment Protection). A cuppashot.hu és a cuppashot.vercel.app alatt 404, ezek nyilvánosak. A védelmet ne kapcsold ki!
   Biztosítékul az olvasó bejelentkezés nélkül is lekéri saját magát: ha így is eljutna idáig, nem mutat semmit. */
import { del, get, list } from "@vercel/blob";
import { MEZOK, VALASZTAS } from "./_mezok.js";

const FEJ = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff" }, NEV = /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d_(hiba|velemeny)_[A-Z2-9]{6}$/, DB = 30;
const szabad = (r) => /^cuppashot-[a-z0-9-]+-projects\.vercel\.app$/.test(r.headers.get("host") ?? ""), nincs = () => new Response("404", { status: 404, headers: FEJ });
const vedve = new Map();
async function zarva(r) {
  const cim = r.headers.get("host"); if (Date.now() - (vedve.get(cim) ?? 0) < 60_000) return true;
  try { const v = await fetch(`https://${cim}/api/olvaso?ellenor=1`, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(6000) }); if (v.status !== 401 && v.status !== 403 && !(v.status >= 300 && v.status < 400 && (v.headers.get("location") ?? "").startsWith("https://vercel.com/"))) return false; } catch { return false; }
  vedve.set(cim, Date.now()); return true;
}
const nyitva = () => new Response("Az olvasó le van zárva: a Vercel bejelentkezési védelme (Deployment Protection) nincs bekapcsolva ezen a címen.", { status: 503, headers: { ...FEJ, "Content-Type": "text/plain; charset=utf-8" } });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
async function mind() { const ki = []; let cursor; do { const r = await list({ prefix: "uzenetek/", cursor, limit: 1000 }); ki.push(...r.blobs.map((b) => b.pathname.slice(9, -5)).filter((n) => NEV.test(n))); cursor = r.hasMore ? r.cursor : undefined; } while (cursor); return ki.sort().reverse(); }
async function egy(nev) { const r = await get(`uzenetek/${nev}.json`, { access: "private" }); return r?.statusCode === 200 ? { nev, ...(await new Response(r.stream).json()) } : null; }

export async function GET(request) {
  if (!szabad(request)) return nincs(); const q = new URL(request.url, "https://x").searchParams, kep = q.get("kep");
  if (q.has("ellenor")) return new Response(null, { status: 204, headers: FEJ }); if (!(await zarva(request))) return nyitva();
  if (kep) { const m = /^(.+)_[1-3]$/.exec(kep); if (!m || !NEV.test(m[1])) return nincs(); const r = await get(`kepek/${kep}.jpg`, { access: "private" }); return r?.statusCode === 200 ? new Response(r.stream, { headers: { ...FEJ, "Content-Type": "image/jpeg" } }) : nincs(); }
  const fajta = ["hiba", "velemeny"].includes(q.get("fajta")) ? q.get("fajta") : "", nevek = (await mind()).filter((n) => !fajta || n.includes(`_${fajta}_`)), oldal = Math.max(1, Math.floor(Number(q.get("oldal"))) || 1), lapok = Math.max(1, Math.ceil(nevek.length / DB));
  const l = (await Promise.all(nevek.slice((oldal - 1) * DB, oldal * DB).map(egy))).filter(Boolean);
  if (q.get("formatum") === "json") return Response.json({ osszes: nevek.length, oldal, lapok, uzenetek: l }, { headers: FEJ });
  const kartya = (u) => {
    const sorok = Object.entries({ ...MEZOK[u.fajta], ...MEZOK.kozos }).filter(([k]) => u[k]).map(([k, [cim, t]]) => `<dt>${esc(cim)}</dt><dd>${esc(t === "valasztas" ? (VALASZTAS[k][u[k]] ?? u[k]) : u[k])}</dd>`).join("");
    const kepek = Array.from({ length: Math.min(3, Number(u.kepek) || 0) }, (_, i) => `<a href="?kep=${u.nev}_${i + 1}"><img src="?kep=${u.nev}_${i + 1}" alt="${i + 1}. kép" loading="lazy"></a>`).join("");
    return `<article class="${u.fajta}"><h2>${u.fajta === "hiba" ? "Hiba" : "Vélemény"} <code>${esc(u.kod)}</code> <small>${esc(new Date(u.mikor).toLocaleString("hu-HU", { timeZone: "Europe/Budapest" }))} · ${u.nyelv === "en" ? "angol" : "magyar"}</small></h2><dl>${sorok}</dl><div class="k">${kepek}</div><details><summary>Törlés</summary><form method="post"><input type="hidden" name="nev" value="${u.nev}"><button>Igen, végleg törlöm</button></form></details></article>`;
  };
  const lap = (f, o, t, itt) => `<a href="?fajta=${f}&oldal=${o}"${itt ? ' class="itt"' : ""}>${t}</a>`;
  const html = `<!DOCTYPE html><html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Never Island – visszajelzések</title><style>
body{margin:0 auto;max-width:52rem;padding:1.2rem;background:#120b08;color:#eadccf;font:1rem/1.55 system-ui,sans-serif}h1{color:#f7e1cc;font-size:1.6rem}a{color:#ffc4a8}nav{display:flex;flex-wrap:wrap;gap:.6rem;margin:1rem 0}nav a{padding:.5rem .9rem;border:1px solid #4b3a2e;border-radius:99px;text-decoration:none}nav .itt{background:#ffc4a8;color:#2a170c}
article{background:#21150f;border:1px solid #4b3a2e;border-left:4px solid #8fd18b;border-radius:12px;padding:1rem 1.2rem;margin:1rem 0}article.hiba{border-left-color:#e08a6d}h2{margin:0 0 .6rem;font-size:1.1rem;color:#f7e1cc}small{color:#a8968a;font-weight:400}dt{color:#d4a373;font-size:.85rem;margin-top:.6rem}dd{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}.k{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:.8rem}.k img{height:9rem;border-radius:8px;display:block}details{margin-top:.8rem;color:#a8968a}button{margin-top:.5rem;padding:.6rem 1rem;border:0;border-radius:99px;background:#e08a6d;color:#2a170c;font:inherit}
</style></head><body><h1>Never Island – visszajelzések (${nevek.length})</h1><nav>${lap("", 1, "Mind", !fajta)}${lap("hiba", 1, "Hibák", fajta === "hiba")}${lap("velemeny", 1, "Vélemények", fajta === "velemeny")}</nav>${l.map(kartya).join("") || "<p>Még nem érkezett visszajelzés.</p>"}<nav>${oldal > 1 ? lap(fajta, oldal - 1, "Újabbak") : ""}${oldal < lapok ? lap(fajta, oldal + 1, "Régebbiek") : ""}</nav></body></html>`;
  return new Response(html, { headers: { ...FEJ, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" } });
}

export async function POST(request) {
  if (!szabad(request)) return nincs(); let honnan = ""; try { honnan = new URL(request.headers.get("origin") ?? "").host; } catch { /* üres marad */ }
  if (honnan !== request.headers.get("host")) return nincs(); if (!(await zarva(request))) return nyitva(); const nev = String((await request.formData()).get("nev") ?? ""); if (!NEV.test(nev)) return nincs();
  await del([`uzenetek/${nev}.json`, ...[1, 2, 3].map((i) => `kepek/${nev}_${i}.jpg`)]);
  return new Response(null, { status: 303, headers: { ...FEJ, Location: "/api/olvaso" } });
}
