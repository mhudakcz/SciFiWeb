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

async function hledej(params: Record<string, string>) {
  const u = new URL('https://openlibrary.org/search.json');
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  u.searchParams.set('fields', 'key,title,cover_i,author_name,first_publish_year,edition_count');
  u.searchParams.set('limit', '25');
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
    return nazvy.some((n) => n.length > 1 && (c.startsWith(n) || n.startsWith(hlavni) || hlavni === n));
  };
  // Jen díla, kde sedí příjmení autora i název; z nich to s nejvíc vydáními (obvykle správné dílo, ne studijní příručka)
  const vyber = (docs: any[]) =>
    docs
      .filter((d) => d.cover_i && sedi(d.title ?? '') && (d.author_name ?? []).some((a: string) => bezDiakritiky(a).includes(prijmeni)))
      .sort((a, b) => (b.edition_count ?? 0) - (a.edition_count ?? 0))[0];

  let d = vyber(await hledej({ title, author }));
  for (const p of [{ title, author: prijmeni }, { q: `${title} ${prijmeni}` }, ...(k.original && k.original !== title ? [{ title: k.original, author: prijmeni }] : [])]) {
    if (d) break;
    await pauza(400);
    d = vyber(await hledej(p));
  }
  obalky[k.slug] = d ? { id: d.cover_i, dilo: d.key } : null;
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
