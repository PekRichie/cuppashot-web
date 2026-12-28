/* A visszajelző űrlap mezői: ugyanebből ellenőriz a fogadó, és ebből ír ki az olvasó. */
export const VALASZTAS = {
  hol: { fomenu: "Főmenü, karakterkészítő", torony: "Világítótorony", falu: "Falu, lakók", part: "Part, horgászat", kert: "Kert, állatok", erdo: "Erdő", banya: "Barlang, bánya", merules: "Merülés, romok", otthon: "Otthon, berendezés", felulet: "Táska, menük, térkép", egyeb: "Máshol, több helyen" },
  suly: { apro: "Apróság", zavaro: "Zavaró, de játszható", megakaszt: "Nem lehet tovább játszani" },
  ujra: { mindig: "Mindig előjön", neha: "Néha előjön", egyszer: "Egyszer fordult elő", nemtudom: "Nem próbálta újra" },
  ertekeles: { 1: "1 / 5", 2: "2 / 5", 3: "3 / 5", 4: "4 / 5", 5: "5 / 5" },
  ido: { keves: "Kevesebb mint 1 óra", par: "1–5 óra", sok: "5–20 óra", nagyon: "Több mint 20 óra" },
  eszkoz: { telefon: "Telefon", tablet: "Tablet", mas: "Más" },
};
/** kulcs: [felirat, leghosszabb szöveg vagy "valasztas"] */
export const MEZOK = {
  hiba: { tortent: ["Mi történt?", 3000], elotte: ["Mit csinált előtte?", 2000], vart: ["Mire számított?", 1000], hol: ["Hol?", "valasztas"], suly: ["Mennyire zavaró?", "valasztas"], ujra: ["Előjön újra?", "valasztas"] },
  velemeny: { ertekeles: ["Értékelés", "valasztas"], tetszett: ["Ami tetszett", 3000], nemtetszett: ["Ami nem tetszett", 3000], hianyzik: ["Amit hiányol", 3000], ido: ["Eddig játszott", "valasztas"] },
  kozos: { verzio: ["Verzió", 40], eszkoz: ["Eszköz", "valasztas"], tipus: ["Típus", 80], android: ["Android", 20] },
};
export const KEP_DB = 3, KEP_MERET = 1_100_000;

/** A beküldött adatból csak az ismert mezők maradnak; hibánál { baj }, különben { adat }. */
export function tisztit(be) {
  const fajta = be?.fajta; if (fajta !== "hiba" && fajta !== "velemeny") return { baj: "fajta" };
  const adat = {};
  for (const [k, [, tipus]] of Object.entries({ ...MEZOK[fajta], ...MEZOK.kozos })) {
    const v = typeof be[k] === "string" ? be[k].replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/\r\n?/g, "\n").trim() : ""; if (!v) continue;
    if (tipus === "valasztas") { if (!Object.hasOwn(VALASZTAS[k], v)) return { baj: k }; adat[k] = v; } else { if (v.length > tipus) return { baj: k }; adat[k] = v; }
  }
  if (fajta === "hiba" && !adat.tortent) return { baj: "tortent" };
  if (fajta === "velemeny" && !adat.ertekeles && !adat.tetszett && !adat.nemtetszett && !adat.hianyzik) return { baj: "ures" };
  return { adat: { fajta, nyelv: be.nyelv === "en" ? "en" : "hu", ...adat } };
}
/** Csak valódi JPEG fogadható; a böngésző eleve újrarajzolva, helyadat nélkül küldi. */
export function kepek(be) {
  if (be?.fajta !== "hiba" || be.kepek === undefined) return []; if (!Array.isArray(be.kepek) || be.kepek.length > KEP_DB) return null;
  const ki = be.kepek.map((s) => (typeof s === "string" && s.length < KEP_MERET * 1.4 ? Buffer.from(s, "base64") : Buffer.alloc(0)));
  return ki.every((b) => b.length > 100 && b.length <= KEP_MERET && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ? ki : null;
}
