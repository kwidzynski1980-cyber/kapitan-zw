import * as L from './logika.js';

const KLUCZ = 'kapitan-zw-1';
const app = document.getElementById('app');
const okno = document.getElementById('okno');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pyt = (n) => L.odmiana(n, 'pytanie', 'pytania', 'pytań');

let baza, st, instalacja = null, ostatniTyk = Date.now(), zapisBlad = false;

// ---------- zapis ----------
function wczytaj() {
  try {
    const d = JSON.parse(localStorage.getItem(KLUCZ));
    if (d && d.v === 1) return { ...L.pustyStan(), ...d };
  } catch { /* uszkodzony zapis: zaczynamy od nowa */ }
  return L.pustyStan();
}
function zapisz() {
  try { localStorage.setItem(KLUCZ, JSON.stringify(st)); zapisBlad = false; } catch { zapisBlad = true; }
}

// ---------- drobne elementy ----------
const IK = {
  wstecz: '<path d="M15 5l-7 7 7 7"/>', dalej: '<path d="M9 5l7 7-7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  flaga: '<path d="M6 21V4h11l-2.5 4L17 12H6"/>', uwaga: '<path d="M12 4L2.8 20h18.4zM12 10v4.5M12 17.2v.1"/>',
  dzialy: '<path d="M4 6h16M4 12h16M4 18h16"/>', bledy: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.3v.1"/>', postepy: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
};
const ik = (n, r = 24) => `<svg aria-hidden="true" width="${r}" height="${r}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IK[n]}</svg>`;
const gora = (tytul, cel, prawo = '') => `<header class="gora"><a class="ik" href="${cel}" aria-label="Wróć">${ik('wstecz')}</a><div class="t">${esc(tytul)}</div>${prawo}</header>`;
const nav = (a) => `<nav aria-label="Menu">${[['Działy', '#/', 'dzialy'], ['Błędy', '#/bledy', 'bledy'], ['Postępy', '#/postepy', 'postepy']]
  .map(([n, h, i]) => `<a href="${h}"${n === a ? ' aria-current="page"' : ''}>${ik(i)}${n}</a>`).join('')}</nav>`;
const tor = (c, maly) => `<div class="tor${maly ? ' c' : ''}"><i style="width:${(100 * c.opanowane) / c.razem}%"></i>${maly ? '' : `<i style="width:${(100 * c.powtorka) / c.razem}%"></i>`}</div>`;
const FALE = '<svg aria-hidden="true" width="390" height="190" viewBox="0 0 390 190" fill="none"><path d="M390 0H236c-14 26 8 42 34 50 34 10 30 40 58 54 22 11 44 6 62 2z" fill="var(--sea2)"/><path d="M390 0H300c-6 18 12 24 28 30 24 9 26 30 62 34z" fill="var(--sand)"/><path d="M206 0c-16 34 10 56 42 66 34 11 28 42 62 58 30 13 56 8 80 2M170 0c-18 44 14 72 52 84 36 12 34 44 72 60 34 13 66 8 96 2" stroke="var(--mut)" stroke-opacity=".45"/></svg>';
const trescOdp = (t) => (t.trim() ? esc(t) : '<i>brak treści w materiale źródłowym</i>');

function ostrzezenie(p) {
  const o = p.ostrzezenie;
  if (!o) return '';
  const t = o.poziom === 'dyskusyjne' ? 'Odpowiedź dyskusyjna' : 'Klucz może być błędny';
  return `<section class="ostrz" aria-label="Ostrzeżenie">${ik('uwaga')}<div><b>${t}</b><p>${esc(o.tekst)}</p><p>${o.sugerowana ? `Sugerowana odpowiedź: <b>${o.sugerowana}</b>. ` : ''}Punkt liczymy według klucza.</p></div></section>`;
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

// ---------- zakresy i sesje ----------
const wszystkie = () => baza.dzialy.flatMap((d) => d.ids);
function zakres(z) {
  if (z === 'f1' || z === 'f2') { const f = +z[1]; return { tytul: `Funkcja ${f}`, ids: baza.dzialy.filter((d) => d.funkcja === f).flatMap((d) => d.ids) }; }
  const d = /^\d$/.test(z) ? baza.dzialy[+z] : null;
  return d ? { tytul: d.nazwa, ids: d.ids } : { tytul: 'Wszystkie działy', ids: wszystkie() };
}
const doPowtorki = () => wszystkie().filter((id) => L.status(st.q[id], Date.now()) === 'powtorka');

async function start(rodzaj, tytul, ids, powrot) {
  if (!ids.length) return;
  if (st.sesja?.rodzaj === 'egzamin' && !(await pytaj('Porzucić egzamin?', `Masz niedokończony egzamin: ${st.sesja.tytul}. Jego odpowiedzi przepadną.`, 'Porzuć'))) return;
  st.sesja = { rodzaj, tytul, powrot, ids, i: 0, odp: {}, flagi: [], czas: 0 };
  ostatniTyk = Date.now();
  zapisz();
  if (location.hash === '#/sesja') rysuj(); else if (/^#\/wynik/.test(location.hash)) location.replace('#/sesja'); else location.hash = '#/sesja';
}

function zakoncz() {
  const s = st.sesja, teraz = Date.now();
  if (s.rodzaj === 'egzamin') for (const id of s.ids) if (s.odp[id]) st.q[id] = L.ocen(st.q[id], s.odp[id] === baza.pytania[id].klucz, teraz);
  const r = { ts: teraz, czas: s.czas, tytul: s.tytul, rodzaj: s.rodzaj, ids: s.rodzaj === 'nauka' ? s.ids.filter((id) => s.odp[id]) : s.ids, odp: s.odp };
  if (s.rodzaj === 'egzamin') st.egzaminy = [r, ...st.egzaminy].slice(0, 50);
  st.ostatnia = r; st.sesja = null;
  zapisz();
  location.replace(`#/wynik/${r.ts}`);
}

// ---------- ekrany ----------
function ekranDzialy() {
  const t = Date.now(), c = L.policz(wszystkie(), st.q, t), s = st.sesja;
  const grupa = (f) => `<section class="grupa full"><h2>Funkcja ${f}</h2><ul class="lista">${baza.dzialy.filter((d) => d.funkcja === f).map((d) => {
    const k = L.policz(d.ids, st.q, t);
    return `<li><a class="wiersz" href="#/dzial/${d.i}"><span><span class="para"><b>${esc(d.nazwa)}</b><span aria-label="${k.opanowane} z ${k.razem} opanowane">${k.opanowane} / ${k.razem}</span></span>${tor(k, true)}</span>${ik('dalej', 20)}</a></li>`;
  }).join('')}</ul></section>`;
  return `<header class="hero">${FALE}<div><h1 tabindex="-1">Kapitan żeglugi wielkiej</h1><p>${c.opanowane} z ${c.razem} pytań opanowane</p></div></header>
  <main>${s ? `<section class="kom"><p><b>${s.rodzaj === 'egzamin' ? 'Niedokończony egzamin' : 'Niedokończona nauka'}</b><br>${esc(s.tytul)}, pytanie ${s.i + 1} z ${s.ids.length}</p><a class="btn" href="#/sesja">Wróć do pytań</a></section>` : ''}
  <div class="rzad"><a class="btn g" href="#/egzamin">Egzamin próbny</a><button class="btn" data-a="powtorka"${c.powtorka ? '' : ' disabled'}>Powtórka: ${c.powtorka}</button></div>
  ${grupa(1)}${grupa(2)}
  ${instalacja ? '<button class="btn" data-a="instaluj">Dodaj do ekranu głównego</button>' : ''}</main>${nav('Działy')}`;
}

function wyborIlosci(max) {
  const o = [10, 20, 30].filter((n) => n < max).concat(max);
  const d = o.includes(20) ? 20 : o[0];
  return `<fieldset><legend>Liczba pytań</legend><div class="ile">${o.map((n) => `<label><input type="radio" name="ile" value="${n}"${n === d ? ' checked' : ''}>${n}</label>`).join('')}</div></fieldset>`;
}
const opcja = (nazwa, w, t, opis, zazn, wyl) => `<label class="wybor"><input type="radio" name="${nazwa}" value="${w}"${zazn ? ' checked' : ''}${wyl ? ' disabled' : ''}><span><b>${esc(t)}</b>${opis ? `<small>${esc(opis)}</small>` : ''}</span></label>`;
const LOSOWO = '<label class="przel">Losowa kolejność pytań<input type="checkbox" name="losowo" checked></label>';

function ekranDzial(i) {
  const d = baza.dzialy[i];
  if (!d) return ekranDzialy();
  const c = L.policz(d.ids, st.q, Date.now());
  return `${gora('Działy', '#/')}<form data-f="dzial" data-z="${i}" style="display:contents"><main><div><h1 class="duzy" tabindex="-1" style="margin-bottom:12px">${esc(d.nazwa)}</h1>${tor(c)}
  <div class="licz"><span><b style="color:var(--acc)">${c.opanowane}</b> opanowane</span><span><b>${c.powtorka}</b> do powtórki</span><span><b>${c.nowe}</b> ${L.odmiana(c.nowe, 'nowe', 'nowe', 'nowych')}</span></div></div>
  <fieldset><legend>Tryb</legend>${opcja('tryb', 'nauka', 'Nauka', 'Poprawna odpowiedź od razu po wyborze', true)}${opcja('tryb', 'egzamin', 'Egzamin próbny', 'Wynik na końcu, próg zaliczenia 60%')}${opcja('tryb', 'bledy', 'Tylko błędy', c.bledy ? `${c.bledy} ${pyt(c.bledy)} z ostatnią odpowiedzią złą` : 'Brak błędów w tym dziale', false, !c.bledy)}</fieldset>
  <div id="ile">${wyborIlosci(c.razem)}</div>${LOSOWO}</main><div class="dol"><button class="btn g">Rozpocznij</button></div></form>`;
}

function ekranEgzamin() {
  const o = [['all', 'Wszystkie działy'], ['f1', 'Funkcja 1'], ['f2', 'Funkcja 2'], ...baza.dzialy.map((d) => [String(d.i), d.nazwa])];
  return `${gora('Działy', '#/')}<form data-f="egzamin" style="display:contents"><main><div><h1 class="duzy" tabindex="-1">Egzamin próbny</h1><p style="margin-top:8px">Wynik na końcu, próg zaliczenia 60%.</p></div>
  <div id="ile">${wyborIlosci(wszystkie().length)}</div><fieldset><legend>Zakres</legend>${o.map(([w, t], k) => opcja('zakres', w, t, `${zakres(w).ids.length} ${pyt(zakres(w).ids.length)}`, !k)).join('')}</fieldset></main><div class="dol"><button class="btn g">Rozpocznij</button></div></form>`;
}

function ekranSesja() {
  const s = st.sesja;
  if (!s) return ekranDzialy();
  const id = s.ids[s.i], p = baza.pytania[id], odp = s.odp[id], egz = s.rodzaj === 'egzamin', ost = s.i === s.ids.length - 1;
  const pokaz = !egz && !!odp;
  const opcje = Object.entries(p.odpowiedzi).map(([l, t]) => {
    let k = '', em = '';
    if (egz && odp === l) k = 'wyb';
    if (pokaz && l === p.klucz) { k = 'ok'; em = `✓ ${p.ostrzezenie ? 'Odpowiedź według klucza' : 'Poprawna odpowiedź'}`; } else if (pokaz && l === odp) { k = 'zle'; em = '✕ Twoja odpowiedź'; }
    return `<button type="button" class="o ${k}" data-a="odp" data-l="${l}"${egz ? ` aria-pressed="${odp === l}"` : ''}${pokaz || !t.trim() ? ' disabled' : ''}><b>${l}</b><span>${trescOdp(t)}${em ? `<em>${em}</em>` : ''}</span></button>`;
  }).join('');
  const pas = `<div class="pasek" role="progressbar" aria-label="Postęp" aria-valuemin="1" aria-valuemax="${s.ids.length}" aria-valuenow="${s.i + 1}"><i style="width:${(100 * (s.i + 1)) / s.ids.length}%"></i></div>`;
  const dzial = baza.dzialy[p.dzial].nazwa;
  if (egz) {
    const f = s.flagi.includes(id);
    return `<header class="gora egz"><div class="t">Egzamin próbny<small>${esc(dzial)}</small></div><div class="p"><b>${s.i + 1} z ${s.ids.length}</b>czas <span id="czas">${L.czas(s.czas)}</span></div></header>${pas}
    <main><h1 class="pyt" tabindex="-1">${esc(p.tresc)}</h1><div class="odp">${opcje}</div><div><button type="button" class="chip" data-a="flaga" aria-pressed="${f}">${ik('flaga', 18)}${f ? 'Oznaczone' : 'Oznacz'}</button></div>
    <section aria-label="Numery pytań" class="siatka">${s.ids.map((x, k) => `<button type="button" data-a="skok" data-i="${k}" class="${s.odp[x] ? 'jest' : ''}${s.flagi.includes(x) ? ' fl' : ''}" aria-label="Pytanie ${k + 1}${s.odp[x] ? ', z odpowiedzią' : ''}${s.flagi.includes(x) ? ', oznaczone' : ''}"${k === s.i ? ' aria-current="true"' : ''}>${k + 1}</button>`).join('')}</section></main>
    <div class="dol"><div class="rzad"><button class="btn${ost ? ' g' : ''}" data-a="koniec">Zakończ</button>${ost ? '' : '<button class="btn g" data-a="nast">Dalej</button>'}</div></div>`;
  }
  let info = 'Wybierz odpowiedź.';
  if (pokaz) {
    const dni = Math.round((st.q[id].t - Date.now()) / L.DZIEN);
    info = odp === p.klucz ? `Dobrze. Pytanie wróci za ${dni} dni.` : 'Pytanie trafiło do powtórki.';
  }
  return `${gora(dzial, s.powrot, `<div class="p">${s.i + 1} z ${s.ids.length}</div>`)}${pas}<main><h1 class="pyt" tabindex="-1">${esc(p.tresc)}</h1><div class="odp">${opcje}</div>${pokaz ? ostrzezenie(p) : ''}</main>
  <div class="dol"><p role="status">${info}</p><button class="btn g" data-a="${ost ? 'koniec' : 'nast'}"${pokaz ? '' : ' disabled'}>${ost ? 'Zakończ' : 'Następne pytanie'}</button></div>`;
}

function pozycja(id, odp) {
  const p = baza.pytania[id], o = odp?.[id];
  return `<li class="blad"><h3>${esc(p.tresc)}</h3>${o === p.klucz ? '' : `<div class="l tbad">${ik('x', 18)}<span>${odp ? (o ? `${o}. ${trescOdp(p.odpowiedzi[o])}` : 'Brak odpowiedzi') : ''}</span></div>`}<div class="l tok">${ik('ok', 18)}<span>${p.klucz}. ${trescOdp(p.odpowiedzi[p.klucz])}</span></div>${ostrzezenie(p)}</li>`;
}

let pokazWszystkie = false;
function ekranWynik(ts) {
  const r = st.ostatnia?.ts === ts ? st.ostatnia : st.egzaminy.find((e) => e.ts === ts);
  if (!r || !r.ids.length) return ekranDzialy();
  const w = L.wynik(r.ids, r.odp, baza.pytania), egz = r.rodzaj === 'egzamin';
  const widoczne = pokazWszystkie ? w.bledne : w.bledne.slice(0, 2), reszta = w.bledne.length - widoczne.length;
  const sporne = r.ids.filter((id) => baza.pytania[id].ostrzezenie && !w.bledne.includes(id));
  return `${gora(`${egz ? 'Egzamin próbny' : 'Nauka'}: ${r.tytul}`, '#/')}<main><div><h1 class="duzy ${egz ? (w.zaliczony ? 'tok' : 'tbad') : ''}" style="font-size:40px" tabindex="-1">${egz ? (w.zaliczony ? 'Zaliczony' : 'Niezaliczony') : 'Koniec nauki'}</h1>
  <p style="margin:8px 0 18px;font-size:17px">${w.ok} z ${w.razem} poprawnych (${w.procent}%), czas ${L.czas(r.czas)}</p>
  <div class="prog"><i class="${egz && !w.zaliczony ? 'bbad' : 'bok'}" style="width:${(100 * w.ok) / w.razem}%"></i>${egz ? '<u></u>' : ''}</div>${egz ? '<p>próg 60%</p>' : ''}</div>
  ${w.bledne.length ? `<section class="full"><h2 class="s" style="padding:0 16px 10px">Błędne odpowiedzi (${w.bledne.length})</h2><ul class="lista">${widoczne.map((id) => pozycja(id, r.odp)).join('')}</ul>${reszta ? `<button class="link" style="padding:0 16px" data-a="wszystkie">Pokaż pozostałe ${reszta}</button>` : ''}</section>` : '<p>Wszystkie odpowiedzi poprawne.</p>'}
  ${sporne.length ? `<section class="full"><h2 class="s" style="padding:0 16px 10px">Pytania z ostrzeżeniem (${sporne.length})</h2><ul class="lista">${sporne.map((id) => pozycja(id, r.odp)).join('')}</ul></section>` : ''}</main>
  <div class="dol"><div class="rzad"><a class="btn" href="#/">Działy</a><button class="btn g" data-a="powtorzbledy" data-ts="${ts}"${w.bledne.length ? '' : ' disabled'}>Powtórz błędy</button></div></div>`;
}

function ekranBledy() {
  const ids = wszystkie().filter((id) => L.czyBlad(st.q[id]));
  return `<main style="padding-top:calc(26px + env(safe-area-inset-top))"><div><h1 class="duzy" tabindex="-1">Błędy</h1><p style="margin-top:6px;font-size:17px">${ids.length ? `${ids.length} ${pyt(ids.length)} z ostatnią odpowiedzią złą. Znikają stąd po poprawnej odpowiedzi.` : 'Nie masz teraz błędów. Pytania z błędną odpowiedzią pojawią się tutaj.'}</p></div>
  ${ids.length ? `<button class="btn g" data-a="bledy">Powtórz błędy</button>${baza.dzialy.map((d) => { const x = d.ids.filter((id) => ids.includes(id)); return x.length ? `<section class="grupa full"><h2>${esc(d.nazwa)} (${x.length})</h2><ul class="lista">${x.map((id) => `<li class="blad"><h3>${esc(baza.pytania[id].tresc)}</h3></li>`).join('')}</ul></section>` : ''; }).join('')}` : ''}</main>${nav('Błędy')}`;
}

function ekranPostepy() {
  const t = Date.now(), c = L.policz(wszystkie(), st.q, t);
  const data = new Intl.DateTimeFormat('pl', { day: 'numeric', month: 'long' });
  return `<main style="padding-top:calc(26px + env(safe-area-inset-top))"><div><h1 class="duzy" tabindex="-1">Postępy</h1><p style="margin-top:6px;font-size:17px">${c.opanowane} z ${c.razem} pytań opanowane</p></div>
  <section><ul class="stos">${baza.dzialy.map((d) => { const k = L.policz(d.ids, st.q, t); return `<li><div class="para" style="margin-bottom:6px"><b style="font-size:16px">${esc(d.nazwa)}</b><span style="font-size:16px">${Math.round((100 * k.opanowane) / k.razem)}%</span></div>${tor(k)}</li>`; }).join('')}</ul>
  <div class="leg"><span><i style="background:var(--acc)"></i>opanowane</span><span><i style="background:var(--sea2)"></i>do powtórki</span><span><i style="background:var(--track)"></i>nowe</span></div></section>
  <section class="full"><h2 class="s" style="padding:0 16px 9px">Ostatnie egzaminy próbne</h2>${st.egzaminy.length ? `<ul class="lista">${st.egzaminy.slice(0, 10).map((e) => { const w = L.wynik(e.ids, e.odp, baza.pytania); return `<li><a class="wiersz" href="#/wynik/${e.ts}"><span><b style="font-weight:600">${esc(e.tytul)}</b><br><small style="color:var(--mut);font-size:14px">${data.format(e.ts)}</small></span><span class="${w.zaliczony ? 'tok' : 'tbad'}" style="flex:none;text-align:right;font-weight:600">${w.procent}%<br><small style="font-size:14px">${w.zaliczony ? 'zaliczony' : 'niezaliczony'}</small></span>${ik('dalej', 20)}</a></li>`; }).join('')}</ul>` : '<p style="padding:0 16px">Nie masz jeszcze żadnego egzaminu.</p>'}</section>
  <fieldset><legend>Wygląd</legend><div class="ile" style="grid-template-columns:repeat(3,1fr)">${[['auto', 'Jak telefon'], ['jasny', 'Jasny'], ['ciemny', 'Ciemny']].map(([w, n]) => `<label><input type="radio" name="motyw" value="${w}"${st.motyw === w ? ' checked' : ''}>${n}</label>`).join('')}</div></fieldset>
  <section><h2 class="s">Kopia zapasowa</h2><p style="margin:6px 0 12px;color:var(--mut)">Postępy są zapisane tylko w tym telefonie. Plik z kopią pozwoli je odzyskać.</p><div class="rzad"><button class="btn" data-a="eksport">Zapisz kopię</button><button class="btn" data-a="import">Wczytaj kopię</button></div><input type="file" id="plik" accept="application/json,.json" hidden>
  <button class="link tbad" style="margin-top:8px" data-a="wyczysc">Usuń wszystkie postępy</button></section></main>${nav('Postępy')}`;
}

// ---------- rysowanie ----------
let poprzedni = '';
function rysuj(zostan = false) {
  const h = location.hash || '#/', cz = h.slice(2).split('/');
  if (h !== poprzedni) pokazWszystkie = false;
  const y = scrollY;
  const html = cz[0] === 'dzial' ? ekranDzial(+cz[1]) : cz[0] === 'egzamin' ? ekranEgzamin() : cz[0] === 'sesja' ? ekranSesja() : cz[0] === 'wynik' ? ekranWynik(+cz[1]) : cz[0] === 'bledy' ? ekranBledy() : cz[0] === 'postepy' ? ekranPostepy() : ekranDzialy();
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
  powtorka: () => start('nauka', 'Powtórka', L.tasuj(doPowtorki()), '#/'),
  bledy: () => start('nauka', 'Błędy', L.tasuj(wszystkie().filter((id) => L.czyBlad(st.q[id]))), '#/bledy'),
  powtorzbledy: (b) => { const ts = +b.dataset.ts, r = st.ostatnia?.ts === ts ? st.ostatnia : st.egzaminy.find((e) => e.ts === ts); return start('nauka', 'Błędy', L.wynik(r.ids, r.odp, baza.pytania).bledne, '#/'); },
  wszystkie: () => { pokazWszystkie = true; rysuj(true); },
  odp: (b) => {
    const s = st.sesja, id = s.ids[s.i], l = b.dataset.l;
    if (s.rodzaj === 'nauka') { if (s.odp[id]) return; st.q[id] = L.ocen(st.q[id], l === baza.pytania[id].klucz, Date.now()); }
    s.odp[id] = l; zapisz(); rysuj(true);
    const cel = s.rodzaj === 'nauka' ? app.querySelector('.dol .btn') : app.querySelector(`[data-l="${l}"]`);
    cel?.focus({ preventScroll: true });
    if (s.rodzaj === 'nauka') app.querySelector('main .ostrz')?.scrollIntoView({ block: 'nearest' });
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
    const { v, q, egzaminy, motyw: m } = st, a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ v, q, egzaminy, motyw: m })], { type: 'application/json' }));
    a.download = `kapitan-kopia-${new Date().toISOString().slice(0, 10)}.json`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  import: () => document.getElementById('plik').click(),
  wyczysc: async () => { if (await pytaj('Usunąć postępy?', 'Usuniemy wyniki, błędy i egzaminy. Nie da się tego cofnąć.', 'Usuń')) { st = { ...L.pustyStan(), motyw: st.motyw }; zapisz(); rysuj(); } },
};
app.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) akcje[b.dataset.a](b); });

app.addEventListener('change', async (e) => {
  const t = e.target, f = t.closest('form');
  if (t.name === 'motyw') { st.motyw = t.value; zapisz(); motyw(); }
  if (t.name === 'zakres') f.querySelector('#ile').innerHTML = wyborIlosci(zakres(t.value).ids.length);
  if (t.name === 'tryb') { const d = baza.dzialy[+f.dataset.z]; f.querySelector('#ile').innerHTML = wyborIlosci(t.value === 'bledy' ? L.policz(d.ids, st.q, Date.now()).bledy : d.ids.length); }
  if (t.id === 'plik' && t.files[0]) {
    let nowy;
    try { nowy = L.wczytajKopie(await t.files[0].text(), baza.pytania); } catch { t.value = ''; await pytaj('Nie można wczytać pliku', 'To nie jest kopia zapasowa z tej aplikacji.', 'OK', null); return; }
    t.value = '';
    const n = Object.keys(nowy.q).length;
    if (await pytaj('Wczytać kopię?', `Kopia ma postępy dla ${n} pytań. Zastąpi obecne postępy.`, 'Wczytaj')) { st = nowy; zapisz(); motyw(); rysuj(); }
  }
});

app.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target, d = new FormData(f), z = zakres(f.dataset.f === 'dzial' ? f.dataset.z : d.get('zakres'));
  const tryb = d.get('tryb') || 'egzamin', losowo = f.dataset.f === 'egzamin' || d.has('losowo');
  start(tryb === 'egzamin' ? 'egzamin' : 'nauka', z.tytul, L.wybierz({ ids: z.ids, q: st.q, tryb, ile: +d.get('ile'), losowo, teraz: Date.now() }), location.hash);
});

addEventListener('hashchange', () => { if (okno.open) { okno.oncancel(); okno.close(); } rysuj(); });
ciemnyTelefon.addEventListener('change', motyw);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalacja = e; if (baza && (location.hash || '#/') === '#/') rysuj(true); });

// Czas płynie tylko przy widocznym ekranie pytania.
setInterval(() => {
  const t = Date.now(), d = t - ostatniTyk; ostatniTyk = t;
  if (!st?.sesja || document.hidden || location.hash !== '#/sesja' || d > 5000) return;
  st.sesja.czas += d;
  const el = document.getElementById('czas'); if (el) el.textContent = L.czas(st.sesja.czas);
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden && st) zapisz(); });

// ---------- start ----------
try {
  baza = L.zbudujBaze(await (await fetch('pytania.json')).json());
  st = wczytaj();
  if (st.sesja && !st.sesja.ids.every((id) => baza.pytania[id])) st.sesja = null;
  motyw(); rysuj();
} catch (e) {
  console.error(e);
  app.innerHTML = '<p class="ladowanie">Nie udało się wczytać pytań. Połącz się z internetem i otwórz aplikację ponownie.</p>';
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((e) => console.error(e));
navigator.storage?.persist?.();
