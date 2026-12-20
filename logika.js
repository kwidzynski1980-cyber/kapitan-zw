// Czysta logika: bez DOM i bez localStorage, żeby dało się ją testować w Node.
export const DZIEN = 86400000;
export const PROG = 0.6;
const PRZERWY = [2, 5, 12, 30, 60]; // dni do kolejnej powtórki po kolejnych poprawnych odpowiedziach

// Dwa zestawy: CMK (urzędowa baza, id "1-5") i dodatkowe z aplikacji Baza Pytań (id "d123").
export function zbudujBaze(cmk, dod) {
  const pytania = {}, zestawy = {};
  const dodaj = (z, nazwa, json, grupa, skrot, id) => {
    const dzialy = json.map((d, i) => {
      const ids = d.pytania.map((p) => { const x = id(d, i, p); pytania[x] = { ...p, id: x, z, dzial: i }; return x; });
      return { z, i, nazwa: d.dzial, grupa: grupa(d, i), skrot: skrot(d), ids };
    });
    zestawy[z] = { z, nazwa, dzialy, grupy: [...new Set(dzialy.map((d) => d.grupa))], ids: dzialy.flatMap((d) => d.ids) };
  };
  dodaj('cmk', 'Pytania CMK', cmk, (d, i) => `Funkcja ${i < 3 ? 1 : 2}`, () => '', (d, i, p) => `${i + 1}-${p.nr}`);
  dodaj('dod', 'Pytania dodatkowe', dod || [], (d) => d.grupa, (d) => d.skrot, (d, i, p) => `d${p.id}`);
  return { zestawy, pytania };
}

export const pustyStan = (teraz = Date.now()) => ({ v: 1, q: {}, egzaminy: [], sesja: null, ostatnia: null, motyw: 'auto', stat: { czas: 0, odp: 0, od: teraz } });

// Starsze zapisy nie miały statystyk: liczbę odpowiedzi da się odtworzyć, czasu nie.
export function uzupelnij(d, teraz) {
  const st = { ...pustyStan(teraz), ...d };
  if (!d.stat) st.stat = { czas: 0, odp: Object.values(st.q).reduce((s, w) => s + w.ok + w.zle, 0), od: teraz };
  return st;
}

export function czasSlownie(ms) {
  const m = Math.floor(ms / 60000), h = Math.floor(m / 60);
  return h ? `${h} godz. ${m % 60} min` : `${m} min`;
}

// Zwraca nowy wpis postępu: s = seria poprawnych, t = termin powtórki (ms), ok/zle = liczniki.
export function ocen(wpis, dobrze, teraz) {
  const w = wpis || { s: 0, t: 0, ok: 0, zle: 0 };
  if (!dobrze) return { s: 0, t: teraz, ok: w.ok, zle: w.zle + 1 };
  const s = w.s + 1;
  return { s, t: teraz + PRZERWY[Math.min(s, PRZERWY.length) - 1] * DZIEN, ok: w.ok + 1, zle: w.zle };
}

export function status(wpis, teraz) {
  if (!wpis) return 'nowe';
  return wpis.s === 0 || wpis.t <= teraz ? 'powtorka' : 'opanowane';
}
export const czyBlad = (wpis) => !!wpis && wpis.s === 0;

export function policz(ids, q, teraz) {
  const r = { opanowane: 0, powtorka: 0, nowe: 0, bledy: 0, razem: ids.length };
  for (const id of ids) { r[status(q[id], teraz)]++; if (czyBlad(q[id])) r.bledy++; }
  return r;
}

export function tasuj(a, los = Math.random) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(los() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

// Nauka bierze najpierw pytania nowe i do powtórki, egzamin losuje z całej puli.
export function wybierz({ ids, q, tryb, ile, losowo, teraz, los = Math.random }) {
  let pula = tryb === 'bledy' ? ids.filter((id) => czyBlad(q[id])) : ids.slice();
  if (losowo || tryb === 'egzamin') pula = tasuj(pula, los);
  if (tryb === 'nauka') {
    const w = (id) => (status(q[id], teraz) === 'opanowane' ? 1 : 0);
    pula = pula.map((id, k) => [id, w(id), k]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((x) => x[0]);
  }
  const wynik = pula.slice(0, ile);
  if (losowo) return wynik;
  const poz = new Map(ids.map((id, k) => [id, k]));
  return wynik.sort((a, b) => poz.get(a) - poz.get(b));
}

export function wynik(ids, odp, pytania) {
  const bledne = ids.filter((id) => odp[id] !== pytania[id].klucz);
  const ok = ids.length - bledne.length;
  return { ok, razem: ids.length, bledne, procent: ids.length ? Math.round((100 * ok) / ids.length) : 0, zaliczony: ids.length > 0 && ok / ids.length >= PROG };
}

export function odmiana(n, jeden, kilka, wiele) {
  if (n === 1) return jeden;
  const d = n % 10, s = n % 100;
  return d >= 2 && d <= 4 && (s < 12 || s > 14) ? kilka : wiele;
}

export function czas(ms) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), z = (x) => String(x).padStart(2, '0');
  return (h ? h + ':' : '') + z(Math.floor((s % 3600) / 60)) + ':' + z(s % 60);
}

// Kopia zapasowa pochodzi z pliku, więc przepuszczamy tylko znane pytania i poprawne typy.
export function wczytajKopie(tekst, pytania) {
  const znane = typeof pytania === 'function' ? pytania : (id) => Object.hasOwn(pytania, id);
  const d = JSON.parse(tekst);
  if (!d || d.v !== 1 || typeof d.q !== 'object' || !d.q) throw new Error('zły format');
  const liczba = (x) => Number.isFinite(x) && x >= 0;
  const st = pustyStan();
  delete st.stat;
  for (const [id, w] of Object.entries(d.q)) {
    if (znane(id) && w && [w.s, w.t, w.ok, w.zle].every(liczba)) st.q[id] = { s: w.s, t: w.t, ok: w.ok, zle: w.zle };
  }
  st.egzaminy = (Array.isArray(d.egzaminy) ? d.egzaminy : []).filter((e) => e && liczba(e.ts) && liczba(e.czas) && typeof e.tytul === 'string' && Array.isArray(e.ids) && e.ids.length && e.ids.every(znane) && e.odp && typeof e.odp === 'object')
    .slice(0, 50).map((e) => ({ ts: e.ts, czas: e.czas, tytul: e.tytul.slice(0, 80), rodzaj: 'egzamin', ids: e.ids, odp: Object.fromEntries(e.ids.filter((id) => 'ABCD'.includes(e.odp[id] || '-')).map((id) => [id, e.odp[id]])) }));
  if (['auto', 'jasny', 'ciemny'].includes(d.motyw)) st.motyw = d.motyw;
  const t = d.stat;
  st.stat = t && [t.czas, t.odp, t.od].every(liczba) ? { czas: t.czas, odp: t.odp, od: t.od } : { czas: 0, odp: Object.values(st.q).reduce((s, w) => s + w.ok + w.zle, 0), od: Date.now() };
  return st;
}

// ---------- szyfrowanie pytań dodatkowych ----------
// Format pliku: "KZW1" + sól (16 B) + IV (12 B) + AES-GCM(gzip(JSON)). Klucz z hasła przez PBKDF2.
const MAGIA = 'KZW1', ITERACJE = 600000;
export const normujHaslo = (h) => h.toUpperCase().replace(/[^0-9A-Z]/g, '');
async function przetworz(dane, strumien) { return new Uint8Array(await new Response(new Blob([dane]).stream().pipeThrough(strumien)).arrayBuffer()); }

export async function kluczZHasla(haslo, sol) {
  const b = await crypto.subtle.importKey('raw', new TextEncoder().encode(normujHaslo(haslo)), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sol, iterations: ITERACJE }, b, 256));
}
export const solPliku = (bufor) => new Uint8Array(bufor, 4, 16);

export async function odszyfruj(bufor, kluczSurowy) {
  const b = new Uint8Array(bufor);
  if (new TextDecoder().decode(b.slice(0, 4)) !== MAGIA) throw new Error('zły plik');
  const k = await crypto.subtle.importKey('raw', kluczSurowy, 'AES-GCM', false, ['decrypt']);
  const gz = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(20, 32) }, k, b.slice(32));
  return JSON.parse(new TextDecoder().decode(await przetworz(gz, new DecompressionStream('gzip'))));
}

// IV wyliczamy z klucza i treści: ta sama treść daje ten sam plik, inna treść zawsze inny IV.
export async function zaszyfruj(obiekt, haslo, sol) {
  const klucz = await kluczZHasla(haslo, sol);
  const gz = await przetworz(new TextEncoder().encode(JSON.stringify(obiekt)), new CompressionStream('gzip'));
  const iv = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([...klucz, ...gz]))).slice(0, 12);
  const k = await crypto.subtle.importKey('raw', klucz, 'AES-GCM', false, ['encrypt']);
  const szyfr = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, gz));
  return new Uint8Array([...new TextEncoder().encode(MAGIA), ...sol, ...iv, ...szyfr]);
}
