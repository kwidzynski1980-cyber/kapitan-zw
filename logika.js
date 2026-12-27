// Czysta logika: bez DOM i bez localStorage, żeby dało się ją testować w Node.
export const DZIEN = 86400000;
export const PROG = 0.6;
const PRZERWY = [2, 5, 12, 30, 60]; // dni do kolejnej powtórki po kolejnych poprawnych odpowiedziach

// Dwa zestawy: CMK (urzędowa baza, id "1-5") i dodatkowe z aplikacji Baza Pytań (id "d123").
export function zbudujBaze(cmk, dod, flagi = [], swiatla = []) {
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
  dodaj('flagi', 'Alfabet flagowy', flagi, () => 'Międzynarodowy Kod Sygnałowy', () => '', (d, i, p) => p.id);
  dodaj('swiatla', 'Światła statków', swiatla, () => 'COLREG, prawidła 23–30', () => '', (d, i, p) => p.id);
  return { zestawy, pytania };
}

// Niektóre odpowiedzi w bazie mają wpisane „a) ”; przy zmiennej kolejności myliłoby się to z literą na przycisku.
export const bezLitery = (p, l) => { const t = p.odpowiedzi[l].trimStart(); return t.toLowerCase().startsWith(`${l.toLowerCase()})`) ? t.slice(2).trimStart() : p.odpowiedzi[l]; };
// Kolejność wyświetlania odpowiedzi: litery z klucza ustawione losowo, np. „CADB”. Zapis postępów i klucz zostają przy literach z bazy.
// „A i B są poprawne” wskazuje litery, więc takie pytanie zostaje bez zmian; „żadne z powyższych” zostaje na swoim miejscu.
const LITERY_W_TRESCI = /(?:^|[\s(])[a-c] (?:i|oraz|lub|and|or) (?:pkt )?[b-e](?=$|[\s).,])/i, LITERY_RAZEM = /^[A-E]i[A-E]$/;
const NA_MIEJSCU = /powyższ|(?:of|the) (?:the )?above$|z wymienionych|wszystkie odpowiedzi/i, OBA = /^(?:obie|oba|obydw\S*|both)(?=\s)/i;
export function kolejnosc(p, los = Math.random) {
  const l = Object.keys(p.odpowiedzi), t = (x) => p.odpowiedzi[x].trim();
  // Gdy litery są we wszystkich odpowiedziach, dotyczą listy w treści pytania i kolejność można zmieniać. „Kategorie A i B” to nazwy, nie odpowiedzi.
  const litery = l.filter((x) => (LITERY_W_TRESCI.test(t(x)) || LITERY_RAZEM.test(t(x))) && !/kategori/i.test(t(x)));
  if (litery.length && litery.length < l.length) return l.join('');
  const oba = l.filter((x) => OBA.test(t(x))), stoi = (x) => NA_MIEJSCU.test(t(x)) || (oba.length === 1 && oba[0] === x && x === l.at(-1));
  const ruchome = l.filter((x) => !stoi(x));
  for (let i = ruchome.length - 1; i > 0; i--) { const j = Math.floor(los() * (i + 1)); [ruchome[i], ruchome[j]] = [ruchome[j], ruchome[i]]; }
  return l.map((x) => (stoi(x) ? x : ruchome.shift())).join('');
}

// Inna kolejność niż poprzednio; przy pytaniach, których nie wolno tasować, zostaje ta sama.
export function nowaKolejnosc(p, poprzednia, los = Math.random) {
  let k = kolejnosc(p, los);
  for (let i = 0; k === poprzednia && i < 30; i++) k = kolejnosc(p, los);
  return k;
}

export const pustyStan = (teraz = Date.now()) => ({ v: 1, q: {}, egzaminy: [], sesja: null, ostatnia: null, motyw: 'auto', stat: { czas: 0, odp: 0, od: teraz }, inne: {}, reset: 0 });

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

// Zwraca nowy wpis postępu: s = seria poprawnych, t = termin powtórki (ms), ok/zle = liczniki, u = czas odpowiedzi (do scalania urządzeń).
export function ocen(wpis, dobrze, teraz) {
  const w = wpis || { s: 0, t: 0, ok: 0, zle: 0 };
  if (!dobrze) return { s: 0, t: teraz, ok: w.ok, zle: w.zle + 1, u: teraz };
  const s = w.s + 1;
  return { s, t: teraz + PRZERWY[Math.min(s, PRZERWY.length) - 1] * DZIEN, ok: w.ok + 1, zle: w.zle, u: teraz };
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

// Kopia zapasowa i dane z synchronizacji pochodzą spoza aplikacji, więc przepuszczamy tylko znane pytania i poprawne typy.
const liczba = (x) => Number.isFinite(x) && x >= 0;
const zZnanych = (pytania) => (typeof pytania === 'function' ? pytania : (id) => Object.hasOwn(pytania, id));
function czystyQ(q, znane) {
  const w = {};
  for (const [id, x] of Object.entries(q && typeof q === 'object' ? q : {})) {
    if (znane(id) && x && [x.s, x.t, x.ok, x.zle].every(liczba)) w[id] = { s: x.s, t: x.t, ok: x.ok, zle: x.zle, ...(liczba(x.u) ? { u: x.u } : {}) };
  }
  return w;
}
const czysteEgzaminy = (a, znane) => (Array.isArray(a) ? a : []).filter((e) => e && liczba(e.ts) && liczba(e.czas) && typeof e.tytul === 'string' && Array.isArray(e.ids) && e.ids.length && e.ids.every(znane) && e.odp && typeof e.odp === 'object')
  .slice(0, 50).map((e) => ({ ts: e.ts, czas: e.czas, tytul: e.tytul.slice(0, 80), rodzaj: 'egzamin', ids: e.ids, odp: Object.fromEntries(e.ids.filter((id) => 'ABCD'.includes(e.odp[id] || '-')).map((id) => [id, e.odp[id]])) }));
const czystaStat = (t) => (t && [t.czas, t.odp, t.od].every(liczba) ? { czas: t.czas, odp: t.odp, od: t.od } : null);

export function wczytajKopie(tekst, pytania) {
  const znane = zZnanych(pytania);
  const d = JSON.parse(tekst);
  if (!d || d.v !== 1 || typeof d.q !== 'object' || !d.q) throw new Error('zły format');
  const st = pustyStan();
  st.q = czystyQ(d.q, znane);
  st.egzaminy = czysteEgzaminy(d.egzaminy, znane);
  if (['auto', 'jasny', 'ciemny'].includes(d.motyw)) st.motyw = d.motyw;
  st.stat = czystaStat(d.stat) || { czas: 0, odp: Object.values(st.q).reduce((s, w) => s + w.ok + w.zle, 0), od: Date.now() };
  return st;
}

// ---------- synchronizacja urządzeń ----------
// Dokument w chmurze: postępy wszystkich urządzeń razem, statystyki osobno dla każdego urządzenia (sumują się).
export const dokument = (st, urz) => ({ v: 2, q: st.q, egzaminy: st.egzaminy, stat: { ...(st.inne || {}), [urz]: st.stat }, reset: st.reset || 0 });

// Scala stan tego urządzenia z dokumentem z chmury. Przy pytaniu wygrywa nowsza odpowiedź,
// egzaminy się sumują, a „Usuń wszystkie postępy” (reset) kasuje wszystko sprzed tej chwili na każdym urządzeniu.
export function scal(st, zdalny, urz, pytania, teraz = Date.now()) {
  const znane = zZnanych(pytania);
  const z = zdalny && typeof zdalny === 'object' ? zdalny : {};
  const reset = Math.max(st.reset || 0, liczba(z.reset) ? z.reset : 0);
  const q = {}, zq = czystyQ(z.q, znane), suma = (w) => w.ok + w.zle;
  for (const id of new Set([...Object.keys(st.q), ...Object.keys(zq)])) {
    const a = st.q[id], b = zq[id];
    const w = !a ? b : !b ? a : (b.u || 0) > (a.u || 0) || ((b.u || 0) === (a.u || 0) && suma(b) > suma(a)) ? b : a;
    if ((w.u || 0) > reset || (!reset && !w.u)) q[id] = w;
  }
  const egz = new Map();
  for (const e of [...czysteEgzaminy(z.egzaminy, znane), ...st.egzaminy]) if (e.ts > reset) egz.set(e.ts, e);
  const inne = {};
  const zs = z.stat && typeof z.stat === 'object' ? z.stat : {};
  for (const k of new Set([...Object.keys(st.inne || {}), ...Object.keys(zs)])) {
    if (k === urz || !/^[a-z0-9]{6,24}$/.test(k)) continue;
    const poResecie = (x) => (x && x.od >= reset ? x : null);
    const a = poResecie(czystaStat((st.inne || {})[k])), b = poResecie(czystaStat(zs[k]));
    const w = !a ? b : !b ? a : { czas: Math.max(a.czas, b.czas), odp: Math.max(a.odp, b.odp), od: Math.min(a.od, b.od) };
    if (w) inne[k] = w;
  }
  const moja = czystaStat(zs[urz]);
  let stat = moja && moja.od >= reset && st.stat.od >= reset ? { czas: Math.max(st.stat.czas, moja.czas), odp: Math.max(st.stat.odp, moja.odp), od: Math.min(st.stat.od, moja.od) } : st.stat;
  if (stat.od < reset) stat = moja && moja.od >= reset ? moja : { czas: 0, odp: 0, od: teraz };
  return { ...st, q, egzaminy: [...egz.values()].sort((a, b) => b.ts - a.ts).slice(0, 50), inne, stat, reset };
}

export const sumaStat = (st) => Object.values(st.inne || {}).reduce((s, x) => ({ czas: s.czas + x.czas, odp: s.odp + x.odp, urz: s.urz + 1 }), { czas: st.stat.czas, odp: st.stat.odp, urz: 1 });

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

// ---------- pytania problematyczne ----------
// Pytanie jest problematyczne, gdy po co najmniej 5 odpowiedziach złe stanowią więcej niż 30%. Zostaje też w swoim dziale.
export const PROBLEM_MIN = 5, PROBLEM_PROG = 0.3;
export const procentZlych = (w) => (w && w.ok + w.zle ? w.zle / (w.ok + w.zle) : 0);
export const czyProblem = (w) => !!w && w.ok + w.zle >= PROBLEM_MIN && procentZlych(w) > PROBLEM_PROG;
// Najtrudniejsze najpierw: najwyższy odsetek złych, przy remisie więcej prób.
export const problematyczne = (ids, q) => ids.filter((id) => czyProblem(q[id]))
  .sort((a, b) => procentZlych(q[b]) - procentZlych(q[a]) || (q[b].ok + q[b].zle) - (q[a].ok + q[a].zle));
