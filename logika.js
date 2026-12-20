// Czysta logika: bez DOM i bez localStorage, żeby dało się ją testować w Node.
export const DZIEN = 86400000;
export const PROG = 0.6;
const PRZERWY = [2, 5, 12, 30, 60]; // dni do kolejnej powtórki po kolejnych poprawnych odpowiedziach

export function zbudujBaze(json) {
  const dzialy = json.map((d, i) => ({ i, nazwa: d.dzial, funkcja: i < 3 ? 1 : 2, ids: d.pytania.map((p) => `${i + 1}-${p.nr}`) }));
  const pytania = {};
  json.forEach((d, i) => d.pytania.forEach((p) => { pytania[`${i + 1}-${p.nr}`] = { ...p, id: `${i + 1}-${p.nr}`, dzial: i }; }));
  return { dzialy, pytania };
}

export const pustyStan = () => ({ v: 1, q: {}, egzaminy: [], sesja: null, ostatnia: null, motyw: 'auto' });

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
  const d = JSON.parse(tekst);
  if (!d || d.v !== 1 || typeof d.q !== 'object' || !d.q) throw new Error('zły format');
  const liczba = (x) => Number.isFinite(x) && x >= 0;
  const st = pustyStan();
  for (const [id, w] of Object.entries(d.q)) {
    if (Object.hasOwn(pytania, id) && w && [w.s, w.t, w.ok, w.zle].every(liczba)) st.q[id] = { s: w.s, t: w.t, ok: w.ok, zle: w.zle };
  }
  st.egzaminy = (Array.isArray(d.egzaminy) ? d.egzaminy : []).filter((e) => e && liczba(e.ts) && liczba(e.czas) && typeof e.tytul === 'string' && Array.isArray(e.ids) && e.ids.length && e.ids.every((id) => Object.hasOwn(pytania, id)) && e.odp && typeof e.odp === 'object')
    .slice(0, 50).map((e) => ({ ts: e.ts, czas: e.czas, tytul: e.tytul.slice(0, 80), rodzaj: 'egzamin', ids: e.ids, odp: Object.fromEntries(e.ids.filter((id) => 'ABCD'.includes(e.odp[id] || '-')).map((id) => [id, e.odp[id]])) }));
  if (['auto', 'jasny', 'ciemny'].includes(d.motyw)) st.motyw = d.motyw;
  return st;
}
