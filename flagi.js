// Alfabet flagowy Międzynarodowego Kodu Sygnałowego (MKS): rysunki flag i generator pytań wyboru.
// Flagi są rysowane w SVG (proporcje 3:2), więc nie potrzeba plików graficznych.

const R = '#C8102E', B = '#003DA5', Y = '#FFCD00', K = '#111111', W = '#FFFFFF';
const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const p = (pkt, c) => `<polygon points="${pkt}" fill="${c}"/>`;
const krzyzUkosny = (c) => `<path d="M0 0L60 40M60 0L0 40" stroke="${c}" stroke-width="8"/>`;

const RYSUNKI = {
  A: r(0, 0, 30, 40, W) + p('30,0 60,0 45,20 60,40 30,40', B),
  B: p('0,0 60,0 45,20 60,40 0,40', R),
  C: [B, W, R, W, B].map((c, i) => r(0, i * 8, 60, 8, c)).join(''),
  D: r(0, 0, 60, 40, Y) + r(0, 10, 60, 20, B),
  E: r(0, 0, 60, 20, B) + r(0, 20, 60, 20, R),
  F: r(0, 0, 60, 40, W) + p('30,0 60,20 30,40 0,20', R),
  G: [0, 1, 2, 3, 4, 5].map((i) => r(i * 10, 0, 10, 40, i % 2 ? B : Y)).join(''),
  H: r(0, 0, 30, 40, W) + r(30, 0, 30, 40, R),
  I: r(0, 0, 60, 40, Y) + `<circle cx="30" cy="20" r="10" fill="${K}"/>`,
  J: r(0, 0, 60, 40, B) + r(0, 13.33, 60, 13.34, W),
  K: r(0, 0, 30, 40, Y) + r(30, 0, 30, 40, B),
  L: r(0, 0, 30, 20, Y) + r(30, 0, 30, 20, K) + r(0, 20, 30, 20, K) + r(30, 20, 30, 20, Y),
  M: r(0, 0, 60, 40, B) + krzyzUkosny(W),
  N: Array.from({ length: 16 }, (_, i) => r((i % 4) * 15, Math.floor(i / 4) * 10, 15, 10, (i % 4 + Math.floor(i / 4)) % 2 ? W : B)).join(''),
  O: p('0,0 0,40 60,40', Y) + p('0,0 60,0 60,40', R),
  P: r(0, 0, 60, 40, B) + r(20, 13.33, 20, 13.34, W),
  Q: r(0, 0, 60, 40, Y),
  R: r(0, 0, 60, 40, R) + r(25, 0, 10, 40, Y) + r(0, 15, 60, 10, Y),
  S: r(0, 0, 60, 40, W) + r(20, 13.33, 20, 13.34, B),
  T: r(0, 0, 20, 40, R) + r(20, 0, 20, 40, W) + r(40, 0, 20, 40, B),
  U: r(0, 0, 30, 20, R) + r(30, 0, 30, 20, W) + r(0, 20, 30, 20, W) + r(30, 20, 30, 20, R),
  V: r(0, 0, 60, 40, W) + krzyzUkosny(R),
  W: r(0, 0, 60, 40, B) + r(8, 8, 44, 24, W) + r(18, 15, 24, 10, R),
  X: r(0, 0, 60, 40, W) + r(25, 0, 10, 40, B) + r(0, 15, 60, 10, B),
  // Ukośne pasy żółte i czerwone; wystające końce obcina okno rysunku.
  Y: r(0, 0, 60, 40, Y) + Array.from({ length: 10 }, (_, i) => `<path d="M${i * 14 - 42} 42L${i * 14} 0" stroke="${R}" stroke-width="5"/>`).join(''),
  Z: p('0,0 30,20 0,40', K) + p('0,0 60,0 30,20', Y) + p('60,0 60,40 30,20', B) + p('0,40 60,40 30,20', R),
};

// Znaczenia pojedynczych flag według MKS. Litera R pojedynczo nie ma znaczenia.
export const ZNACZENIA = {
  A: 'Mam nurka pod wodą; trzymajcie się z dala i idźcie powoli',
  B: 'Ładuję, wyładowuję albo przewożę ładunek niebezpieczny',
  C: 'Tak (potwierdzenie)',
  D: 'Trzymajcie się z dala ode mnie; manewruję z trudnością',
  E: 'Zmieniam kurs w prawo',
  F: 'Jestem niezdolny do manewrowania; nawiążcie ze mną łączność',
  G: 'Potrzebuję pilota',
  H: 'Mam pilota na statku',
  I: 'Zmieniam kurs w lewo',
  J: 'Mam pożar i ładunek niebezpieczny na statku; trzymajcie się z dala ode mnie',
  K: 'Chcę nawiązać z wami łączność',
  L: 'Zatrzymajcie natychmiast swój statek',
  M: 'Mój statek jest zatrzymany i nie ma drogi po wodzie',
  N: 'Nie (zaprzeczenie)',
  O: 'Człowiek za burtą',
  P: 'W porcie: wszyscy na statek, statek wkrótce wychodzi w morze',
  Q: 'Mój statek jest zdrowy; proszę o wolną praktykę',
  S: 'Moje maszyny pracują wstecz',
  T: 'Trzymajcie się z dala ode mnie; prowadzę trałowanie w parze',
  U: 'Kierujecie się ku niebezpieczeństwu',
  V: 'Potrzebuję pomocy',
  W: 'Potrzebuję pomocy medycznej',
  X: 'Wstrzymajcie się z zamiarami i obserwujcie moje sygnały',
  Y: 'Wlokę kotwicę',
  Z: 'Potrzebuję holownika',
};

export const LITERY = Object.keys(RYSUNKI);

// Flagi łatwe do pomylenia: w pytaniach „Jaka to flaga?” i „Która flaga…” trafiają do odpowiedzi błędnych w pierwszej kolejności.
const PODOBNE = {
  A: 'BH', B: 'AH', C: 'JE', D: 'JE', E: 'DJ', F: 'VM', G: 'YK', H: 'KT', I: 'QL', J: 'CD', K: 'HE', L: 'UN', M: 'VX',
  N: 'LU', O: 'YZ', P: 'SW', Q: 'IG', R: 'XV', S: 'PW', T: 'HK', U: 'LN', V: 'MX', W: 'PS', X: 'RM', Y: 'OG', Z: 'OL',
};

export function svgFlagi(l, szer = 120, opis = '') {
  const s = Math.round(szer), w = Math.round((szer * 2) / 3);
  return `<svg class="flg" width="${s}" height="${w}" viewBox="0 0 60 40"${opis ? ` role="img" aria-label="${opis}"` : ' aria-hidden="true"'}>${RYSUNKI[l]}<rect x=".25" y=".25" width="59.5" height="39.5" fill="none" stroke="#5E5E5E" stroke-width=".5"/></svg>`;
}

// Stałe ziarno: każde pytanie ma zawsze te same odpowiedzi w tej samej kolejności.
function los(ziarno) {
  let a = [...ziarno].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function tasujZ(tab, rnd) {
  const a = [...tab];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function bledne(l, pula, rnd, podobne) {
  const wybrane = podobne ? tasujZ([...PODOBNE[l]].filter((x) => pula.includes(x)), rnd).slice(0, 2) : [];
  for (const x of tasujZ(pula, rnd)) { if (wybrane.length === 3) break; if (x !== l && !wybrane.includes(x)) wybrane.push(x); }
  return wybrane;
}
function pytanie(id, nr, tresc, l, pula, rnd, podobne, wartosc, extra) {
  const kolej = tasujZ([l, ...bledne(l, pula, rnd, podobne)], rnd), odpowiedzi = {};
  kolej.forEach((x, i) => { odpowiedzi['ABCD'[i]] = wartosc(x); });
  return { id, nr, tresc, odpowiedzi, klucz: 'ABCD'[kolej.indexOf(l)], ...extra };
}

// Trzy działy w formacie bazy pytań: znaczenie flagi, rozpoznanie flagi, flaga do znaczenia.
export function pytaniaFlag() {
  const zZnaczeniem = LITERY.filter((l) => ZNACZENIA[l]);
  return [
    { dzial: 'Co oznacza flaga', pytania: zZnaczeniem.map((l, i) => pytanie(`f1${l}`, i + 1, `Co oznacza flaga „${l}”?`, l, zZnaczeniem, los('z' + l), false, (x) => ZNACZENIA[x], { flaga: l })) },
    { dzial: 'Jaka to flaga', pytania: LITERY.map((l, i) => pytanie(`f2${l}`, i + 1, 'Jaka to flaga?', l, LITERY, los('r' + l), true, (x) => x, { flaga: l })) },
    { dzial: 'Która flaga oznacza…', pytania: zZnaczeniem.map((l, i) => pytanie(`f3${l}`, i + 1, `Która flaga oznacza: „${ZNACZENIA[l]}”?`, l, zZnaczeniem, los('o' + l), true, (x) => x, { odpFlagi: true })) },
  ];
}
