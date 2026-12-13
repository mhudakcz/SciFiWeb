/**
 * Dohledá obálky knih v Open Library (https://openlibrary.org/developers/api, bez klíče)
 * a uloží ID obálek do src/data/knihy/obalky.json. Obrázky se nestahují, web je načítá
 * přímo z Covers API (https://covers.openlibrary.org/b/id/<id>-M.jpg).
 *
 *   npm run obalky            – dohledá jen knihy, které v obalky.json ještě nejsou
 *   npm run obalky -- --znovu – zkusí znovu i knihy, u kterých se obálka nenašla
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Davka } from '../src/data/knihy/types';

const DIR = join(import.meta.dirname, '../src/data/knihy');
const SOUBOR = join(DIR, 'obalky.json');
const znovu = process.argv.includes('--znovu');
const UA = 'SciFiWeb/1.0 (fan site; static build script)';

type Zaznam = { id: number; dilo?: string } | null;
const obalky: Record<string, Zaznam> = JSON.parse(await readFile(SOUBOR, 'utf8').catch(() => '{}'));

const soubory = (await readdir(DIR)).filter((f) => /^davka-.*\.ts$/.test(f)).sort();
const knihy = [];
for (const f of soubory) {
  const m = (await import(pathToFileURL(join(DIR, f)).href)) as { davka: Davka };
  const autori = Object.fromEntries(m.davka.autori.map((a) => [a.slug, a]));
  for (const k of m.davka.knihy) knihy.push({ k, autor: autori[k.autor]?.jmeno ?? '' });
}

const bezDiakritiky = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/gi, 'l').toLowerCase();
const cisty = (s: string) =>
  bezDiakritiky(s)
    .replace(/^(the|a|an|la|le|les|der|die|das|el|il) /, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const pauza =(ms: number) => new Promise((r) => setTimeout(r, ms));

async function hledej(params: Record<string, string>, limit = 25) {
  const u = new URL('https://openlibrary.org/search.json');
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  u.searchParams.set('fields', 'key,title,cover_i,author_name,author_alternative_name,first_publish_year,edition_count');
  u.searchParams.set('limit', String(limit));
  for (let pokus = 0; pokus < 3; pokus++) {
    const r = await fetch(u, { headers: { 'User-Agent': UA } });
    if (r.ok) return ((await r.json()) as { docs: any[] }).docs;
    await pauza(2000 * (pokus + 1));
  }
  return [];
}

// Knihy, u kterých Open Library vrací obálku jiného vydání či dílu (ruční kontrola) – nechat generovanou grafiku
const VYNECHAT = new Set(['planeta-opic-kniha', 'legenda-o-galaktickych-hrdinech', 'maddaddam', 'binti']);

let nove = 0;
let nic = 0;
for (const { k, autor } of knihy) {
  if (VYNECHAT.has(k.slug)) {
    obalky[k.slug] = null;
    continue;
  }
  if (k.slug in obalky && (obalky[k.slug] || !znovu)) continue;
  const title = k.olHledat?.title ?? k.original ?? k.nazev;
  const author = k.olHledat?.author ?? autor;
  const slova = bezDiakritiky(author).split(/\s+/);
  const prijmeni = slova[slova.length - 1];

  // Název díla v Open Library musí odpovídat některému z našich názvů (jinak hrozí obálka jiné knihy téhož autora)
  const nazvy = [title, k.original, k.nazev].filter(Boolean).map((s) => cisty(s!));
  const sedi = (t: string) => {
    const c = cisty(t);
    const hlavni = cisty(t.split(/[:(]/)[0]);
    return nazvy.some((n) => n.length > 1 && (c.startsWith(n) || (hlavni.length > 2 && n.startsWith(hlavni)) || hlavni === n));
  };
  // Autor sedí, když obsahuje příjmení; jména v cizím písmu (čínsky, rusky…) přijmeme a spoléháme na shodu názvu
  const autorSedi = (x: any) =>
    [...(x.author_name ?? []), ...(x.author_alternative_name ?? [])].some(
      (a: string) => bezDiakritiky(a).includes(prijmeni) || !/[a-z]/.test(bezDiakritiky(a)),
    );
  // Jen díla, kde sedí příjmení autora i název; z nich to s nejvíc vydáními (obvykle správné dílo, ne studijní příručka)
  const vyber = (docs: any[]) =>
    docs
      .filter((d) => d.cover_i && sedi(d.title ?? '') && autorSedi(d))
      .sort((a, b) => (b.edition_count ?? 0) - (a.edition_count ?? 0))[0];

  // 1) hledání díla podle všech variant názvu (anglický, původní, český)
  const varianty = [...new Set([title, k.original, k.nazev].filter(Boolean) as string[])];
  const dotazy: Record<string, string>[] = [
    ...varianty.flatMap((t) => [{ title: t, author }, { title: t, author: prijmeni }]),
    { q: `${title} ${prijmeni}` },
  ];
  let d: any;
  for (const p of dotazy) {
    d = vyber(await hledej(p));
    if (d) break;
    await pauza(400);
  }
  let vysledek: Zaznam = d ? { id: d.cover_i, dilo: d.key } : null;

  // 2) všechna díla autora: dílo se shodným názvem, a když nemá obálku, obálka některého z jeho vydání
  if (!vysledek) {
    const dila = (await hledej({ author: prijmeni }, 200)).filter(
      (x) => sedi(x.title ?? '') && autorSedi(x),
    );
    dila.sort((a, b) => (b.edition_count ?? 0) - (a.edition_count ?? 0));
    for (const dilo of dila.slice(0, 3)) {
      if (dilo.cover_i) {
        vysledek = { id: dilo.cover_i, dilo: dilo.key };
        d = dilo;
        break;
      }
      await pauza(400);
      const r = await fetch(`https://openlibrary.org${dilo.key}/editions.json?limit=100`, { headers: { 'User-Agent': UA } });
      if (!r.ok) continue;
      const vyd = ((await r.json()) as { entries: any[] }).entries.find((e) => (e.covers ?? []).some((c: number) => c > 0));
      if (vyd) {
        vysledek = { id: vyd.covers.find((c: number) => c > 0), dilo: dilo.key };
        d = { title: `${dilo.title} – vydání ${vyd.key}`, key: dilo.key };
        break;
      }
    }
  }
  obalky[k.slug] = vysledek;
  if (d) nove++;
  else nic++;
  console.log(`${d ? '✓' : '✗'} ${k.slug}  ←  ${title} / ${author}${d ? `  (${d.title}, ${d.key})` : ''}`);
  await writeFile(SOUBOR, JSON.stringify(obalky, null, 2) + '\n');
  await pauza(400);
}

// Seřadit klíče a uložit
const serazene = Object.fromEntries(Object.keys(obalky).sort().map((s) => [s, obalky[s]]));
await writeFile(SOUBOR, JSON.stringify(serazene, null, 2) + '\n');
console.log(`Hotovo: ${nove} nových obálek, ${nic} nenalezeno, celkem ${Object.values(obalky).filter(Boolean).length}/${knihy.length}.`);
