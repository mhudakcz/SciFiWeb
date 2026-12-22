import { subzanrBySlug, titulBySlug } from '../index';
import type { Titul } from '../types';
import type { DavkaKomiksu, Forma, Komiks, Tvurce } from './types';
import obalkyJson from './obalky.json';
import ukazkyJson from './ukazky.json';

export type * from './types';

// Dávky dat (davka-a.ts, davka-b.ts …) se načtou automaticky
const moduly = import.meta.glob<{ davka: DavkaKomiksu }>('./davka-*.ts', { eager: true });
const davky = Object.keys(moduly)
  .sort()
  .map((k) => moduly[k].davka);

const tvurciMapa = new Map<string, Tvurce>();
for (const d of davky) for (const t of d.tvurci) if (!tvurciMapa.has(t.slug)) tvurciMapa.set(t.slug, t);

const videne = new Set<string>();
export const komiksy: Komiks[] = davky
  .flatMap((d) => d.komiksy)
  .filter((k) => {
    // Pojistka: duplicitní slugy, neznámí tvůrci a neplatné subžánry nesmí shodit build
    if (videne.has(k.slug)) return false;
    k.tvurci = k.tvurci.filter((s) => tvurciMapa.has(s));
    if (!k.tvurci.length) return false;
    videne.add(k.slug);
    k.subzanry = k.subzanry.filter((s) => subzanrBySlug[s]);
    if (!k.subzanry.length) k.subzanry = ['space-opera'];
    return true;
  })
  .sort((a, b) => a.rok - b.rok || a.nazev.localeCompare(b.nazev, 'cs'));

export const komiksBySlug: Record<string, Komiks> = Object.fromEntries(komiksy.map((k) => [k.slug, k]));

export const tvurci: Tvurce[] = [...tvurciMapa.values()]
  .filter((t) => komiksy.some((k) => k.tvurci.includes(t.slug)))
  .sort((a, b) => prijmeni(a).localeCompare(prijmeni(b), 'cs'));

export const tvurceBySlug: Record<string, Tvurce> = Object.fromEntries(tvurci.map((t) => [t.slug, t]));

/** Příjmení pro abecední řazení (poslední slovo jména; pseudonym typu Moebius zůstane celý). */
export function prijmeni(t: Tvurce) {
  const slova = t.jmeno.replace(/\s*\(.*\)$/, '').split(/\s+/);
  return slova[slova.length - 1];
}

export const komiksyTvurce = (slug: string) => komiksy.filter((k) => k.tvurci.includes(slug));

export const jmenaTvurcu = (k: Komiks) => k.tvurci.map((s) => tvurceBySlug[s]?.jmeno).filter(Boolean).join(' a ');

export const roky = (k: Komiks) => {
  if (k.rokDo === undefined || k.rokDo === k.rok) return String(k.rok);
  return k.rokDo === null ? `${k.rok}–dosud` : `${k.rok}–${k.rokDo}`;
};

export const formy: Record<Forma, string> = {
  album: 'Album',
  serie: 'Komiksová série',
  'graficky-roman': 'Grafický román',
  manga: 'Manga',
  strip: 'Novinový strip',
};

// ——— Scény: odkud komiks pochází ———
export type Scena = 'evropa' | 'anglo' | 'manga' | 'cz';

export const sceny: Record<Scena, { nazev: string; ikona: string; kratce: string; popis: string }> = {
  evropa: {
    nazev: 'Frankobelgická a evropská scéna',
    ikona: '🇪🇺',
    kratce: 'Moebius, Valérian, Incal, Bilal i Eternauta',
    popis: 'Francouzská a belgická alba, italská bonelli, španělská a argentinská klasika. Kolébka vizuálně nejodvážnějšího sci-fi komiksu.',
  },
  anglo: {
    nazev: 'Británie a USA',
    ikona: '🇺🇸',
    kratce: 'Flash Gordon, Soudce Dredd, Watchmen, Saga',
    popis: 'Od novinových stripů a magazínu 2000 AD po autorské série nakladatelství Image a Vertigo.',
  },
  manga: {
    nazev: 'Japonská manga',
    ikona: '🇯🇵',
    kratce: 'Astro Boy, Akira, Ghost in the Shell, Planetes',
    popis: 'Od Osamu Tezuky po současnost: manga, ze které vyrostla anime i hollywoodské filmy.',
  },
  cz: {
    nazev: 'Česko, Slovensko a střední Evropa',
    ikona: '🇨🇿',
    kratce: 'Muriel, Čtyřlístek, Funky Koval, Digedagové',
    popis: 'Domácí klasika z časopisů, polský a východoněmecký komiks a sci-fi komiksy pro děti.',
  },
};

const EVROPA = /Franc|Belgi|Itál|Španěl|Argent|Švýcar|Nizozem|Lucembur/;
const ANGLO = /USA|Británie|Kanad|Irsk|Austrál/;

export function scenaKomiksu(k: Komiks): Scena {
  if (/Česk|Slovensk|Polsk|NDR|Němec|Maďar|SSSR|Rusk|Jugosl/.test(k.zeme)) return 'cz';
  if (k.forma === 'manga' || /Japon|Korej|Čín/.test(k.zeme)) return 'manga';
  // Dětské evropské tituly (Tintin, Spirou, Asterix) patří k evropské scéně, americké k anglofonní
  if (EVROPA.test(k.zeme)) return 'evropa';
  if (ANGLO.test(k.zeme)) return 'anglo';
  return 'evropa';
}

export const dekadaKomiksu = (k: Komiks) => Math.floor(k.rok / 10) * 10;

/** Filmy a seriály z katalogu, které komiks adaptují (neexistující slugy se vynechají). */
export const adaptaceKomiksu = (k: Komiks): Titul[] => (k.adaptace ?? []).map((s) => titulBySlug[s]).filter(Boolean);

/** Komiksové předlohy filmu či seriálu. */
export const komiksyTitulu = (slug: string): Komiks[] => komiksy.filter((k) => k.adaptace?.includes(slug));

// ——— Obálky z Wikipedie (scripts/stahni-obalky-komiksu.ts) ———
interface Obalka {
  soubor: string;
  zdroj: string;
}

const obalky = obalkyJson as Record<string, Obalka | null>;

export function obalkaKomiksu(k: Komiks) {
  const o = obalky[k.slug];
  return o ? { src: o.soubor, zdroj: o.zdroj } : null;
}

// ——— Ukázky (scripts/stahni-ukazky-komiksu.ts) ———
export interface Ukazka {
  soubor: string;
  popis: string;
  zdroj: string;
  ol?: number;
}
export const ukazkyKomiksu = (k: Komiks): Ukazka[] => (ukazkyJson as Record<string, Ukazka[]>)[k.slug] ?? [];

/** Podobné komiksy: stejný subžánr, bonus za stejnou scénu a tvůrce. */
export function podobneKomiksy(k: Komiks, kolik = 6) {
  const s = scenaKomiksu(k);
  return komiksy
    .filter((x) => x.slug !== k.slug)
    .map((x) => ({
      x,
      skore:
        x.subzanry.filter((z) => k.subzanry.includes(z)).length * 3 +
        (scenaKomiksu(x) === s ? 1.5 : 0) +
        (x.tvurci.some((t) => k.tvurci.includes(t)) ? 2 : 0) +
        (x.mustRead ? 1 : 0) -
        Math.abs(x.rok - k.rok) / 40,
    }))
    .sort((a, b) => b.skore - a.skore)
    .slice(0, kolik)
    .map((v) => v.x);
}
