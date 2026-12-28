/* Névtelen hibajelentés és vélemény fogadása. Nem ment IP-címet, böngészőadatot vagy bármi mást a kitöltött mezőkön kívül. */
import { put } from "@vercel/blob";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { kepek, tisztit } from "./_mezok.js";

const valasz = (status, o) => Response.json(o, { status, headers: { "Cache-Control": "no-store" } });
/* Túl gyakori küldés ellen: csak a memóriában, futásonként új sóval, óránként törlődik. */
const so = randomBytes(16); let ora = 0, volt = new Map(), osszes = 0;
function sok(request) {
  const most = Math.floor(Date.now() / 3_600_000); if (most !== ora) { ora = most; volt = new Map(); osszes = 0; }
  const k = createHash("sha256").update(so).update((request.headers.get("x-forwarded-for") ?? "").split(",")[0]).digest("base64"), n = (volt.get(k) ?? 0) + 1;
  volt.set(k, n); return n > 15 || ++osszes > 150;
}
const JEL = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function POST(request) {
  const honnan = request.headers.get("origin"); let gazda = ""; try { gazda = honnan ? new URL(honnan).host : ""; } catch { /* üres marad */ }
  if (!gazda || gazda !== request.headers.get("host")) return valasz(403, { baj: "honnan" });
  if (sok(request)) return valasz(429, { baj: "sok" });
  let be; try { const t = await request.text(); if (t.length > 4_400_000) return valasz(413, { baj: "nagy" }); be = JSON.parse(t); } catch { return valasz(400, { baj: "adat" }); }
  const kod = Array.from({ length: 6 }, () => JEL[randomInt(JEL.length)]).join("");
  if (be?.weboldal) return valasz(200, { kod }); // rejtett mező: csak robot tölti ki
  const { adat, baj } = tisztit(be); if (baj) return valasz(400, { baj }); const kep = kepek(be); if (!kep) return valasz(400, { baj: "kepek" });
  const mikor = new Date().toISOString().slice(0, 19), nev = `${mikor.replace(/:/g, "-")}_${adat.fajta}_${kod}`, opt = { access: "private", addRandomSuffix: false };
  try {
    await Promise.all(kep.map((b, i) => put(`kepek/${nev}_${i + 1}.jpg`, b, { ...opt, contentType: "image/jpeg" })));
    await put(`uzenetek/${nev}.json`, JSON.stringify({ kod, mikor: mikor + "Z", ...adat, kepek: kep.length }), { ...opt, contentType: "application/json" });
  } catch (e) { console.error("tárolási hiba:", e?.name); return valasz(502, { baj: "tarolas" }); }
  return valasz(200, { kod });
}
