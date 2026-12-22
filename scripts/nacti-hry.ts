/**
 * Načte sci-fi hry vybrané v src/data/hry/vyber.ts z dat projektu RetroWeb
 * (github.com/mhudakcz/RetroWeb, týž autor) do src/data/hry/hry.json
 * a jejich obaly a snímky do public/hry/.
 *
 *   npm run hry                                   stáhne data z GitHubu
 *   npm run hry -- --dataset cesta/dataset.json   použije místní kopii dat
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { doplnky } from '../src/data/hry/doplnky';
import { vyber } from '../src/data/hry/vyber';
import { tituly } from '../src/data/index';

const root = join(import.meta.dirname, '..');
const RAW = 'https://raw.githubusercontent.com/mhudakcz/RetroWeb/main';
const mistni = process.argv.indexOf('--dataset');
const dataset = mistni > 0
  ? JSON.parse(readFileSync(process.argv[mistni + 1], 'utf8'))
  : await (await fetch(`${RAW}/src/data/dataset.json`)).json();

/** Počítačové platformy v pořadí, v jakém se u hry hledá nejlepší záznam. */
const PLATFORMY = ['pc-modern', 'pc-9x', 'pc-dos', 'amiga', 'atari-st', 'c64', 'zx-spectrum', 'amstrad-cpc', 'msx', 'x68000', 'pc-98'];
const SNIMKU = 4;

interface Zdroj {
  slug: string; name: string; genre: string; year: string; studio: string; flags?: string[];
  teaser: string; article: string; image?: string; gallery?: { src: string }[];
}
const podleNazvu = new Map<string, { g: Zdroj; p: { slug: string; name: string } }[]>();
for (const ps of PLATFORMY) {
  const p = dataset.platforms.find((x: { slug: string }) => x.slug === ps);
  for (const g of p?.games ?? []) podleNazvu.set(g.name, [...(podleNazvu.get(g.name) ?? []), { g, p }]);
}

/** Hra bez článku u PC verze: článek konzolové verze téhož titulu. */
const zaklad = (s: string) => s.replace(/ (Premium|Complete) Edition$/, '');
const konzolove = new Map<string, string>();
for (const p of dataset.platforms) for (const g of p.games) if (g.article && !konzolove.has(zaklad(g.name))) konzolove.set(zaklad(g.name), g.article);

const znameTituly = new Set(tituly.map((t) => t.slug));
const slugify = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const bezMd = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1').replace(/\[(.+?)\]\(.+?\)/g, '$1').trim();

/** Rok a studio, které v datech RetroWebu zatím chybí. */
const UDAJE: Record<string, [number, string]> = {
  'S.T.A.L.K.E.R. 2: Heart of Chornobyl': [2024, 'GSC Game World'],
  'Omikron: The Nomad Soul': [1999, 'Quantic Dream'],
  'Alien Breed / Tower Assault': [1991, 'Team17'],
  'Star Wars: Knights of the Old Republic II - The Sith Lords': [2004, 'Obsidian Entertainment'],
  'Star Trek: 25th Anniversary': [1992, 'Interplay'],
  'Star Trek: Judgment Rites': [1993, 'Interplay'],
  'Nexus: The Jupiter Incident': [2004, 'Mithis Entertainment'],
  'The Dig': [1995, 'LucasArts'],
  'Tex Murphy: Under a Killing Moon': [1994, 'Access Software'],
  'The Journeyman Project 3: Legacy of Time': [1998, 'Presto Studios'],
  'The Feeble Files': [1997, 'Adventure Soft'],
  'The Last of Us Part I': [2022, 'Naughty Dog'],
  'The Last of Us Part II Remastered': [2024, 'Naughty Dog'],
  'Enslaved: Odyssey to the West Premium Edition': [2010, 'Ninja Theory'],
};

/** Žánry z RetroWebu jsou psané volně, na webu se sjednotí do několika skupin. */
function zanrHry(z: string) {
  const x = z.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  if (/logick/.test(x)) return 'Logická hra';
  if (/budovatel|stavebni|budovani|sandbox/.test(x)) return 'Budování a přežití';
  if (/vesmirn.*(simul|sandbox)|simul.*vesm/.test(x)) return 'Vesmírný simulátor';
  if (/strateg|taktika|rts|takticka vesm/.test(x)) return 'Strategie';
  if (/survival horr?or|surviv.*hor/.test(x)) return 'Horor';
  if (/fps|stril|strilec|shooter|shmup|shoot|run & gun|arena/.test(x)) return 'Střílečka';
  if (/rpg/.test(x)) return 'RPG';
  if (/adventur|drama/.test(x)) return 'Adventura';
  if (/plosin|platform/.test(x)) return 'Plošinovka';
  if (/simul/.test(x)) return 'Simulátor';
  if (/zavod/.test(x)) return 'Závodní';
  return 'Akční hra';
}

const hry: Record<string, unknown>[] = [];
const obrazky: { url: string; cil: string; sirka: number }[] = [];
for (const radek of vyber.trim().split('\n')) {
  const [nazev, subzanry, souvisi = ''] = radek.split('|');
  const nalezene = podleNazvu.get(nazev);
  const nejlepsi = nalezene?.find((x) => x.g.article && x.g.image) ?? nalezene?.find((x) => x.g.article) ?? nalezene?.[0];
  const clanek = nejlepsi?.g.article || konzolove.get(zaklad(nazev));
  const doplnek = doplnky[nazev];
  if (!nejlepsi || (!clanek && !doplnek)) {
    console.log(`není v RetroWebu: ${nazev}`);
    continue;
  }
  const { g, p } = nejlepsi;
  const slug = slugify(nazev);
  const odstavce = (clanek ?? '').split(/\n\s*\n/).map(bezMd).filter(Boolean);
  const iProc = odstavce.findIndex((o) => /^Proč hrát:?/.test(o));
  const proc = iProc >= 0 ? odstavce.splice(iProc, 1)[0].replace(/^Proč hrát:?\s*/, '') : '';
  if (doplnek) odstavce.push(...doplnek.text);
  const snimky = [...new Set((g.gallery ?? []).map((x) => x.src))].filter((s) => s !== g.image).slice(0, SNIMKU);
  if (g.image) obrazky.push({ url: g.image, cil: `${slug}.webp`, sirka: 420 });
  snimky.forEach((s, i) => obrazky.push({ url: s, cil: `${slug}-${i + 1}.webp`, sirka: 1100 }));
  const chybne = souvisi.split(',').filter((s) => s && !znameTituly.has(s));
  if (chybne.length) console.log(`neznámý titul u ${nazev}: ${chybne}`);
  hry.push({
    slug, nazev: zaklad(nazev), rok: UDAJE[nazev]?.[0] ?? Number(String(g.year).slice(0, 4)), studio: UDAJE[nazev]?.[1] ?? g.studio, zanr: zanrHry(g.genre),
    platforma: p.name, mustPlay: g.flags?.includes('mustplay') || undefined,
    subzanry: subzanry.split(','), souvisi: souvisi.split(',').filter((s) => znameTituly.has(s)),
    perex: doplnek?.perex ?? bezMd(g.teaser ?? ''), text: odstavce.filter((o) => !/^#|^[-|]/.test(o)), proc: doplnek?.proc ?? proc,
    obal: Boolean(g.image), snimku: snimky.length, retroweb: `https://retroweb.eu/hry/${g.slug}/`,
  });
}

const cil = join(root, 'public', 'hry');
await mkdir(cil, { recursive: true });
let stazeno = 0;
await Promise.all(Array.from({ length: 10 }, async () => {
  for (let o = obrazky.shift(); o; o = obrazky.shift()) {
    const soubor = join(cil, o.cil);
    if (existsSync(soubor)) continue;
    const r = await fetch(`${RAW}/public${encodeURI(o.url)}`);
    if (!r.ok) {
      console.log(`obrázek ${r.status}: ${o.url}`);
      continue;
    }
    await sharp(Buffer.from(await r.arrayBuffer())).resize({ width: o.sirka, withoutEnlargement: true }).webp({ quality: 74 }).toFile(soubor);
    stazeno++;
  }
}));
writeFileSync(join(root, 'src', 'data', 'hry', 'hry.json'), JSON.stringify(hry, null, 1) + '\n');
console.log(`Her: ${hry.length}, nových obrázků: ${stazeno}`);
