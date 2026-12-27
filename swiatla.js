// Światła i znaki dzienne statków według części C COLREG (prawidła 23–30): opis statków, rysunki SVG i generator pytań.
// Widoki nocne są wyliczane z położenia i sektorów świateł, a nie rysowane ręcznie.

const KOLOR = { w: '#FFF6D8', r: '#FF3B30', g: '#22D36B', y: '#FFC21A' };
export const STRONY = { D: 'od dziobu', L: 'z lewej burty', P: 'z prawej burty', R: 'od rufy' };

// Położenie: poz od -1 (rufa) do 1 (dziób), y na rysunku (mniej = wyżej), lat od -1 (lewa burta) do 1 (prawa burta).
const maszt = (poz, y) => ({ typ: 'maszt', kol: 'w', poz, y });
const dook = (kol, y, poz = 0.1, lat = 0, blysk = false) => ({ typ: 'dook', kol, poz, y, lat, blysk });
const burty = (poz = -0.1, y = 48) => [{ typ: 'burta', kol: 'r', poz, y, lat: -0.25 }, { typ: 'burta', kol: 'g', poz, y, lat: 0.25 }];
const rufa = (y = 45) => ({ typ: 'rufa', kol: 'w', poz: -0.9, y });
const pion = (kolory, y, poz = 0.1, lat = 0) => [...kolory].map((k, i) => dook(k, y + i * 8, poz, lat));
const kotw50 = [dook('w', 26, 0.8), dook('w', 40, -0.8)];
const DUZY = [maszt(0.65, 40), maszt(-0.6, 9), ...burty(-0.55), rufa()]; // 50 m lub więcej: masztowe rufowe wyżej niż dziobowe
const MALY = [maszt(0.1, 24), ...burty(), rufa()];

const MASZTY = 'dwa światła masztowe (rufowe wyżej), burtowe i rufowe';
// pyt: strony, z których pytamy „Co to za statek?”; gl: strona w pytaniu „Które światła pokazuje…”; znak: znaki dzienne z góry na dół.
export const STATKI = [
  { id: 'nap50', grupa: 'O napędzie mechanicznym', praw: '23(a)', nazwa: 'Zwykły statek o napędzie mechanicznym w drodze, długość 50 m lub więcej', sw: DUZY, pyt: 'DLP', gl: 'L', opis: `Pokazuje ${MASZTY}.` },
  { id: 'nap49', grupa: 'O napędzie mechanicznym', praw: '23(a)', nazwa: 'Zwykły statek o napędzie mechanicznym w drodze, długość poniżej 50 m', sw: MALY, pyt: 'DLP', gl: 'P', opis: 'Pokazuje światło masztowe, burtowe i rufowe. Drugie światło masztowe może pokazywać, ale nie musi.' },
  { id: 'nap12', grupa: 'O napędzie mechanicznym', praw: '23(d)', nazwa: 'Statek o napędzie mechanicznym, długość poniżej 12 m', sw: [dook('w', 26, -0.2), ...burty()], opis: 'Zamiast światła masztowego i rufowego może pokazywać jedno białe światło dookólne. Poniżej 7 m i przy prędkości do 7 węzłów wystarczy samo białe dookólne, a burtowe, jeśli to możliwe.' },
  { id: 'podusz', grupa: 'O napędzie mechanicznym', praw: '23(b)', nazwa: 'Poduszkowiec w stanie bezwypornościowym', sw: [...MALY, dook('y', 14, 0.1, 0, true)], pyt: 'LR', gl: 'L', opis: 'Światła jak statek o napędzie mechanicznym i dodatkowo żółte światło błyskowe, widoczne dookoła.' },
  { id: 'wig', grupa: 'O napędzie mechanicznym', praw: '23(c)', nazwa: 'Ekranoplan (WIG) przy starcie, lądowaniu lub w locie tuż nad wodą', sw: [...MALY, dook('r', 14, 0.1, 0, true)], pyt: 'LR', gl: 'P', opis: 'Światła jak statek o napędzie mechanicznym i dodatkowo silne czerwone światło błyskowe, widoczne dookoła.' },

  { id: 'hol', grupa: 'Holowanie i pchanie', praw: '24(a)', nazwa: 'Holownik, długość holu do 200 m', sw: [maszt(0.2, 16), maszt(0.2, 24), ...burty(0.1), rufa(46), { typ: 'rufa', kol: 'y', poz: -0.9, y: 38 }], pyt: 'LPR', gl: 'R', opis: 'Dwa światła masztowe w linii pionowej, burtowe, rufowe, a nad rufowym żółte światło holownicze. Gdy holownik ma 50 m lub więcej, pokazuje też światło masztowe na rufie.' },
  { id: 'hol200', grupa: 'Holowanie i pchanie', praw: '24(a)', nazwa: 'Holownik, długość holu ponad 200 m', sw: [maszt(0.2, 10), maszt(0.2, 18), maszt(0.2, 26), ...burty(0.1), rufa(46), { typ: 'rufa', kol: 'y', poz: -0.9, y: 38 }], pyt: 'DLP', gl: 'D', dzien: 'Holownik lub statek holowany, długość holu ponad 200 m', znak: ['romb'], opis: 'Trzy światła masztowe w linii pionowej, burtowe, rufowe i żółte holownicze nad rufowym. Długość holu liczy się od rufy holownika do końca holu.' },
  { id: 'pchacz', grupa: 'Holowanie i pchanie', praw: '24(c)', nazwa: 'Statek pchający przed sobą lub holujący przy burcie', sw: [maszt(0.2, 16), maszt(0.2, 24), ...burty(0.1), rufa(46)], opis: 'Dwa światła masztowe w linii pionowej, burtowe i rufowe. Nie ma żółtego światła holowniczego: tym różni się od holownika widzianego od rufy.' },
  { id: 'holowany', grupa: 'Holowanie i pchanie', praw: '24(e)', nazwa: 'Statek holowany, długość holu ponad 200 m', sw: [...burty(), rufa()], znak: ['romb'], opis: 'Tylko światła burtowe i rufowe, bez masztowego. W nocy wygląda jak statek żaglowy, więc szukaj świateł holownika. Romb pokazuje, gdy hol ma ponad 200 m.' },
  { id: 'holram', grupa: 'Holowanie i pchanie', praw: '27(c)', nazwa: 'Holownik, który z powodu holu ma mocno ograniczoną możliwość zmiany kursu', sw: [maszt(0.3, 6), maszt(0.3, 13), ...pion('rwr', 21, -0.2, 0.18), ...burty(0.1, 50), rufa(50), { typ: 'rufa', kol: 'y', poz: -0.9, y: 44 }], pyt: 'LPR', gl: 'L', znak: ['kula', 'romb', 'kula'], opis: 'Światła holownika i dodatkowo czerwone, białe, czerwone w linii pionowej, widoczne dookoła. Rysunek dla holu do 200 m.' },

  { id: 'zagiel', grupa: 'Żaglowe', praw: '25(a)', nazwa: 'Statek żaglowy w drodze', sw: [...burty(0.1), rufa()], pyt: 'D', gl: 'D', opis: 'Tylko światła burtowe i rufowe, bez masztowego. Poniżej 20 m można je połączyć w jednej latarni na topie masztu.' },
  { id: 'zagielrg', grupa: 'Żaglowe', praw: '25(c)', nazwa: 'Statek żaglowy z dodatkowymi światłami na topie masztu', sw: [dook('r', 10), dook('g', 18), ...burty(0.1), rufa()], pyt: 'DLPR', gl: 'R', opis: 'Światła burtowe i rufowe, a na topie masztu czerwone nad zielonym, widoczne dookoła. Te dodatkowe światła są nieobowiązkowe.' },
  { id: 'zagsil', grupa: 'Żaglowe', praw: '25(e)', nazwa: 'Statek pod żaglami, który idzie jednocześnie na silniku', sw: MALY, dzien: 'Statek pod żaglami, który idzie jednocześnie na silniku', znak: ['stozekdol'], opis: 'W nocy pokazuje światła statku o napędzie mechanicznym. W dzień stożek wierzchołkiem w dół.' },

  { id: 'traw', grupa: 'Rybackie', praw: '26(b)', nazwa: 'Trawler podczas trałowania, idzie po wodzie', sw: [dook('g', 16), dook('w', 24), ...burty(), rufa()], pyt: 'DLPR', gl: 'L', dzien: 'Statek zajęty połowem', znak: ['stozki'], opis: 'Zielone nad białym, widoczne dookoła, oraz burtowe i rufowe. Od 50 m długości także światło masztowe za zielonym i wyżej.' },
  { id: 'trawstop', grupa: 'Rybackie', praw: '26(b)', nazwa: 'Trawler podczas trałowania, nie posuwa się po wodzie', sw: [dook('g', 16), dook('w', 24)], pyt: 'L', gl: 'L', opis: 'Tylko zielone nad białym. Światła burtowe i rufowe są zgaszone, bo statek nie posuwa się po wodzie.' },
  { id: 'ryb', grupa: 'Rybackie', praw: '26(c)', nazwa: 'Statek zajęty połowem innym niż trałowanie, idzie po wodzie', sw: [dook('r', 16), dook('w', 24), ...burty(), rufa()], pyt: 'DLPR', gl: 'P', opis: 'Czerwone nad białym, widoczne dookoła, oraz burtowe i rufowe. W dzień dwa stożki złączone wierzchołkami, jak trawler.' },
  { id: 'rybsiec', grupa: 'Rybackie', praw: '26(c)', nazwa: 'Statek zajęty połowem innym niż trałowanie, narzędzia wystają ponad 150 m w poziomie, nie posuwa się po wodzie', sw: [dook('r', 16), dook('w', 24), dook('w', 36, 0.45, 0.45)], pyt: 'L', gl: 'L', dzien: 'Statek zajęty połowem innym niż trałowanie, narzędzia wystają ponad 150 m w poziomie', znak: ['stozki', 'stozekgora'], opis: 'Czerwone nad białym i dodatkowe białe światło dookólne w kierunku narzędzi połowowych. W dzień w tym kierunku stożek wierzchołkiem w górę.' },

  { id: 'nuc', grupa: 'Ograniczone w ruchach', praw: '27(a)', nazwa: 'Statek nieodpowiadający za swoje ruchy, nie posuwa się po wodzie', sw: pion('rr', 18), pyt: 'L', gl: 'L', dzien: 'Statek nieodpowiadający za swoje ruchy', znak: ['kula', 'kula'], opis: 'Dwa czerwone światła w linii pionowej, widoczne dookoła. Burtowe i rufowe są zgaszone.' },
  { id: 'nucidz', grupa: 'Ograniczone w ruchach', praw: '27(a)', nazwa: 'Statek nieodpowiadający za swoje ruchy, posuwa się po wodzie', sw: [...pion('rr', 18), ...burty(), rufa()], pyt: 'DLPR', gl: 'D', opis: 'Dwa czerwone światła w linii pionowej oraz burtowe i rufowe. Nie pokazuje świateł masztowych.' },
  { id: 'ram', grupa: 'Ograniczone w ruchach', praw: '27(b)', nazwa: 'Statek o ograniczonej zdolności manewrowej, idzie po wodzie, długość 50 m lub więcej', sw: [...DUZY, ...pion('rwr', 17, 0.1, 0.18)], pyt: 'DLPR', gl: 'L', dzien: 'Statek o ograniczonej zdolności manewrowej', znak: ['kula', 'romb', 'kula'], opis: 'Czerwone, białe, czerwone w linii pionowej, widoczne dookoła. Gdy idzie po wodzie, także masztowe, burtowe i rufowe.' },
  { id: 'ramkot', grupa: 'Ograniczone w ruchach', praw: '27(b)', nazwa: 'Statek o ograniczonej zdolności manewrowej na kotwicy, długość 50 m lub więcej', sw: [...pion('rwr', 10), ...kotw50], pyt: 'L', gl: 'L', opis: 'Czerwone, białe, czerwone w linii pionowej i dodatkowo światła kotwiczne. W dzień kula, romb, kula oraz kula kotwiczna na dziobie.' },
  { id: 'pogl', grupa: 'Ograniczone w ruchach', praw: '27(d)', nazwa: 'Statek zajęty pogłębianiem lub pracami podwodnymi, z przeszkodą przy burcie', sw: [...pion('rwr', 8), ...pion('rr', 34, 0.1, 0.55), ...pion('gg', 34, 0.1, -0.55)], strony: 'DR', pyt: 'DR', gl: 'D', znak: ['pogl'], opis: 'Czerwone, białe, czerwone w linii pionowej. Dwa czerwone wskazują burtę z przeszkodą, dwa zielone burtę, którą można przejść. Na rysunku przeszkoda jest z prawej burty, a statek nie posuwa się po wodzie.' },
  { id: 'nurek', grupa: 'Ograniczone w ruchach', praw: '27(e)', nazwa: 'Mały statek podczas prac nurkowych', sw: pion('rwr', 14), opis: 'Gdy statek jest za mały na pełny zestaw świateł z prawidła 27(d), pokazuje czerwone, białe, czerwone w linii pionowej. W dzień sztywną flagę „A” o wysokości co najmniej 1 m.' },
  { id: 'miny', grupa: 'Ograniczone w ruchach', praw: '27(f)', nazwa: 'Statek podczas usuwania min, długość poniżej 50 m', sw: [dook('g', 18, 0.3), dook('g', 25, 0.3, -0.45), dook('g', 25, 0.3, 0.45), maszt(0.3, 10), ...burty(), rufa()], strony: 'DR', pyt: 'DR', gl: 'D', dzien: 'Statek podczas usuwania min', znak: ['trojkat'], opis: 'Światła statku o napędzie mechanicznym i trzy zielone dookólne: jedno przy topie masztu, po jednym na końcach rei. Nie zbliżaj się na mniej niż 1000 m.' },
  { id: 'zan', grupa: 'Ograniczone w ruchach', praw: '28', nazwa: 'Statek ograniczony swoim zanurzeniem, długość 50 m lub więcej', sw: [...DUZY, ...pion('rrr', 17, 0.1, 0.18)], pyt: 'DLPR', gl: 'P', dzien: 'Statek ograniczony swoim zanurzeniem', znak: ['walec'], opis: 'Światła statku o napędzie mechanicznym i dodatkowo trzy czerwone w linii pionowej, widoczne dookoła.' },

  { id: 'pilot', grupa: 'Pilotowe', praw: '29(a)', nazwa: 'Statek pilotowy pełniący służbę, w drodze', sw: [dook('w', 14), dook('r', 22), ...burty(), rufa()], pyt: 'DLPR', gl: 'D', opis: 'Białe nad czerwonym na topie masztu, widoczne dookoła, oraz burtowe i rufowe.' },
  { id: 'pilotkot', grupa: 'Pilotowe', praw: '29(a)', nazwa: 'Statek pilotowy pełniący służbę, na kotwicy, długość 50 m lub więcej', sw: [dook('w', 10), dook('r', 18), ...kotw50], pyt: 'L', gl: 'L', opis: 'Białe nad czerwonym i dodatkowo światła kotwiczne. Bez świateł burtowych i rufowego.' },

  { id: 'kot50', grupa: 'Na kotwicy i na mieliźnie', praw: '30(a)', nazwa: 'Statek na kotwicy, długość 50 m lub więcej', sw: kotw50, pyt: 'L', gl: 'L', dzien: 'Statek na kotwicy', znak: ['kula'], opis: 'Białe światło dookólne na dziobie i drugie, niżej, przy rufie. Od 100 m długości musi też oświetlać pokłady.' },
  { id: 'kot49', grupa: 'Na kotwicy i na mieliźnie', praw: '30(b)', nazwa: 'Statek na kotwicy, długość poniżej 50 m', sw: [dook('w', 26, 0.4)], opis: 'Może pokazywać jedno białe światło dookólne zamiast dwóch. W dzień jedna kula na dziobie.' },
  { id: 'miel', grupa: 'Na kotwicy i na mieliźnie', praw: '30(d)', nazwa: 'Statek na mieliźnie, długość 50 m lub więcej', sw: [...pion('rr', 14), ...kotw50], pyt: 'L', gl: 'L', dzien: 'Statek na mieliźnie', znak: ['kula', 'kula', 'kula'], opis: 'Światła kotwiczne i dodatkowo dwa czerwone w linii pionowej, widoczne dookoła.' },
];
export const statek = (id) => STATKI.find((s) => s.id === id);
export const stronyStatku = (s) => [...(s.strony || (s.sw.every((x) => x.typ === 'dook') ? 'L' : 'DLPR'))];
// Statek tylko ze światłami dookólnymi nie pokazuje, z której strony go widać, więc strony nie podpisujemy jako cechy.
export const tylkoDookolne = (s) => s.sw.every((x) => x.typ === 'dook');

// Rysunki z „Navigation Rules” US Coast Guard (wydanie z 2014 r., domena publiczna) w swiatla/{id}.webp. WIG nie ma rysunku.
export const BEZ_RYSUNKU = ['wig'];
const KROTSZY = 'Na rysunku statek krótszy niż 50 m.';
export const UWAGA_RYSUNKU = { ram: KROTSZY, ramkot: KROTSZY, pilotkot: KROTSZY, ryb: 'Stożek na dole rysunku dotyczy narzędzi wystających ponad 150 m.' };

// Światła widoczne z danej strony. Masztowe i burtowe świecą do przodu, rufowe i holownicze do tyłu, dookólne wszędzie.
export function widok(s, str) {
  const widac = (l) => l.typ === 'dook' || (l.typ === 'maszt' && str !== 'R') || (l.typ === 'rufa' && str === 'R')
    || (l.typ === 'burta' && (str === 'D' || (str === 'L' && l.kol === 'r') || (str === 'P' && l.kol === 'g')));
  // Patrząc od dziobu, prawą burtę statku widzimy po swojej lewej stronie; z lewej burty dziób jest po lewej.
  const x = (l) => Math.round(60 + (str === 'L' ? -40 * l.poz : str === 'P' ? 40 * l.poz : (str === 'D' ? -40 : 40) * (l.lat || 0)));
  return s.sw.filter(widac).map((l) => ({ x: x(l), y: l.y, kol: l.kol, blysk: !!l.blysk })).sort((a, b) => a.y - b.y || a.x - b.x);
}
// Czy dwa widoki mogą się pomylić: ta sama kolejność kolorów z góry na dół i podobne ustawienie w poziomie.
export const podobne = (a, b) => a.length === b.length && a.every((l, i) => l.kol === b[i].kol && l.blysk === b[i].blysk && Math.abs((l.x - a[0].x) - (b[i].x - b[0].x)) < 10);

export function svgNoc(swiatla, szer = 300, opis = '') {
  return `<svg class="noc" width="${szer}" height="${Math.round((szer * 70) / 120)}" viewBox="0 0 120 70"${opis ? ` role="img" aria-label="${opis}"` : ' aria-hidden="true"'}><rect width="120" height="58" fill="#060D16"/><rect y="58" width="120" height="12" fill="#0B1A28"/>${swiatla.map((l) => {
    const c = KOLOR[l.kol];
    return `<g${l.blysk ? ' class="blysk"' : ''}><circle cx="${l.x}" cy="${l.y}" r="4.4" fill="${c}" opacity=".22"/><circle cx="${l.x}" cy="${l.y}" r="2.2" fill="${c}"/><rect x="${l.x - 0.8}" y="60" width="1.6" height="6" fill="${c}" opacity=".25"/></g>${l.blysk ? `<circle cx="${l.x}" cy="${l.y}" r="6" fill="none" stroke="${c}" stroke-width=".7" stroke-dasharray="2 1.6"/>` : ''}`;
  }).join('')}</svg>`;
}

// ---------- znaki dzienne ----------
const kula = (x, y) => `<circle cx="${x}" cy="${y}" r="7"/>`, romb = (x, y) => `<path d="M${x} ${y - 9}l7 9-7 9-7-9z"/>`;
const KSZTALT = {
  kula, romb,
  walec: (x, y) => `<rect x="${x - 7}" y="${y - 13}" width="14" height="26"/>`,
  stozki: (x, y) => `<path d="M${x - 7} ${y - 13}h14L${x} ${y}l7 13h-14L${x} ${y}z"/>`,
  stozekdol: (x, y) => `<path d="M${x - 8} ${y - 8}h16l-8 16z"/>`,
  stozekgora: (x, y) => `<path d="M${x - 8} ${y + 8}h16l-8-16z"/>`,
};
export const OPIS_ZNAKU = {
  romb: 'romb', 'kula romb kula': 'kula, romb, kula w linii pionowej', stozekdol: 'stożek wierzchołkiem w dół', stozki: 'dwa stożki złączone wierzchołkami',
  'stozki stozekgora': 'dwa stożki złączone wierzchołkami, a w kierunku narzędzi stożek wierzchołkiem w górę', 'kula kula': 'dwie kule w linii pionowej',
  pogl: 'kula, romb, kula w linii pionowej, dwie kule od strony przeszkody i dwa romby od strony wolnej', trojkat: 'trzy kule: jedna przy topie masztu i po jednej na końcach rei',
  walec: 'walec', kula: 'jedna kula', 'kula kula kula': 'trzy kule w linii pionowej',
};
export const kluczZnaku = (s) => (s.znak || []).join(' ');
export function svgZnak(klucz, szer = 180, opis = '') {
  const z = klucz.split(' ');
  let t;
  if (klucz === 'pogl') t = kula(60, 13) + romb(60, 34) + kula(60, 55) + kula(92, 26) + kula(92, 44) + romb(28, 24) + romb(28, 45);
  else if (klucz === 'trojkat') t = kula(60, 16) + kula(36, 40) + kula(84, 40);
  else if (klucz === 'stozki stozekgora') t = KSZTALT.stozki(48, 32) + KSZTALT.stozekgora(82, 46);
  else t = z.map((k, i) => KSZTALT[k](60, 35 + (i - (z.length - 1) / 2) * 21)).join('');
  return `<svg class="dzien" width="${szer}" height="${Math.round((szer * 70) / 120)}" viewBox="0 0 120 70"${opis ? ` role="img" aria-label="${opis}"` : ' aria-hidden="true"'}><rect width="120" height="70" fill="#CFE4EF"/><g stroke="#4A5F6C" stroke-width=".8" fill="none"><path d="M60 0V70"/>${klucz === 'trojkat' ? '<path d="M28 40H92"/>' : ''}</g><g fill="#111">${t}</g></svg>`;
}

// ---------- pytania ----------
// Pary, które nie mogą stać obok siebie w odpowiedziach: obie odpowiedzi dałoby się obronić według prawideł.
const RAZEM = [['nap50', 'nap49', 'nap12', 'zagsil', 'pchacz'], ['zagiel', 'zagielrg', 'holowany'], ['hol', 'holram'], ['hol200', 'holram'], ['ram', 'holram', 'pogl', 'miny'], ['kot50', 'kot49', 'ramkot', 'pilotkot'], ['ramkot', 'pogl'], ['ryb', 'rybsiec']];
export const sporne = (a, b) => RAZEM.some((g) => g.includes(a) && g.includes(b));

function los(ziarno) {
  let a = [...ziarno].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function tasuj(tab, rnd) {
  const a = [...tab];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Im mniejsza różnica kolorów, tym łatwiej pomylić dwa widoki.
function roznica(a, b) {
  const n = (w, k) => w.filter((l) => l.kol === k).length;
  return ['w', 'r', 'g', 'y'].reduce((s, k) => s + Math.abs(n(a, k) - n(b, k)), 0);
}
// Trzy błędne odpowiedzi z najbardziej podobnych, tak by żadne dwie odpowiedzi się nie pokrywały.
function bledne(s, kandydaci, koszt, zgodne, rnd) {
  const pula = tasuj(kandydaci.filter((x) => x !== s), rnd).map((x) => [x, koszt(x) + rnd() * 1.5]).sort((a, b) => a[1] - b[1]), w = [];
  for (const [x] of pula) if (w.length < 3 && zgodne(x, s) && w.every((y) => zgodne(x, y))) w.push(x);
  if (w.length < 3) throw new Error('za mało odpowiedzi: ' + s.id);
  return w;
}
function pytanie(id, tresc, s, zle, rnd, wartosc, extra) {
  const k = rnd ? tasuj([s, ...zle], rnd) : [s, ...zle], odpowiedzi = {};
  k.forEach((x, i) => { odpowiedzi['ABCD'[i]] = wartosc(x); });
  return { id, tresc, odpowiedzi, klucz: 'ABCD'[k.indexOf(s)], statek: s.id, ...extra };
}
const najlepszaStrona = (s, str) => (stronyStatku(s).includes(str) ? str : tylkoDookolne(s) ? stronyStatku(s)[0] : null);
const zStrony = (s, str) => (tylkoDookolne(s) && !s.strony ? '' : ` Widok ${STRONY[str]}.`);

export function pytaniaSwiatel() {
  const pytane = STATKI.filter((s) => s.pyt), odp = (a, b) => !sporne(a.id, b.id) && a.nazwa !== b.nazwa;
  const naNoc = (s, str, ziarno, kandydaci) => {
    const rnd = los(ziarno), w = widok(s, str);
    const wx = (x) => { const y = najlepszaStrona(x, str); return y && widok(x, y); };
    const mozliwi = kandydaci.filter((x) => wx(x));
    return [bledne(s, mozliwi, (x) => roznica(w, wx(x)), (a, b) => odp(a, b) && !podobne(wx(a), wx(b)), rnd), rnd];
  };
  const co = pytane.flatMap((s) => [...s.pyt].map((str) => {
    const [zle, rnd] = naNoc(s, str, `co${s.id}${str}`, pytane);
    return pytanie(`s1${s.id}-${str}`, 'Co to za statek?', s, zle, rnd, (x) => x.nazwa, { noc: [s.id, str] });
  }));
  const strona = ['nap50', 'hol', 'zagielrg', 'traw', 'ram', 'zan', 'pilot', 'nucidz'].flatMap((id) => {
    const s = statek(id);
    return 'DLPR'.split('').map((str, i) => ({ id: `s2${id}-${str}`, tresc: `${s.nazwa}. Z której strony go widzisz?`, odpowiedzi: { A: 'Od dziobu', B: 'Z lewej burty', C: 'Z prawej burty', D: 'Od rufy' }, klucz: 'ABCD'[i], statek: id, noc: [id, str] }));
  });
  const ktore = pytane.map((s) => {
    const [zle, rnd] = naNoc(s, s.gl, `kt${s.id}`, pytane);
    return pytanie(`s3${s.id}`, `Które światła pokazuje: ${s.nazwa}?${zStrony(s, s.gl)}`, s, zle, rnd, (x) => `${x.id} ${najlepszaStrona(x, s.gl)}`, { odpNoc: true });
  });
  const zeZnakiem = STATKI.filter((s) => s.znak && s.id !== 'holram' && s.id !== 'holowany');
  const znaki = zeZnakiem.flatMap((s) => {
    const polow = ['traw', 'rybsiec'], zgodne = (a, b) => odp(a, b) && !(polow.includes(a.id) && polow.includes(b.id)) && kluczZnaku(a) !== kluczZnaku(b), r1 = los('z' + s.id), r2 = los('y' + s.id);
    const nazwa = (x) => x.dzien || x.nazwa;
    return [
      pytanie(`s4${s.id}`, 'Co oznacza ten znak dzienny?', s, bledne(s, zeZnakiem, () => 0, zgodne, r1), r1, nazwa, { znak: kluczZnaku(s) }),
      pytanie(`s5${s.id}`, `Jaki znak dzienny pokazuje: ${nazwa(s)}?`, s, bledne(s, zeZnakiem, () => 0, zgodne, r2), r2, kluczZnaku, { odpZnak: true }),
    ];
  });
  return [['Co to za statek', co], ['Z której strony go widzisz', strona], ['Które światła pokazuje', ktore], ['Znaki dzienne', znaki]]
    .map(([dzial, p]) => ({ dzial, pytania: p.map((x, i) => ({ nr: i + 1, ...x })) }));
}
