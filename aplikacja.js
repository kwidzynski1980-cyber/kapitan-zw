import * as L from './logika.js';
import { svgFlagi, pytaniaFlag } from './flagi.js';
import * as S from './swiatla.js';

const KLUCZ = 'kapitan-zw-1', KLUCZ_DOD = 'kapitan-zw-dod', KLUCZ_SYNC = 'kapitan-zw-sync', KLUCZ_URZ = 'kapitan-zw-urz';
const PLIK_SYNC = 'postepy-kapitan-zw.json', OPIS_SYNC = 'Kapitan żeglugi wielkiej: postępy nauki (aplikacja kapitan-zw)';
const LINK_TOKENU = 'https://github.com/settings/tokens/new?scopes=gist&description=' + encodeURIComponent('Kapitan zw: synchronizacja');
const BEZCZYNNOSC = 3 * 60000; // dłużej bez dotknięcia ekranu nie liczymy do czasu nauki
const app = document.getElementById('app');
const okno = document.getElementById('okno');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pyt = (n) => L.odmiana(n, 'pytanie', 'pytania', 'pytań');
const odpow = (n) => L.odmiana(n, 'odpowiedź', 'odpowiedzi', 'odpowiedzi');

const FLAGI = pytaniaFlag(), SWIATLA = S.pytaniaSwiatel();
let zmiany = false, baza, st, cmkJson, dodBufor = null, dodOtwarte = false, obrazyUrl = {}, instalacja = null, ostatniTyk = Date.now(), aktywnosc = Date.now(), ostatniZapis = Date.now(), zapisBlad = false;

// ---------- zapis ----------
function wczytaj() {
  try {
    const d = JSON.parse(localStorage.getItem(KLUCZ));
    if (d && d.v === 1) return L.uzupelnij(d, Date.now());
  } catch { /* uszkodzony zapis: zaczynamy od nowa */ }
  return L.pustyStan();
}
function zapisz() {
  ostatniZapis = Date.now(); zmiany = true;
  try { localStorage.setItem(KLUCZ, JSON.stringify(st)); zapisBlad = false; } catch { zapisBlad = true; }
}

// ---------- drobne elementy ----------
const IK = {
  wstecz: '<path d="M15 5l-7 7 7 7"/>', dalej: '<path d="M9 5l7 7-7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  flaga: '<path d="M6 21V4h11l-2.5 4L17 12H6"/>', uwaga: '<path d="M12 4L2.8 20h18.4zM12 10v4.5M12 17.2v.1"/>', klodka: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>', info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.7v.1"/>',
  start: '<path d="M4 11l8-6.5 8 6.5M6.5 9.5V20h11V9.5"/>', bledy: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.3v.1"/>', postepy: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
};
const ik = (n, r = 24) => `<svg aria-hidden="true" width="${r}" height="${r}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IK[n]}</svg>`;
const gora = (tytul, cel, prawo = '') => `<header class="gora"><a class="ik" href="${cel}" aria-label="Wróć">${ik('wstecz')}</a><div class="t">${esc(tytul)}</div>${prawo}</header>`;
const nav = (a) => `<nav aria-label="Menu">${[['Start', '#/', 'start'], ['Błędy', '#/bledy', 'bledy'], ['Postępy', '#/postepy', 'postepy']]
  .map(([n, h, i]) => `<a href="${h}"${n === a ? ' aria-current="page"' : ''}>${ik(i)}${n}</a>`).join('')}</nav>`;
const tor = (c, maly) => `<div class="tor${maly ? ' c' : ''}"><i style="width:${(100 * c.opanowane) / c.razem}%"></i>${maly ? '' : `<i style="width:${(100 * c.powtorka) / c.razem}%"></i>`}</div>`;
const FALE = '<svg aria-hidden="true" width="390" height="190" viewBox="0 0 390 190" fill="none"><path d="M390 0H236c-14 26 8 42 34 50 34 10 30 40 58 54 22 11 44 6 62 2z" fill="var(--sea2)"/><path d="M390 0H300c-6 18 12 24 28 30 24 9 26 30 62 34z" fill="var(--sand)"/><path d="M206 0c-16 34 10 56 42 66 34 11 28 42 62 58 30 13 56 8 80 2M170 0c-18 44 14 72 52 84 36 12 34 44 72 60 34 13 66 8 96 2" stroke="var(--mut)" stroke-opacity=".45"/></svg>';
const trescOdp = (t) => (t.trim() ? esc(t) : '<i>brak treści w materiale źródłowym</i>');
// W pytaniach „Która flaga oznacza…” odpowiedzią jest litera, a pokazujemy jej flagę.
const noc = ([id, str], szer, opis) => S.svgNoc(S.widok(S.statek(id), str), szer, opis);
const odpTresc = (p, l, szer = 96) => (p.odpFlagi ? svgFlagi(p.odpowiedzi[l], szer, 'Flaga') : p.odpNoc ? noc(p.odpowiedzi[l].split(' '), szer * 1.35, 'Światła') : p.odpZnak ? S.svgZnak(p.odpowiedzi[l], szer * 1.35, 'Znak dzienny') : trescOdp(L.bezLitery(p, l)));
const obraz = (p) => (p.noc ? `<figure class="obraz flaga">${noc(p.noc, 340, 'Światła z pytania')}</figure>` : p.znak ? `<figure class="obraz flaga">${S.svgZnak(p.znak, 240, 'Znak dzienny z pytania')}</figure>` : p.flaga ? `<figure class="obraz flaga">${svgFlagi(p.flaga, 150, 'Flaga z pytania')}</figure>`
  : p.obraz && obrazyUrl[p.obraz] ? `<figure class="obraz"><img src="${obrazyUrl[p.obraz]}" alt="Rysunek do pytania"></figure>` : '');
const tytulPyt = (p) => `${esc(p.tresc)}${p.flaga ? ` <span class="mflg">${svgFlagi(p.flaga, 36)}</span>` : p.noc ? ` <span class="mflg">${noc(p.noc, 60)}</span>` : p.znak ? ` <span class="mflg">${S.svgZnak(p.znak, 60)}</span>` : ''}`;
const rysunek = (s) => (S.BEZ_RYSUNKU.includes(s.id) ? '' : `<figure class="rys"><img src="swiatla/${s.id}.webp" alt="${esc(s.nazwa)}: rysunek statku ze światłami" loading="lazy"><figcaption>${S.UWAGA_RYSUNKU[s.id] ? `${S.UWAGA_RYSUNKU[s.id]} ` : ''}Rysunek: US Coast Guard, domena publiczna.</figcaption></figure>`);
// Wyjaśnienie po odpowiedzi; na liście wyników bez rysunku, żeby lista była krótka.
function wyjasnienie(p, zRysunkiem) {
  if (!p.statek) return '';
  const s = S.statek(p.statek), dzien = p.znak || p.odpZnak;
  return `<section class="wyj"><p><b>Prawidło ${s.praw}.</b> ${dzien ? `Znak dzienny: ${S.OPIS_ZNAKU[S.kluczZnaku(s)]}.` : esc(s.opis)}</p>${zRysunkiem ? `${rysunek(s)}<a class="link" href="#/karta/${s.id}">Zobacz kartę: ${esc(s.nazwa)}</a>` : ''}</section>`;
}
const pelnaNazwa = (d) => (d.skrot ? `${d.nazwa} · ${d.skrot}` : d.nazwa);

function ostrzezenie(p) {
  const o = p.ostrzezenie;
  const poch = p.pochodzenie ? `<p class="poch">${ik('info', 18)}<span>${esc(p.pochodzenie)}</span></p>` : '';
  if (!o) return poch;
  const t = o.poziom === 'dyskusyjne' ? 'Odpowiedź dyskusyjna' : 'Klucz może być błędny';
  return `<section class="ostrz" aria-label="Ostrzeżenie">${ik('uwaga')}<div><b>${t}</b><p>${esc(o.tekst)}</p><p>${o.sugerowana ? `Sugerowana odpowiedź: <b>${esc(L.bezLitery(p, o.sugerowana))}</b>${/[.!?]$/.test(p.odpowiedzi[o.sugerowana].trim()) ? '' : '.'} ` : ''}Punkt liczymy według klucza.</p></div></section>${poch}`;
}

function pytaj(tytul, tekst, tak, nie = 'Anuluj') {
  return new Promise((ok) => {
    okno.innerHTML = `<h2 id="okno-tytul">${esc(tytul)}</h2><p>${esc(tekst)}</p><form method="dialog" class="rzad">${nie ? `<button class="btn" value="nie">${esc(nie)}</button>` : ''}<button class="btn g" value="tak">${esc(tak)}</button></form>`;
    // Wynik bierzemy z przycisku, bo zdarzenie „close” bywa opóźnione.
    okno.querySelector('form').addEventListener('submit', (e) => ok(e.submitter?.value === 'tak'));
    okno.oncancel = () => ok(false);
    okno.showModal();
  });
}

// ---------- zestawy, zakresy i sesje ----------
const Z = (z) => baza.zestawy[z] || baza.zestawy.cmk;
const ZESTAWY = ['cmk', 'dod', 'flagi', 'swiatla'];
const wszystkie = () => ZESTAWY.flatMap((z) => baza.zestawy[z].ids);
// Zakres: "all", "g0" (grupa) albo numer działu w zestawie.
function zakres(z, w) {
  const zs = Z(z);
  if (/^g\d+$/.test(w) && zs.grupy[+w.slice(1)]) { const g = zs.grupy[+w.slice(1)]; return { tytul: g, ids: zs.dzialy.filter((d) => d.grupa === g).flatMap((d) => d.ids) }; }
  const d = /^\d+$/.test(w) ? zs.dzialy[+w] : null;
  return d ? { tytul: pelnaNazwa(d), ids: d.ids } : { tytul: zs.nazwa, ids: zs.ids };
}
const znane = (id) => !!baza.pytania[id];
// Egzaminy z pytań dodatkowych są ukryte, dopóki pytania nie są odblokowane na tym urządzeniu.
const widoczneEgzaminy = () => st.egzaminy.filter((e) => e.ids.every(znane));
const doPowtorki = (ids) => ids.filter((id) => L.status(st.q[id], Date.now()) === 'powtorka');

async function start(rodzaj, tytul, ids, powrot) {
  if (!ids.length) return;
  if (st.sesja?.rodzaj === 'egzamin' && !(await pytaj('Porzucić egzamin?', `Masz niedokończony egzamin: ${st.sesja.tytul}. Jego odpowiedzi przepadną.`, 'Porzuć'))) return;
  // Ostatnia kolejność odpowiedzi zostaje tylko na tym urządzeniu, nie jest synchronizowana.
  const kol = Object.fromEntries(ids.map((id) => [id, L.nowaKolejnosc(baza.pytania[id], st.kol?.[id])]));
  st.kol = { ...st.kol, ...kol };
  st.sesja = { rodzaj, tytul, powrot, ids, i: 0, odp: {}, flagi: [], czas: 0, kol };
  ostatniTyk = aktywnosc = Date.now();
  zapisz();
  if (location.hash === '#/sesja') rysuj(); else if (/^#\/wynik/.test(location.hash)) location.replace('#/sesja'); else location.hash = '#/sesja';
}

function zakoncz() {
  const s = st.sesja, teraz = Date.now();
  if (s.rodzaj === 'egzamin') {
    for (const id of s.ids) if (s.odp[id]) st.q[id] = L.ocen(st.q[id], s.odp[id] === baza.pytania[id].klucz, teraz);
    st.stat.odp += s.ids.filter((id) => s.odp[id]).length;
  }
  const r = { ts: teraz, czas: s.czas, tytul: s.tytul, rodzaj: s.rodzaj, ids: s.rodzaj === 'nauka' ? s.ids.filter((id) => s.odp[id]) : s.ids, odp: s.odp };
  if (s.rodzaj === 'egzamin') st.egzaminy = [r, ...st.egzaminy].slice(0, 50);
  st.ostatnia = r; st.sesja = null;
  zapisz();
  location.replace(`#/wynik/${r.ts}`);
  synchronizuj();
}

// ---------- ekrany ----------
function kartaSesji() {
  const s = st.sesja;
  return s ? `<section class="kom"><p><b>${s.rodzaj === 'egzamin' ? 'Niedokończony egzamin' : 'Niedokończona nauka'}</b><br>${esc(s.tytul)}, pytanie ${s.i + 1} z ${s.ids.length}</p><a class="btn" href="#/sesja">Wróć do pytań</a></section>` : '';
}

const problemy = () => L.problematyczne(wszystkie(), st.q);
const zleOpis = (w) => `źle ${w.zle} z ${w.ok + w.zle} (${Math.round(100 * L.procentZlych(w))}%)`;
function kartaProblem() {
  const n = problemy().length;
  return `<li><a class="karta" href="#/problematyczne"><span><span class="para"><b>Problematyczne</b>${ik('uwaga', 22)}</span><small>Pytania z ponad 30% złych odpowiedzi po co najmniej 5 próbach, ze wszystkich zestawów</small>
  <span class="licz"><span>${n ? `<b style="color:var(--acc)">${n}</b> ${pyt(n)} do ćwiczenia` : 'Na razie brak. Pojawią się tu same.'}</span></span></span></a></li>`;
}

function ekranProblematyczne() {
  const ids = problemy();
  const lista = (z) => {
    const zs = Z(z), x = ids.filter((id) => baza.pytania[id].z === z);
    if (!x.length) return '';
    return `<section class="grupa full"><h2>${zs.nazwa} (${x.length})</h2><ul class="lista">${x.map((id) => { const p = baza.pytania[id]; return `<li class="blad"><h3>${tytulPyt(p)}</h3><small>${esc(pelnaNazwa(zs.dzialy[p.dzial]))} · <span class="tbad">${zleOpis(st.q[id])}</span></small></li>`; }).join('')}</ul></section>`;
  };
  const opis = `Pytania, na które odpowiadasz źle częściej niż w ${Math.round(L.PROBLEM_PROG * 100)}% przypadków, po co najmniej ${L.PROBLEM_MIN} próbach. Zostają też w swoich działach. Pytanie wypada stąd, gdy odsetek złych odpowiedzi spadnie do ${Math.round(L.PROBLEM_PROG * 100)}%.`;
  if (!ids.length) return `${gora('Start', '#/')}<main><div><h1 class="duzy" tabindex="-1">Problematyczne</h1><p style="margin-top:8px">${opis}</p></div><p>Na razie nie ma takich pytań.</p></main>${nav('Start')}`;
  return `${gora('Start', '#/')}<form data-f="problem" style="display:contents"><main><div><h1 class="duzy" tabindex="-1">Problematyczne</h1><p style="margin-top:8px">${opis}</p></div>
  <div id="ile">${wyborIlosci(ids.length)}</div><label class="przel">Losowa kolejność<input type="checkbox" name="losowo"></label><p class="maly" style="padding:0;margin-top:-14px">Bez losowania najpierw te z najwyższym odsetkiem złych odpowiedzi.</p>
  ${ZESTAWY.map(lista).join('')}</main><div class="dol"><button class="btn g">Ucz się: ${ids.length} ${pyt(ids.length)}</button></div></form>`;
}

function ekranStart() {
  const t = Date.now(), c = L.policz(wszystkie(), st.q, t);
  const karta = (z, opis) => {
    const zs = Z(z), k = L.policz(zs.ids, st.q, t);
    if (z === 'dod' && !dodOtwarte) return `<li><a class="karta" href="#/odblokuj"><span><span class="para"><b>${zs.nazwa}</b>${ik('klodka', 22)}</span><small>${opis}</small><span class="licz"><span>${dodBufor ? 'Zablokowane. Wpisz hasło, aby odblokować na tym urządzeniu.' : 'Niedostępne. Otwórz aplikację raz z internetem.'}</span></span></span></a></li>`;
    return `<li><a class="karta" href="#/z/${z}"><span><span class="para"><b>${zs.nazwa}</b>${ik('dalej', 22)}</span><small>${opis}</small>${tor(k)}
    <span class="licz"><span><b style="color:var(--acc)">${k.opanowane}</b> z ${k.razem} opanowane</span><span><b>${k.powtorka}</b> do powtórki</span></span></span></a></li>`;
  };
  return `<header class="hero">${FALE}<div><h1 tabindex="-1">Kapitan żeglugi wielkiej</h1><p>${c.opanowane} z ${c.razem} pytań opanowane</p></div></header>
  <main>${kartaSesji()}<ul class="karty">${karta('cmk', 'Urzędowa baza pytań egzaminacyjnych CMK, 6 działów')}${karta('dod', 'Z aplikacji Baza Pytań: kapitańskie spoza CMK, dział pokładowy, angielski')}${karta('flagi', 'Międzynarodowy Kod Sygnałowy: 26 flag, ich znaczenia i rozpoznawanie')}${karta('swiatla', 'Karty statków i test: światła w nocy i znaki dzienne według COLREG')}${kartaProblem()}</ul>
  ${instalacja ? '<button class="btn" data-a="instaluj">Dodaj do ekranu głównego</button>' : ''}</main>${nav('Start')}`;
}

function ekranOdblokuj(blad = '') {
  if (dodOtwarte) return ekranZestaw('dod');
  return `${gora('Start', '#/')}<form data-f="haslo" style="display:contents"><main><div><h1 class="duzy" tabindex="-1">Pytania dodatkowe</h1><p style="margin-top:8px">Pytania dodatkowe są zaszyfrowane, bo pochodzą z innej aplikacji. Hasło wpisujesz raz na każdym urządzeniu. Potem działają bez internetu.</p></div>
  ${dodBufor ? `<label class="pole"><span>Hasło</span><input name="haslo" autocomplete="off" autocapitalize="characters" spellcheck="false" required placeholder="XXXX-XXXX-XXXX-XXXX"${blad ? ' aria-invalid="true" aria-describedby="blad-hasla"' : ''}></label>${blad ? `<p id="blad-hasla" role="alert" class="tbad">${esc(blad)}</p>` : ''}` : '<p role="alert" class="tbad">Nie udało się pobrać pytań dodatkowych. Otwórz aplikację raz z internetem.</p>'}</main>
  <div class="dol"><button class="btn g"${dodBufor ? '' : ' disabled'}>Odblokuj</button></div></form>`;
}

function ekranZestaw(z) {
  if (z === 'dod' && !dodOtwarte) return ekranOdblokuj();
  const zs = Z(z), t = Date.now(), c = L.policz(zs.ids, st.q, t);
  const grupa = (g) => `<section class="grupa full"><h2>${esc(g)}</h2><ul class="lista">${zs.dzialy.filter((d) => d.grupa === g).map((d) => {
    const k = L.policz(d.ids, st.q, t);
    return `<li><a class="wiersz" href="#/dzial/${zs.z}/${d.i}"><span><span class="para"><b>${esc(d.nazwa)}</b><span aria-label="${k.opanowane} z ${k.razem} opanowane">${k.opanowane} / ${k.razem}</span></span>${tor(k, true)}</span>${ik('dalej', 20)}</a></li>`;
  }).join('')}</ul></section>`;
  const uwaga = zs.z === 'dod' ? '<p class="poch">' + ik('info', 18) + '<span>Część kluczy w tym zestawie ustaliły modele AI, a część pytań ułożyło AI. Przy takich pytaniach pokazujemy to po odpowiedzi.</span></p>' : '';
  const karty = zs.z === 'swiatla' ? `<a class="btn" href="#/karty">Karty statków do nauki (${S.STATKI.length})</a>` : '';
  return `${gora('Start', '#/')}<main><div><h1 class="duzy" tabindex="-1">${zs.nazwa}</h1><p style="margin-top:6px;font-size:17px">${c.opanowane} z ${c.razem} pytań opanowane</p></div>${uwaga}${kartaSesji()}${karty}
  <div class="rzad"><a class="btn g" href="#/egzamin/${zs.z}">Egzamin próbny</a><button class="btn" data-a="powtorka" data-z="${zs.z}"${c.powtorka ? '' : ' disabled'}>Powtórka: ${c.powtorka}</button></div>
  ${zs.grupy.map(grupa).join('')}</main>${nav('Start')}`;
}

function ekranKarty() {
  const grupy = [...new Set(S.STATKI.map((s) => s.grupa))];
  return `${gora('Światła statków', '#/z/swiatla')}<main><div><h1 class="duzy" tabindex="-1">Karty statków</h1><p style="margin-top:8px">Światła widziane z różnych stron, znak dzienny i numer prawidła.</p></div>
  ${grupy.map((g) => `<section class="grupa full"><h2>${esc(g)}</h2><ul class="lista">${S.STATKI.filter((s) => s.grupa === g).map((s) => `<li><a class="wiersz" href="#/karta/${s.id}">${noc([s.id, S.stronyStatku(s)[0]], 84)}<span><b style="font-weight:600">${esc(s.nazwa)}</b></span>${ik('dalej', 20)}</a></li>`).join('')}</ul></section>`).join('')}</main>${nav('Start')}`;
}

function ekranKarta(id) {
  const i = S.STATKI.findIndex((s) => s.id === id), s = S.STATKI[i];
  if (!s) return ekranKarty();
  const dookola = S.tylkoDookolne(s) && !s.strony, k = S.kluczZnaku(s), pop = S.STATKI[i - 1], nast = S.STATKI[i + 1];
  const blysk = s.sw.some((l) => l.blysk) ? '<p class="maly" style="padding:0">Przerywana obwódka oznacza światło błyskowe.</p>' : '';
  return `${gora('Karty statków', '#/karty', `<div class="p">${i + 1} z ${S.STATKI.length}</div>`)}<main><div><p class="maly" style="padding:0 0 4px">${esc(s.grupa)} · prawidło ${s.praw}</p><h1 class="duzy" style="font-size:26px" tabindex="-1">${esc(s.nazwa)}</h1></div>
  <div class="widoki">${S.stronyStatku(s).map((x) => `<figure>${noc([s.id, x], 340, `Światła, widok ${S.STRONY[x]}`)}<figcaption>${dookola ? 'Widoczne ze wszystkich stron. Rysunek z lewej burty.' : `Widok ${S.STRONY[x]}`}</figcaption></figure>`).join('')}</div>${blysk}
  <section><h2 class="s">W nocy</h2><p style="margin-top:6px">${esc(s.opis)}</p></section>
  ${k ? `<section><h2 class="s">W dzień</h2><p style="margin:6px 0 10px">Znak: ${S.OPIS_ZNAKU[k]}.</p>${S.svgZnak(k, 200, 'Znak dzienny')}</section>` : ''}
  ${rysunek(s)}</main><div class="dol"><div class="rzad">${pop ? `<a class="btn" href="#/karta/${pop.id}">Poprzednia</a>` : ''}${nast ? `<a class="btn g" href="#/karta/${nast.id}">Następna</a>` : '<a class="btn g" href="#/z/swiatla">Do pytań</a>'}</div></div>`;
}

function wyborIlosci(max) {
  const o = [10, 20, 30].filter((n) => n < max).concat(max);
  const d = o.includes(20) ? 20 : o[0];
  return `<fieldset><legend>Liczba pytań</legend><div class="ile">${o.map((n) => `<label><input type="radio" name="ile" value="${n}"${n === d ? ' checked' : ''}>${n}</label>`).join('')}</div></fieldset>`;
}
const opcja = (nazwa, w, t, opis, zazn, wyl) => `<label class="wybor"><input type="radio" name="${nazwa}" value="${w}"${zazn ? ' checked' : ''}${wyl ? ' disabled' : ''}><span><b>${esc(t)}</b>${opis ? `<small>${esc(opis)}</small>` : ''}</span></label>`;
const LOSOWO = '<label class="przel">Losowa kolejność pytań<input type="checkbox" name="losowo" checked></label>';

function ekranDzial(z, i) {
  if (z === 'dod' && !dodOtwarte) return ekranOdblokuj();
  const zs = Z(z), d = zs.dzialy[i];
  if (!d) return ekranZestaw(z);
  const c = L.policz(d.ids, st.q, Date.now());
  return `${gora(zs.nazwa, `#/z/${zs.z}`)}<form data-f="dzial" data-z="${zs.z}" data-w="${i}" style="display:contents"><main><div>${d.skrot ? `<p class="maly" style="padding:0 0 4px">${esc(d.grupa)}</p>` : ''}<h1 class="duzy" tabindex="-1" style="margin-bottom:12px">${esc(d.nazwa)}</h1>${tor(c)}
  <div class="licz"><span><b style="color:var(--acc)">${c.opanowane}</b> opanowane</span><span><b>${c.powtorka}</b> do powtórki</span><span><b>${c.nowe}</b> ${L.odmiana(c.nowe, 'nowe', 'nowe', 'nowych')}</span></div></div>
  <fieldset><legend>Tryb</legend>${opcja('tryb', 'nauka', 'Nauka', 'Poprawna odpowiedź od razu po wyborze', true)}${opcja('tryb', 'egzamin', 'Egzamin próbny', 'Wynik na końcu, próg zaliczenia 60%')}${opcja('tryb', 'bledy', 'Tylko błędy', c.bledy ? `${c.bledy} ${pyt(c.bledy)} z ostatnią odpowiedzią złą` : 'Brak błędów w tym dziale', false, !c.bledy)}</fieldset>
  <div id="ile">${wyborIlosci(c.razem)}</div>${LOSOWO}</main><div class="dol"><button class="btn g">Rozpocznij</button></div></form>`;
}

function ekranEgzamin(z) {
  if (z === 'dod' && !dodOtwarte) return ekranOdblokuj();
  const zs = Z(z), n = (w) => { const x = zakres(zs.z, w).ids.length; return `${x} ${pyt(x)}`; };
  const grupy = zs.grupy.length > 1 ? zs.grupy.map((g, k) => opcja('zakres', `g${k}`, g, n(`g${k}`))).join('') : '';
  const dzialy = zs.grupy.map((g) => `${zs.grupy.length > 1 || zs.z === 'dod' ? `<p class="maly" style="padding:8px 0 0">${esc(g)}</p>` : ''}${zs.dzialy.filter((d) => d.grupa === g).map((d) => opcja('zakres', String(d.i), d.nazwa, n(String(d.i)))).join('')}`).join('');
  return `${gora(zs.nazwa, `#/z/${zs.z}`)}<form data-f="egzamin" data-z="${zs.z}" style="display:contents"><main><div><h1 class="duzy" tabindex="-1">Egzamin próbny</h1><p style="margin-top:8px">${zs.nazwa}. Wynik na końcu, próg zaliczenia 60%.</p></div>
  <div id="ile">${wyborIlosci(zs.ids.length)}</div><fieldset><legend>Zakres</legend>${opcja('zakres', 'all', `Cały zestaw`, n('all'), true)}${grupy}${dzialy}</fieldset></main><div class="dol"><button class="btn g">Rozpocznij</button></div></form>`;
}

function ekranSesja() {
  const s = st.sesja;
  if (!s) return ekranStart();
  const id = s.ids[s.i], p = baza.pytania[id], odp = s.odp[id], egz = s.rodzaj === 'egzamin', ost = s.i === s.ids.length - 1;
  const pokaz = !egz && !!odp;
  const opcje = [...(s.kol?.[id] || Object.keys(p.odpowiedzi).join(''))].map((l, nr) => {
    const t = p.odpowiedzi[l];
    let k = '', em = '';
    if (egz && odp === l) k = 'wyb';
    if (pokaz && l === p.klucz) { k = 'ok'; em = `✓ ${p.ostrzezenie || p.pochodzenie ? 'Odpowiedź według klucza' : 'Poprawna odpowiedź'}`; } else if (pokaz && l === odp) { k = 'zle'; em = '✕ Twoja odpowiedź'; }
    return `<button type="button" class="o ${k}" data-a="odp" data-l="${l}"${egz ? ` aria-pressed="${odp === l}"` : ''}${pokaz || !t.trim() ? ' disabled' : ''}><b>${'ABCD'[nr]}</b><span>${odpTresc(p, l)}${em ? `<em>${em}</em>` : ''}</span></button>`;
  }).join('');
  const pas = `<div class="pasek" role="progressbar" aria-label="Postęp" aria-valuemin="1" aria-valuemax="${s.ids.length}" aria-valuenow="${s.i + 1}"><i style="width:${(100 * (s.i + 1)) / s.ids.length}%"></i></div>`;
  const dzial = pelnaNazwa(Z(p.z).dzialy[p.dzial]);
  const tresc = `<h1 class="pyt" tabindex="-1">${esc(p.tresc)}</h1>${obraz(p)}`;
  if (egz) {
    const f = s.flagi.includes(id);
    return `<header class="gora egz"><div class="t">Egzamin próbny<small>${esc(dzial)}</small></div><div class="p"><b>${s.i + 1} z ${s.ids.length}</b>czas <span id="czas">${L.czas(s.czas)}</span></div></header>${pas}
    <main>${tresc}<div class="odp${p.odpNoc || p.odpZnak ? ' dwa' : ''}">${opcje}</div><div><button type="button" class="chip" data-a="flaga" aria-pressed="${f}">${ik('flaga', 18)}${f ? 'Oznaczone' : 'Oznacz'}</button></div>
    <section aria-label="Numery pytań" class="siatka">${s.ids.map((x, k) => `<button type="button" data-a="skok" data-i="${k}" class="${s.odp[x] ? 'jest' : ''}${s.flagi.includes(x) ? ' fl' : ''}" aria-label="Pytanie ${k + 1}${s.odp[x] ? ', z odpowiedzią' : ''}${s.flagi.includes(x) ? ', oznaczone' : ''}"${k === s.i ? ' aria-current="true"' : ''}>${k + 1}</button>`).join('')}</section></main>
    <div class="dol"><div class="rzad"><button class="btn${ost ? ' g' : ''}" data-a="koniec">Zakończ</button>${ost ? '' : '<button class="btn g" data-a="nast">Dalej</button>'}</div></div>`;
  }
  let info = 'Wybierz odpowiedź.';
  if (pokaz) {
    const dni = Math.round((st.q[id].t - Date.now()) / L.DZIEN);
    info = odp === p.klucz ? `Dobrze. Pytanie wróci za ${dni} dni.` : 'Pytanie trafiło do powtórki.';
  }
  return `${gora(dzial, s.powrot, `<div class="p">${s.i + 1} z ${s.ids.length}</div>`)}${pas}<main>${tresc}<div class="odp${p.odpNoc || p.odpZnak ? ' dwa' : ''}">${opcje}</div>${pokaz ? ostrzezenie(p) + wyjasnienie(p, true) : ''}</main>
  <div class="dol"><p role="status">${info}</p><button class="btn g" data-a="${ost ? 'koniec' : 'nast'}"${pokaz ? '' : ' disabled'}>${ost ? 'Zakończ' : 'Następne pytanie'}</button></div>`;
}

function pozycja(id, odp) {
  const p = baza.pytania[id], o = odp?.[id];
  return `<li class="blad"><h3>${esc(p.tresc)}</h3>${obraz(p)}${o === p.klucz ? '' : `<div class="l tbad">${ik('x', 18)}<span>${odp ? (o ? odpTresc(p, o, 60) : 'Brak odpowiedzi') : ''}</span></div>`}<div class="l tok">${ik('ok', 18)}<span>${odpTresc(p, p.klucz, 60)}</span></div>${ostrzezenie(p)}${wyjasnienie(p)}</li>`;
}

let pokazWszystkie = false;
function ekranWynik(ts) {
  const r = st.ostatnia?.ts === ts ? st.ostatnia : st.egzaminy.find((e) => e.ts === ts);
  if (!r || !r.ids.length || !r.ids.every(znane)) return ekranStart();
  const w = L.wynik(r.ids, r.odp, baza.pytania), egz = r.rodzaj === 'egzamin';
  const widoczne = pokazWszystkie ? w.bledne : w.bledne.slice(0, 2), reszta = w.bledne.length - widoczne.length;
  const sporne = r.ids.filter((id) => baza.pytania[id].ostrzezenie && !w.bledne.includes(id));
  return `${gora(`${egz ? 'Egzamin próbny' : 'Nauka'}: ${r.tytul}`, '#/')}<main><div><h1 class="duzy ${egz ? (w.zaliczony ? 'tok' : 'tbad') : ''}" style="font-size:40px" tabindex="-1">${egz ? (w.zaliczony ? 'Zaliczony' : 'Niezaliczony') : 'Koniec nauki'}</h1>
  <p style="margin:8px 0 18px;font-size:17px">${w.ok} z ${w.razem} poprawnych (${w.procent}%), czas ${L.czas(r.czas)}</p>
  <div class="prog"><i class="${egz && !w.zaliczony ? 'bbad' : 'bok'}" style="width:${(100 * w.ok) / w.razem}%"></i>${egz ? '<u></u>' : ''}</div>${egz ? '<p>próg 60%</p>' : ''}</div>
  ${w.bledne.length ? `<section class="full"><h2 class="s" style="padding:0 16px 10px">Błędne odpowiedzi (${w.bledne.length})</h2><ul class="lista">${widoczne.map((id) => pozycja(id, r.odp)).join('')}</ul>${reszta ? `<button class="link" style="padding:0 16px" data-a="wszystkie">Pokaż pozostałe ${reszta}</button>` : ''}</section>` : '<p>Wszystkie odpowiedzi poprawne.</p>'}
  ${sporne.length ? `<section class="full"><h2 class="s" style="padding:0 16px 10px">Pytania z ostrzeżeniem (${sporne.length})</h2><ul class="lista">${sporne.map((id) => pozycja(id, r.odp)).join('')}</ul></section>` : ''}</main>
  <div class="dol"><div class="rzad"><a class="btn" href="#/">Start</a><button class="btn g" data-a="powtorzbledy" data-ts="${ts}"${w.bledne.length ? '' : ' disabled'}>Powtórz błędy</button></div></div>`;
}

function ekranBledy() {
  const ids = wszystkie().filter((id) => L.czyBlad(st.q[id]));
  const zestaw = (z) => {
    const zs = Z(z), x = zs.ids.filter((id) => ids.includes(id));
    if (!x.length) return '';
    return `<section class="stos"><div class="para"><h2 class="s">${zs.nazwa} (${x.length})</h2></div><button class="btn g" data-a="bledy" data-z="${z}">Powtórz błędy: ${zs.nazwa}</button></section>
    ${zs.dzialy.map((d) => { const y = d.ids.filter((id) => ids.includes(id)); return y.length ? `<section class="grupa full"><h2>${esc(pelnaNazwa(d))} (${y.length})</h2><ul class="lista">${y.map((id) => `<li class="blad"><h3>${tytulPyt(baza.pytania[id])}</h3></li>`).join('')}</ul></section>` : ''; }).join('')}`;
  };
  return `<main style="padding-top:calc(26px + env(safe-area-inset-top))"><div><h1 class="duzy" tabindex="-1">Błędy</h1><p style="margin-top:6px;font-size:17px">${ids.length ? `${ids.length} ${pyt(ids.length)} z ostatnią odpowiedzią złą. Znikają stąd po poprawnej odpowiedzi.` : 'Nie masz teraz błędów. Pytania z błędną odpowiedzią pojawią się tutaj.'}</p></div>
  ${ZESTAWY.map(zestaw).join('')}</main>${nav('Błędy')}`;
}

const godzina = new Intl.DateTimeFormat('pl', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
function sekcjaSync() {
  if (!sync) return `<section><h2 class="s">Synchronizacja</h2><p style="margin:6px 0 12px;color:var(--mut)">Połącz telefon i tablet, żeby postępy, błędy i egzaminy były wspólne.</p><a class="btn" href="#/synchronizacja">Włącz synchronizację</a></section>`;
  const stan = syncTrwa ? 'Synchronizuję…' : sync.blad ? `<span class="tbad">${esc(sync.blad)}</span>` : sync.ostatnia ? `Włączona. Ostatnio: ${godzina.format(sync.ostatnia)}.` : 'Włączona.';
  return `<section><h2 class="s">Synchronizacja</h2><p role="status" style="margin:6px 0 12px">${stan}</p><div class="rzad"><button class="btn" data-a="synchronizuj"${syncTrwa ? ' disabled' : ''}>Synchronizuj teraz</button><button class="btn" data-a="wylaczsync">Wyłącz</button></div></section>`;
}

function ekranSynchronizacja(blad = '') {
  return `${gora('Postępy', '#/postepy')}<form data-f="token" style="display:contents"><main><div><h1 class="duzy" tabindex="-1">Synchronizacja</h1>
  <p style="margin-top:8px">Postępy zapisujemy w tajnym giście na Twoim koncie GitHub. Nie da się go wyszukać, ale kto zna link, może go odczytać. Są w nim tylko postępy, bez pytań i bez hasła do pytań dodatkowych.</p></div>
  <ol class="kroki"><li><b>Utwórz token na GitHubie.</b> Zaloguj się, ustaw ważność, na przykład na rok, zostaw zaznaczone tylko pole „gist” i kliknij „Generate token”. Skopiuj token, zaczyna się od „ghp_”.<a class="btn" style="margin-top:10px" href="${LINK_TOKENU}" target="_blank" rel="noopener">Otwórz GitHub</a></li>
  <li><b>Wklej token tutaj.</b><label class="pole" style="margin-top:10px"><span class="vh">Token</span><input name="token" type="password" autocomplete="off" spellcheck="false" required placeholder="ghp_…"${blad ? ' aria-invalid="true" aria-describedby="blad-tokenu"' : ''}></label>${blad ? `<p id="blad-tokenu" role="alert" class="tbad" style="margin-top:8px">${esc(blad)}</p>` : ''}</li>
  <li><b>Na drugim urządzeniu wklej ten sam token.</b> Zapisz go w bezpiecznym miejscu, na przykład w menedżerze haseł. Token daje dostęp tylko do Twoich gistów. Gdy zgubisz urządzenie, usuń token na GitHubie.</li></ol></main>
  <div class="dol"><button class="btn g">Połącz</button></div></form>`;
}

function ekranPostepy() {
  const t = Date.now(), c = L.policz(wszystkie(), st.q, t), rozne = wszystkie().filter((id) => st.q[id]).length, suma = L.sumaStat(st);
  const data = new Intl.DateTimeFormat('pl', { day: 'numeric', month: 'long' }), dataRok = new Intl.DateTimeFormat('pl', { day: 'numeric', month: 'long', year: 'numeric' });
  const pasek = (nazwa, ids) => { const k = L.policz(ids, st.q, t); return `<li><div class="para" style="margin-bottom:6px"><b style="font-size:16px">${esc(nazwa)}</b><span style="font-size:16px">${Math.round((100 * k.opanowane) / k.razem)}%</span></div>${tor(k)}</li>`; };
  const kafel = (wart, opis) => `<div class="kafel"><b>${wart}</b><span>${opis}</span></div>`;
  return `<main style="padding-top:calc(26px + env(safe-area-inset-top))"><div><h1 class="duzy" tabindex="-1">Postępy</h1><p style="margin-top:6px;font-size:17px">${c.opanowane} z ${c.razem} pytań opanowane</p></div>
  <section><div class="kafle">${kafel(L.czasSlownie(suma.czas), 'łączny czas nauki')}${kafel(suma.odp.toLocaleString('pl'), `${odpow(suma.odp)} łącznie`)}${kafel(rozne.toLocaleString('pl'), `${L.odmiana(rozne, 'przerobione pytanie', 'różne pytania', 'różnych pytań')} z ${c.razem.toLocaleString('pl')}`)}</div>
  <p class="maly" style="padding:8px 0 0">${suma.urz > 1 ? `Suma z ${suma.urz} urządzeń. ` : ''}Czas liczony od ${dataRok.format(st.stat.od)}, tylko przy otwartym pytaniu.</p></section>
  <section><h2 class="s" style="margin-bottom:12px">Pytania CMK</h2><ul class="stos">${Z('cmk').dzialy.map((d) => pasek(d.nazwa, d.ids)).join('')}</ul></section>
  ${dodOtwarte ? `<section><h2 class="s" style="margin-bottom:12px">Pytania dodatkowe</h2><ul class="stos">${Z('dod').grupy.map((g, k) => pasek(g, zakres('dod', `g${k}`).ids)).join('')}</ul></section>` : ''}
  <section><h2 class="s" style="margin-bottom:12px">Alfabet flagowy</h2><ul class="stos">${Z('flagi').dzialy.map((d) => pasek(d.nazwa, d.ids)).join('')}</ul></section>
  <section><h2 class="s" style="margin-bottom:12px">Światła statków</h2><ul class="stos">${Z('swiatla').dzialy.map((d) => pasek(d.nazwa, d.ids)).join('')}</ul></section><section>
  <div class="leg"><span><i style="background:var(--acc)"></i>opanowane</span><span><i style="background:var(--sea2)"></i>do powtórki</span><span><i style="background:var(--track)"></i>nowe</span></div></section>
  <section class="full"><h2 class="s" style="padding:0 16px 9px">Ostatnie egzaminy próbne</h2>${widoczneEgzaminy().length ? `<ul class="lista">${widoczneEgzaminy().slice(0, 10).map((e) => { const w = L.wynik(e.ids, e.odp, baza.pytania); return `<li><a class="wiersz" href="#/wynik/${e.ts}"><span><b style="font-weight:600">${esc(e.tytul)}</b><br><small style="color:var(--mut);font-size:14px">${data.format(e.ts)}</small></span><span class="${w.zaliczony ? 'tok' : 'tbad'}" style="flex:none;text-align:right;font-weight:600">${w.procent}%<br><small style="font-size:14px">${w.zaliczony ? 'zaliczony' : 'niezaliczony'}</small></span>${ik('dalej', 20)}</a></li>`; }).join('')}</ul>` : '<p style="padding:0 16px">Nie masz jeszcze żadnego egzaminu.</p>'}</section>
  <fieldset><legend>Wygląd</legend><div class="ile" style="grid-template-columns:repeat(3,1fr)">${[['auto', 'Jak telefon'], ['jasny', 'Jasny'], ['ciemny', 'Ciemny']].map(([w, n]) => `<label><input type="radio" name="motyw" value="${w}"${st.motyw === w ? ' checked' : ''}>${n}</label>`).join('')}</div></fieldset>
  ${sekcjaSync()}
  <section><h2 class="s">Kopia zapasowa</h2><p style="margin:6px 0 12px;color:var(--mut)">Postępy są zapisane tylko w tym telefonie. Plik z kopią pozwoli je odzyskać.</p><div class="rzad"><button class="btn" data-a="eksport">Zapisz kopię</button><button class="btn" data-a="import">Wczytaj kopię</button></div><input type="file" id="plik" accept="application/json,.json" hidden>
  <button class="link tbad" style="margin-top:8px" data-a="wyczysc">Usuń wszystkie postępy</button></section></main>${nav('Postępy')}`;
}

// ---------- rysowanie ----------
let poprzedni = '';
function rysuj(zostan = false) {
  const h = location.hash || '#/', cz = h.slice(2).split('/');
  if (h !== poprzedni) pokazWszystkie = false;
  const y = scrollY;
  // Stare adresy #/dzial/3 i #/egzamin dotyczą pytań CMK.
  const z = /^\d+$/.test(cz[1] || '') ? 'cmk' : cz[1], w = /^\d+$/.test(cz[1] || '') ? cz[1] : cz[2];
  const html = cz[0] === 'problematyczne' ? ekranProblematyczne() : cz[0] === 'synchronizacja' ? ekranSynchronizacja() : cz[0] === 'odblokuj' ? ekranOdblokuj() : cz[0] === 'karty' ? ekranKarty() : cz[0] === 'karta' ? ekranKarta(cz[1]) : cz[0] === 'z' ? ekranZestaw(z) : cz[0] === 'dzial' ? ekranDzial(z, +w) : cz[0] === 'egzamin' ? ekranEgzamin(z || 'cmk') : cz[0] === 'sesja' ? ekranSesja() : cz[0] === 'wynik' ? ekranWynik(+cz[1]) : cz[0] === 'bledy' ? ekranBledy() : cz[0] === 'postepy' ? ekranPostepy() : ekranStart();
  app.innerHTML = html + (zapisBlad ? '<p role="alert" class="ostrz" style="margin:0 16px 16px">Nie udało się zapisać postępów. Pamięć telefonu może być pełna albo przeglądarka działa w trybie prywatnym.</p>' : '');
  if (zostan) scrollTo(0, y); else { scrollTo(0, 0); if (poprzedni) app.querySelector('h1')?.focus({ preventScroll: true }); }
  poprzedni = h;
}
const ciemnyTelefon = matchMedia('(prefers-color-scheme: dark)');
function motyw() {
  const c = st.motyw === 'ciemny' || (st.motyw === 'auto' && ciemnyTelefon.matches);
  document.documentElement.dataset.theme = c ? 'ciemny' : 'jasny';
  document.querySelector('meta[name=theme-color]').content = c ? '#14303F' : '#CFE4EF';
}

// ---------- zdarzenia ----------
const akcje = {
  powtorka: (b) => start('nauka', `Powtórka: ${Z(b.dataset.z).nazwa}`, L.tasuj(doPowtorki(Z(b.dataset.z).ids)), `#/z/${b.dataset.z}`),
  bledy: (b) => start('nauka', `Błędy: ${Z(b.dataset.z).nazwa}`, L.tasuj(Z(b.dataset.z).ids.filter((id) => L.czyBlad(st.q[id]))), '#/bledy'),
  powtorzbledy: (b) => { const ts = +b.dataset.ts, r = st.ostatnia?.ts === ts ? st.ostatnia : st.egzaminy.find((e) => e.ts === ts); return start('nauka', 'Błędy', L.wynik(r.ids, r.odp, baza.pytania).bledne, '#/'); },
  wszystkie: () => { pokazWszystkie = true; rysuj(true); },
  odp: (b) => {
    const s = st.sesja, id = s.ids[s.i], l = b.dataset.l;
    if (s.rodzaj === 'nauka') { if (s.odp[id]) return; st.q[id] = L.ocen(st.q[id], l === baza.pytania[id].klucz, Date.now()); st.stat.odp++; }
    s.odp[id] = l; zapisz(); rysuj(true);
    const cel = s.rodzaj === 'nauka' ? app.querySelector('.dol .btn') : app.querySelector(`[data-l="${l}"]`);
    cel?.focus({ preventScroll: true });
    if (s.rodzaj === 'nauka') app.querySelector('main .ostrz, main .poch')?.scrollIntoView({ block: 'nearest' });
  },
  nast: () => { st.sesja.i = Math.min(st.sesja.i + 1, st.sesja.ids.length - 1); zapisz(); rysuj(); },
  skok: (b) => { st.sesja.i = +b.dataset.i; zapisz(); rysuj(); },
  flaga: () => { const s = st.sesja, id = s.ids[s.i]; s.flagi = s.flagi.includes(id) ? s.flagi.filter((x) => x !== id) : [...s.flagi, id]; zapisz(); rysuj(true); app.querySelector('.chip').focus({ preventScroll: true }); },
  koniec: async () => {
    const s = st.sesja;
    if (s.rodzaj === 'egzamin') {
      const brak = s.ids.filter((id) => !s.odp[id]).length;
      if (!(await pytaj('Zakończyć egzamin?', brak ? `${brak} ${pyt(brak)} bez odpowiedzi. Policzymy je jako błędne.` : 'Wszystkie pytania mają odpowiedź.', 'Zakończ', 'Wróć'))) return;
    }
    zakoncz();
  },
  instaluj: async () => { const e = instalacja; instalacja = null; await e.prompt(); rysuj(true); },
  eksport: () => {
    const { v, q, egzaminy, motyw: m, stat } = st, a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ v, q, egzaminy, motyw: m, stat })], { type: 'application/json' }));
    a.download = `kapitan-kopia-${new Date().toISOString().slice(0, 10)}.json`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  import: () => document.getElementById('plik').click(),
  wyczysc: async () => { if (await pytaj('Usunąć postępy?', `Usuniemy wyniki, błędy, egzaminy i statystyki${sync ? ' na wszystkich połączonych urządzeniach' : ''}. Nie da się tego cofnąć.`, 'Usuń')) { const t = Date.now(); st = { ...L.pustyStan(t), motyw: st.motyw, reset: t }; zapisz(); rysuj(); synchronizuj(); } },
  synchronizuj: () => synchronizuj(),
  wylaczsync: async () => { if (await pytaj('Wyłączyć synchronizację?', 'Token zostanie usunięty z tego urządzenia. Postępy zostaną tutaj i w giście.', 'Wyłącz')) { sync = null; localStorage.removeItem(KLUCZ_SYNC); rysuj(true); } },
};
app.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) akcje[b.dataset.a](b); });

app.addEventListener('change', async (e) => {
  const t = e.target, f = t.closest('form');
  if (t.name === 'motyw') { st.motyw = t.value; zapisz(); motyw(); }
  if (t.name === 'zakres') f.querySelector('#ile').innerHTML = wyborIlosci(zakres(f.dataset.z, t.value).ids.length);
  if (t.name === 'tryb') { const ids = zakres(f.dataset.z, f.dataset.w).ids; f.querySelector('#ile').innerHTML = wyborIlosci(t.value === 'bledy' ? L.policz(ids, st.q, Date.now()).bledy : ids.length); }
  if (t.id === 'plik' && t.files[0]) {
    let nowy;
    try { nowy = L.wczytajKopie(await t.files[0].text(), znaneSync); } catch { t.value = ''; await pytaj('Nie można wczytać pliku', 'To nie jest kopia zapasowa z tej aplikacji.', 'OK', null); return; }
    t.value = '';
    const n = Object.keys(nowy.q).length;
    if (await pytaj('Wczytać kopię?', `Kopia ma postępy dla ${n} pytań. ${sync ? 'Połączymy ją z postępami z synchronizacji.' : 'Zastąpi obecne postępy.'}`, 'Wczytaj')) { st = { ...nowy, inne: st.inne, reset: st.reset }; zapisz(); motyw(); rysuj(); synchronizuj(); }
  }
});

app.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.target.dataset.f === 'haslo') return odblokuj(e.target);
  if (e.target.dataset.f === 'token') return polacz(e.target);
  if (e.target.dataset.f === 'problem') { const d = new FormData(e.target), ids = problemy(); return start('nauka', 'Problematyczne', (d.has('losowo') ? L.tasuj(ids) : ids).slice(0, +d.get('ile')), '#/problematyczne'); }
  const f = e.target, d = new FormData(f), z = zakres(f.dataset.z, f.dataset.f === 'dzial' ? f.dataset.w : d.get('zakres'));
  const tryb = d.get('tryb') || 'egzamin', losowo = f.dataset.f === 'egzamin' || d.has('losowo');
  start(tryb === 'egzamin' ? 'egzamin' : 'nauka', z.tytul, L.wybierz({ ids: z.ids, q: st.q, tryb, ile: +d.get('ile'), losowo, teraz: Date.now() }), location.hash);
});

addEventListener('hashchange', () => { if (okno.open) { okno.oncancel(); okno.close(); } rysuj(); });
ciemnyTelefon.addEventListener('change', motyw);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalacja = e; if (baza && (location.hash || '#/') === '#/') rysuj(true); });
for (const t of ['pointerdown', 'keydown', 'scroll', 'wheel']) addEventListener(t, () => { aktywnosc = Date.now(); }, { passive: true, capture: true });

// Czas płynie tylko przy widocznym ekranie pytania; do łącznego czasu nauki nie liczymy długiej bezczynności.
setInterval(() => {
  const t = Date.now(), d = t - ostatniTyk; ostatniTyk = t;
  if (!st?.sesja || document.hidden || location.hash !== '#/sesja' || d > 5000) return;
  st.sesja.czas += d;
  if (t - aktywnosc < BEZCZYNNOSC) st.stat.czas += d;
  const el = document.getElementById('czas'); if (el) el.textContent = L.czas(st.sesja.czas);
  if (t - ostatniZapis > 30000) zapisz();
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden && st) zapisz(); });

// ---------- synchronizacja przez gist na GitHubie ----------
let sync = (() => { try { return JSON.parse(localStorage.getItem(KLUCZ_SYNC)); } catch { return null; } })(), syncTrwa = false;
const urz = localStorage.getItem(KLUCZ_URZ) || (() => { const x = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join(''); localStorage.setItem(KLUCZ_URZ, x); return x; })();
// Zostają też postępy z pytań tu zablokowanych (dodatkowe) i z sekcji, które zna dopiero nowsza wersja na drugim urządzeniu.
const znaneSync = (id) => znane(id) || /^[a-z]\d[\w-]{0,30}$/i.test(id);
const zapiszSync = () => { try { if (sync) localStorage.setItem(KLUCZ_SYNC, JSON.stringify(sync)); } catch { /* brak miejsca */ } };

async function gh(token, sciezka, opcje = {}) {
  const r = await fetch('https://api.github.com' + sciezka, { ...opcje, cache: 'no-store', headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opcje.body ? { 'Content-Type': 'application/json' } : {}) } });
  if (!r.ok) { const e = new Error(`GitHub ${r.status}`); e.status = r.status; throw e; }
  return r.json();
}
async function znajdzGist(token) {
  for (let s = 1; s <= 5; s++) {
    const lista = await gh(token, `/gists?per_page=100&page=${s}`);
    const g = lista.find((x) => x.files && x.files[PLIK_SYNC]);
    if (g || lista.length < 100) return g ? g.id : null;
  }
  return null;
}
const opisBledu = (e) => (e.status === 401 ? 'Token jest nieprawidłowy albo wygasł. Wyłącz synchronizację i połącz ponownie z nowym tokenem.'
  : e.status === 403 || e.status === 404 ? 'Token nie ma uprawnienia „gist”. Utwórz nowy token z zaznaczonym polem „gist”.'
    : 'Brak połączenia z GitHubem. Spróbuję ponownie później.');

async function synchronizuj() {
  if (!sync || syncTrwa || !baza) return;
  syncTrwa = true; zmiany = false; odswiez();
  try {
    let g = null;
    if (sync.gist) g = await gh(sync.token, `/gists/${sync.gist}`).catch((e) => { if (e.status === 404) return null; throw e; });
    if (!g) { const id = await znajdzGist(sync.token); if (id) g = await gh(sync.token, `/gists/${id}`); }
    let zdalny = null;
    const f = g?.files?.[PLIK_SYNC];
    if (f) { try { zdalny = JSON.parse(f.truncated ? await (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content); } catch { /* uszkodzony plik nadpiszemy scalonym */ } }
    // Scalamy na bieżącym stanie, po pobraniu: odpowiedzi udzielone w trakcie pobierania nie przepadną.
    st = L.scal(st, zdalny, urz, znaneSync);
    try { localStorage.setItem(KLUCZ, JSON.stringify(st)); } catch { zapisBlad = true; }
    const dok = JSON.stringify(L.dokument(st, urz));
    if (!g) g = await gh(sync.token, '/gists', { method: 'POST', body: JSON.stringify({ description: OPIS_SYNC, public: false, files: { [PLIK_SYNC]: { content: dok } } }) });
    else if (dok !== JSON.stringify(zdalny)) await gh(sync.token, `/gists/${g.id}`, { method: 'PATCH', body: JSON.stringify({ files: { [PLIK_SYNC]: { content: dok } } }) });
    if (sync) sync = { ...sync, gist: g.id, ostatnia: Date.now(), blad: null };
  } catch (e) {
    console.error(e);
    zmiany = true;
    if (sync) sync = { ...sync, blad: opisBledu(e) };
  } finally {
    syncTrwa = false; zapiszSync(); odswiez();
  }
}
// Po synchronizacji odświeżamy tylko ekrany przeglądowe, żeby nie przerwać pytania ani formularza.
function odswiez() { if (!okno.open && /^#\/(postepy|bledy|z\/(cmk|dod|flagi|swiatla))?$/.test(location.hash || '#/')) rysuj(true); }

async function polacz(f) {
  const token = f.token.value.trim(), btn = f.querySelector('.btn');
  btn.disabled = true; btn.textContent = 'Łączę…';
  try { await gh(token, '/gists?per_page=1'); } catch (e) {
    app.innerHTML = ekranSynchronizacja(e.status ? opisBledu(e) : 'Brak połączenia z internetem. Połącz się i spróbuj ponownie.'); app.querySelector('input').focus(); return;
  }
  sync = { token }; zapiszSync();
  location.hash = '#/postepy';
  await synchronizuj();
}
addEventListener('online', () => synchronizuj());
document.addEventListener('visibilitychange', () => { if (!document.hidden) synchronizuj(); });
setInterval(() => { if (zmiany && !document.hidden) synchronizuj(); }, 120000);

// ---------- start ----------
function zbuduj(dod) {
  for (const u of Object.values(obrazyUrl)) URL.revokeObjectURL(u);
  obrazyUrl = {};
  if (dod) for (const [n, b64] of Object.entries(dod.obrazki)) obrazyUrl[n] = URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/png' }));
  dodOtwarte = !!dod;
  baza = L.zbudujBaze(cmkJson, dod ? dod.pytania : [], FLAGI, SWIATLA);
}
const b64 = (u8) => btoa(String.fromCharCode(...u8)), zB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function otworzZapisanym() {
  const k = localStorage.getItem(KLUCZ_DOD);
  if (!k || !dodBufor) return null;
  try { return await L.odszyfruj(dodBufor, zB64(k)); } catch { return null; } // np. po zmianie hasła
}
let trwa = false;
async function odblokuj(f) {
  if (trwa) return;
  trwa = true;
  const btn = f.querySelector('.btn'); btn.disabled = true; btn.textContent = 'Sprawdzam hasło…';
  let dod = null, klucz;
  try { klucz = await L.kluczZHasla(f.haslo.value, L.solPliku(dodBufor)); dod = await L.odszyfruj(dodBufor, klucz); } catch { /* złe hasło */ }
  trwa = false;
  if (!dod) { app.innerHTML = ekranOdblokuj('Nieprawidłowe hasło. Sprawdź je i spróbuj jeszcze raz.'); app.querySelector('input').focus(); return; }
  try { localStorage.setItem(KLUCZ_DOD, b64(klucz)); } catch { /* bez zapisu hasło trzeba będzie wpisać ponownie */ }
  zbuduj(dod);
  if (location.hash === '#/z/dod') rysuj(); else location.replace('#/z/dod');
}

try {
  const [cmk, bin] = await Promise.all([fetch('pytania.json').then((r) => { if (!r.ok) throw new Error('pytania.json'); return r.json(); }), fetch('dodatkowe.bin').then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)]);
  cmkJson = cmk; dodBufor = bin;
  zbuduj(await otworzZapisanym());
  st = wczytaj();
  if (st.sesja && !st.sesja.ids.every(znane)) st.sesja = null;
  motyw(); rysuj();
  synchronizuj();
} catch (e) {
  console.error(e);
  app.innerHTML = '<p class="ladowanie">Nie udało się wczytać pytań. Połącz się z internetem i otwórz aplikację ponownie.</p>';
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((e) => console.error(e));
navigator.storage?.persist?.();
