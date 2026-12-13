/**
 * Stáhne obálky komiksů z Wikipedie (hlavní obrázek článku) do public/komiksy/
 * a zapíše mapu do src/data/komiksy/obalky.json.
 *
 *   npm run obalky-komiksu             stáhne chybějící
 *   npm run obalky-komiksu -- --znovu  zkusí znovu i komiksy, u kterých se obálka nenašla
 *
 * Článek bere z pole `wiki` komiksu ('en:Akira (manga)'); bez něj zkusí vyhledávání podle názvu.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { DavkaKomiksu, Komiks } from '../src/data/komiksy/types';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = join(root, 'src', 'data', 'komiksy');
const outDir = join(root, 'public', 'komiksy');
const mapaSoubor = join(dataDir, 'obalky.json');
const znovu = process.argv.includes('--znovu');
const UA = 'SciFiWeb/0.1 (https://github.com/mhudakcz/SciFiWeb)';

type Zaznam = { soubor: string; zdroj: string } | null;
const mapa: Record<string, Zaznam> = existsSync(mapaSoubor) ? JSON.parse(readFileSync(mapaSoubor, 'utf8')) : {};

const komiksy: Komiks[] = [];
for (const f of readdirSync(dataDir).filter((f) => /^davka-.*\.ts$/.test(f)).sort()) {
  const m = (await import(pathToFileURL(join(dataDir, f)).href)) as { davka: DavkaKomiksu };
  komiksy.push(...m.davka.komiksy);
}

async function wiki(jazyk: string, params: Record<string, string>) {
  const url = new URL(`https://${jazyk}.wikipedia.org/w/api.php`);
  for (const [k, v] of Object.entries({ format: 'json', formatversion: '2', ...params })) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`Wikipedie ${res.status}`);
  return res.json();
}

/** Stránka → URL náhledu jejího hlavního obrázku (bez SVG log). */
async function obrazek(jazyk: string, titul: string) {
  const r = await wiki(jazyk, { action: 'query', titles: titul, prop: 'pageprops', redirects: '1' });
  const page = r.query?.pages?.[0];
  const soubor: string | undefined = page?.pageprops?.page_image ?? page?.pageprops?.page_image_free;
  if (!soubor || /\.svg$/i.test(soubor)) return null;
  const i = await wiki(jazyk, { action: 'query', titles: `File:${soubor}`, prop: 'imageinfo', iiprop: 'url', iiurlwidth: '500' });
  const info = i.query?.pages?.[0]?.imageinfo?.[0];
  if (!info) return null;
  return { url: info.thumburl ?? info.url, zdroj: `https://${jazyk}.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}` };
}

const pauza = (ms: number) => new Promise((r) => setTimeout(r, ms));

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Záloha bez pole `wiki`: vyhledávání v anglické Wikipedii, jen článek se shodným názvem. */
async function hledej(k: Komiks) {
  const jmeno = k.original ?? k.nazev;
  const druh = k.forma === 'manga' ? 'manga' : 'comic';
  const r = await wiki('en', { action: 'query', list: 'search', srsearch: `${jmeno} ${druh}`, srlimit: '5' });
  const shoda = (r.query?.search ?? []).find((s: { title: string }) => norm(s.title) === norm(jmeno));
  return shoda ? obrazek('en', shoda.title) : null;
}

// Ruční kontrola: hlavní obrázek článku není obálka (fotka autora, pamětní deska, logo seriálu, jiná série)
const VYNECHAT = new Set(['ctyrlistek', 'tytus-romek-i-atomek', 'prophet', 'sweet-tooth', 'tank-girl']);

mkdirSync(outDir, { recursive: true });
const souhrn = { ok: 0, preskoceno: 0, nenalezeno: 0 };
for (const k of komiksy) {
  if (VYNECHAT.has(k.slug)) {
    const stary = mapa[k.slug];
    if (stary) rmSync(join(root, 'public', stary.soubor), { force: true });
    mapa[k.slug] = null;
    continue;
  }
  if (k.slug in mapa && (mapa[k.slug] || !znovu)) {
    souhrn.preskoceno++;
    continue;
  }
  let vysledek: Awaited<ReturnType<typeof obrazek>> = null;
  try {
    if (k.wiki) {
      const [jazyk, ...zbytek] = k.wiki.split(':');
      vysledek = await obrazek(jazyk, zbytek.join(':'));
    }
    if (!vysledek) vysledek = await hledej(k);
  } catch (e) {
    console.log(`chyba       ${k.nazev}: ${(e as Error).message}`);
    continue;
  }
  if (!vysledek) {
    mapa[k.slug] = null;
    souhrn.nenalezeno++;
    console.log(`nenalezeno  ${k.nazev}${k.wiki ? ` (${k.wiki})` : ''}`);
    continue;
  }
  // Wikimedia omezuje rychlost stahování (429): pauza mezi obrázky a pár opakování
  let img = await fetch(vysledek.url, { headers: { 'User-Agent': UA } });
  for (let pokus = 1; img.status === 429 && pokus <= 4; pokus++) {
    await pauza(5000 * pokus);
    img = await fetch(vysledek.url, { headers: { 'User-Agent': UA } });
  }
  await pauza(1500);
  if (!img.ok) {
    console.log(`chyba       ${k.nazev}: obrázek ${img.status}`);
    continue;
  }
  const typ = img.headers.get('content-type') ?? '';
  const pripona = typ.includes('png') ? 'png' : typ.includes('webp') ? 'webp' : typ.includes('gif') ? 'gif' : 'jpg';
  const soubor = `/komiksy/${k.slug}.${pripona}`;
  writeFileSync(join(root, 'public', soubor), Buffer.from(await img.arrayBuffer()));
  mapa[k.slug] = { soubor, zdroj: vysledek.zdroj };
  souhrn.ok++;
  console.log(`ok          ${k.nazev}  →  ${vysledek.zdroj}`);
}

const serazene = Object.fromEntries(Object.keys(mapa).sort().map((s) => [s, mapa[s]]));
writeFileSync(mapaSoubor, JSON.stringify(serazene, null, 2) + '\n');
console.log('\nSouhrn:', souhrn);
