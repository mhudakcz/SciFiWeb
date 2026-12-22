/**
 * Ukázky ke komiksům: vybrané obrázky z článků na Wikipedii (panely, stránky, postavy)
 * a obálky dalších dílů z Open Library. Zmenšené je uloží do public/komiksy/ukazky/
 * a seznam zapíše do src/data/komiksy/ukazky.json.
 *
 *   npm run ukazky-komiksu             doplní komiksy, které ukázky ještě nemají
 *   npm run ukazky-komiksu -- --znovu  vybere znovu u všech
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import type { DavkaKomiksu, Komiks, Tvurce } from '../src/data/komiksy/types';

const POCET = 6;
const UA = { headers: { 'User-Agent': 'SciFiWeb/1.0 (fan site build script)' } };
const root = join(import.meta.dirname, '..');
const data = join(root, 'src', 'data', 'komiksy');
const vystup = join(root, 'public', 'komiksy', 'ukazky');
const mapaSoubor = join(data, 'ukazky.json');
const znovu = process.argv.includes('--znovu');

/** Ručně vybrané obrázky z článků na Wikipedii: slug → [soubor, popisek]. */
const WIKI: Record<string, [string, string][]> = {
  'valerian-a-laureline': [['en:Three shingouz, from "The Ghosts of Inverloch".jpg', 'Trojice šingúzů'], ['en:Valerian Astroship.jpg', 'Valerianova časoprostorová loď']],
  'yoko-tsuno': [['fr:Yoko Tsuno - 28 Le Temple des immortels - extrait.png', 'Ukázka z alba Le Temple des immortels']],
  'tintin-cil-mesic': [["en:Tintin magazine's On a Marche sur la Lune.jpg", 'Příběh v časopise Tintin']],
  sillage: [['en:Wake-Sillage censorship.png', 'Panel ve francouzské a americké verzi']],
  'flash-gordon': [['en:Flash Gordon (1934) - Flash and Dale meet Ming.png', 'Flash a Dale poprvé před Mingem (1934)'], ['en:Flash Gordon Excerpt.jpg', 'Ukázka ze stripu Alexe Raymonda'], ['en:Flash Gordon Strange Adventures December 1936.jpg', 'Časopis Flash Gordon Strange Adventures (1936)']],
  'el-eternauta': [['en:Oesterheld hora cero.jpg', 'Časopis Hora Cero, kde Eternauta vycházel']],
  'buck-rogers': [['en:Buck Rogers, first comic strips.jpg', 'První stripy Bucka Rogerse'], ['en:FamousFunniesNo211.jpg', 'Sešit Famous Funnies č. 211']],
  'soudce-dredd': [['en:Dredd Apocalypse War.jpg', 'Z příběhu The Apocalypse War'], ['en:Judge Dredd advert in 1977.jpg', 'Reklama na nového hrdinu z roku 1977']],
  'strazci-watchmen': [['en:Watchmen Fearful Symmetry.png', 'Zrcadlově komponovaná stránka z 5. sešitu'], ['en:Watchmencharacters.jpg', 'Hlavní postavy'], ['en:Archie (Nite Owl ship) 2.jpg', 'Archie, létající stroj Sůvy']],
  'v-jako-vendeta': [['en:Warrior19.jpg', 'Časopis Warrior č. 19']],
  'nemesis-the-warlock': [['en:Nemesis1.jpg', 'Nemesis']],
  'the-ballad-of-halo-jones': [['en:Halo P376.jpg', 'Halo Jones v magazínu 2000 AD'], ['en:Halo portrait.jpg', 'Halo Jones'], ['en:The Ballad of Halo Jones, no. 6 (cover art).jpg', 'Obálka 6. sešitu']],
  'rogue-trooper': [['en:2000AD228 Rogue Trooper.jpg', 'Obálka 2000 AD č. 228'], ['en:Aa nort troopers 02.jpg', 'Vojáci Nortů']],
  dmz: [['en:DMZ -1 page01 panel01.png', 'První panel prvního sešitu']],
  saga: [['en:Panel from Saga issue 12.jpg', 'Panel z 12. sešitu']],
  'astro-boy': [['en:Astro Boy-08.jpg', 'Astro Boy v japonském vydání']],
  'hi-no-tori': [['en:Hi no tori english 6.jpg', 'Anglické vydání Fénixe']],
  'lazarus-komiks': [['en:Lazarus panel.png', 'Panel ze série'], ['en:Lazarus promotional image.jpg', 'Propagační kresba'], ['en:Lazarus two cover.jpg', 'Obálka 2. sešitu']],
  doraemon: [['en:Doraemon first appearance.jpg', 'První výskyt Doraemona']],
  'bojovy-andel-alita': [['en:GUNNMCG Alita.jpg', 'Alita']],
  kiseiju: [['en:ParasyteAttack.jpg', 'Parazit útočí']],
  'nausicaa-z-vetrneho-udoli': [['en:Nausicaa2p121.jpg', 'Stránka z druhého svazku']],
  trigun: [['en:Trigun Maximum 01.png', 'První svazek Trigun Maximum']],
  blame: [['en:Blame! 7 log-38-024-025.jpg', 'Dvoustrana ze 7. svazku']],
  kamandi: [["en:Kamandi, The Last Boy on Earth'' 1 (October, 1972).jpg", 'Obálka 1. sešitu (1972)'], ['en:Kamandi.Earth.AD.jpg', 'Mapa Země po Velké katastrofě']],
};

/** Název pro hledání v Open Library, když je tam komiks vedený jinak než u nás. */
const DOTAZ: Record<string, string> = {
  'astro-boy': 'Astro Boy',
  'ghost-in-the-shell': 'Ghost in the Shell',
  'galaxy-express-999': 'Galaxy Express 999',
  'kapitan-harlock': 'Captain Harlock',
  'neon-genesis-evangelion': 'Neon Genesis Evangelion',
  'knights-of-sidonia': 'Knights of Sidonia',
  'utok-titanu': 'Attack on Titan',
  'nausicaa-z-vetrneho-udoli': 'Nausicaä of the Valley of the Wind',
  'the-promised-neverland': 'The Promised Neverland',
  'spirou-a-fantasio-z-jako-zorglub': 'Z comme Zorglub',
  'tintin-cil-mesic': 'Objectif Lune',
  planetes: 'Planetes',
  cobra: 'Cobra',
  doraemon: 'Doraemon',
  'ledova-archa': 'Snowpiercer',
  orbital: 'Orbital',
  aldebaran: 'Aldébaran',
  bug: 'Bug',
  we3: 'We3',
};

/** Obrázky z Open Library vyřazené při ruční kontrole (jiné dílo, prázdná obálka): ID obálky. */
const VYRADIT = new Set<number>([
  7256325, 7258332, 7260772, 8337291, 12984996, 12889135, 13821223, 5180847, 12916069, 12981172, 12981679, 12784932, 13223639, 13284110, 9255169, 12836956, 540094, 10179177, 973006, 6902128, 13510729, 815092, 10539723,
]);

interface Ukazka {
  soubor: string;
  popis: string;
  zdroj: string;
  /** ID obálky v Open Library (kvůli vyřazování). */
  ol?: number;
}
const mapa: Record<string, Ukazka[]> = !znovu && existsSync(mapaSoubor) ? JSON.parse(readFileSync(mapaSoubor, 'utf8')) : {};

const komiksy: Komiks[] = [];
const tvurci: Record<string, Tvurce> = {};
for (const f of readdirSync(data).filter((f) => /^davka-.*\.ts$/.test(f)).sort()) {
  const m = (await import(pathToFileURL(join(data, f)).href)) as { davka: DavkaKomiksu };
  komiksy.push(...m.davka.komiksy);
  for (const t of m.davka.tvurci) tvurci[t.slug] = t;
}

const pauza = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function stahni(url: string) {
  for (let i = 1; ; i++) {
    const r = await fetch(url, UA).catch(() => null);
    if (r?.ok) return r;
    if (i === 4 || r?.status === 404) return null;
    await pauza(4000 * i);
  }
}
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
/** Česká transkripce → anglická, ať sedí japonská jména (Širó Masamune / Masamune Shirow). */
const prepis = (s: string) => norm(s.toLowerCase().replace(/dž/g, 'j').replace(/š/g, 'sh').replace(/č/g, 'ch').replace(/cu/g, 'tsu').replace(/j/g, 'y'));

/** Otisk obrázku pro vyřazení stejných obálek. */
const otisk = async (b: Buffer) => sharp(b).greyscale().resize(16, 24, { fit: 'fill' }).normalise().raw().toBuffer();
const stejne = (a: Buffer, b: Buffer) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length < 26;

async function zOpenLibrary(k: Komiks) {
  const nazev = (DOTAZ[k.slug] ?? k.original ?? k.nazev).replace(/\(.*?\)/g, '').trim();
  const lide = k.tvurci.map((s) => tvurci[s]?.jmeno).filter(Boolean);
  const jmena = lide.flatMap((j) => [norm(j), prepis(j)]).flatMap((j) => j.split(' ')).filter((x) => x.length > 3);
  const u = new URL('https://openlibrary.org/search.json');
  u.searchParams.set('title', nazev);
  u.searchParams.set('fields', 'key,title,subtitle,author_name,cover_i,first_publish_year');
  u.searchParams.set('limit', '60');
  const r = await stahni(u.href);
  if (!r) throw new Error('Open Library neodpovídá');
  const docs = ((await r.json()) as { docs: { key: string; title: string; author_name?: string[]; cover_i?: number; first_publish_year?: number }[] }).docs;
  const hledany = norm(nazev);
  return docs.filter((d) => {
    if (!d.cover_i || VYRADIT.has(d.cover_i)) return false;
    if (!` ${norm(d.title)} `.includes(` ${hledany} `)) return false;
    const autori = norm((d.author_name ?? []).join(' ')).split(' ');
    return jmena.some((j) => autori.some((a) => a.startsWith(j.slice(0, 5)) || (a.length > 4 && j.startsWith(a.slice(0, 5)))));
  });
}

await mkdir(vystup, { recursive: true });
// Wikipedie: adresy souborů po dávkách, stahování postupně (omezuje rychlost)
const wikiUrl = new Map<string, string>();
for (const jazyk of ['en', 'fr']) {
  const soubory = Object.values(WIKI).flat().map(([s]) => s).filter((s) => s.startsWith(`${jazyk}:`)).map((s) => s.slice(3));
  for (let i = 0; i < soubory.length; i += 40) {
    const u = new URL(`https://${jazyk}.wikipedia.org/w/api.php`);
    for (const [a, b] of Object.entries({ action: 'query', format: 'json', formatversion: '2', prop: 'imageinfo', iiprop: 'url', iiurlwidth: '960', titles: soubory.slice(i, i + 40).map((s) => `File:${s}`).join('|') })) u.searchParams.set(a, b);
    const q = ((await (await stahni(u.href))?.json()) as any)?.query;
    const zpet = new Map((q?.normalized ?? []).map((n: any) => [n.to, n.from]));
    for (const p of q?.pages ?? []) {
      const info = p.imageinfo?.[0];
      const puvodni = String(zpet.get(p.title) ?? p.title).replace(/^[^:]+:/, '');
      if (info) wikiUrl.set(`${jazyk}:${puvodni}`, info.thumburl ?? info.url);
    }
  }
}

const vybrane = komiksy.filter((k) => znovu || !mapa[k.slug]?.length);
let wikiZamek: Promise<unknown> = Promise.resolve();
const wikiStahni = (url: string) => (wikiZamek = wikiZamek.then(async () => { const r = await stahni(url); await pauza(900); return r; })) as Promise<Response | null>;

async function zpracuj(k: Komiks) {
  const hotove: Ukazka[] = [];
  const otisky: Buffer[] = [];
  const obal = readdirSync(join(root, 'public', 'komiksy')).find((f) => f.startsWith(`${k.slug}.`));
  if (obal) otisky.push(await otisk(readFileSync(join(root, 'public', 'komiksy', obal))));
  const pridej = async (r: Response | null, popis: string, zdroj: string, ol?: number) => {
    if (!r) return;
    const b = Buffer.from(await r.arrayBuffer());
    const m = await sharp(b).metadata().catch(() => null);
    if (!m?.width || m.width < 120) return;
    const o = await otisk(b);
    if (otisky.some((x) => stejne(x, o))) return;
    otisky.push(o);
    const soubor = `/komiksy/ukazky/${k.slug}-${hotove.length + 1}.webp`;
    await sharp(b).resize({ width: ol ? 420 : 900, withoutEnlargement: true }).webp({ quality: 76 }).toFile(join(root, 'public', soubor));
    hotove.push({ soubor, popis, zdroj, ...(ol ? { ol } : {}) });
  };
  for (const [s, popis] of WIKI[k.slug] ?? []) {
    const url = wikiUrl.get(s);
    if (!url) console.log(`chybí na Wikipedii: ${s}`);
    else await pridej(await wikiStahni(url), popis, `https://${s.slice(0, 2)}.wikipedia.org/wiki/File:${encodeURIComponent(s.slice(3).replace(/ /g, '_'))}`);
  }
  for (const d of await zOpenLibrary(k)) {
    if (hotove.length >= POCET) break;
    await pridej(await stahni(`https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`), `${d.title.replace(/\s+/g, ' ').replace(/ \(Japanese Edition\)/, '')}${(d.first_publish_year ?? 0) > 1900 ? ` (${d.first_publish_year})` : ''}`, `https://openlibrary.org${d.key}`, d.cover_i);
  }
  mapa[k.slug] = hotove;
}
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let k = vybrane.shift(); k; k = vybrane.shift()) {
    try { await zpracuj(k); } catch (e) { console.log(`chyba ${k.slug}: ${(e as Error).message}`); }
    uloz();
  }
}));
function uloz() {
  writeFileSync(mapaSoubor, JSON.stringify(Object.fromEntries(Object.keys(mapa).sort().map((s) => [s, mapa[s]])), null, 1) + '\n');
}
const pocty = Object.values(mapa).map((x) => x.length);
console.log(`Komiksů s ukázkami: ${pocty.filter(Boolean).length}/${komiksy.length}, obrázků: ${pocty.reduce((a, b) => a + b, 0)}`);
console.log('bez ukázek:', Object.keys(mapa).filter((s) => !mapa[s].length).join(', '));
