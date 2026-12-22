import { subzanrBySlug, titulBySlug } from '../index';
import type { Titul } from '../types';
import type { Autor, Davka, Kniha } from './types';
import obalkyJson from './obalky.json';

export type * from './types';

// Dávky dat (davka-a.ts, davka-b.ts …) se načtou automaticky
const moduly = import.meta.glob<{ davka: Davka }>('./davka-*.ts', { eager: true });
const davky = Object.keys(moduly)
  .sort()
  .map((k) => moduly[k].davka);

const autoriMapa = new Map<string, Autor>();
for (const d of davky) for (const a of d.autori) if (!autoriMapa.has(a.slug)) autoriMapa.set(a.slug, a);

const videne = new Set<string>();
export const knihy: Kniha[] = davky
  .flatMap((d) => d.knihy)
  .filter((k) => {
    // Pojistka: duplicitní slugy a neplatné subžánry nesmí shodit build
    if (videne.has(k.slug) || !autoriMapa.has(k.autor)) return false;
    videne.add(k.slug);
    k.subzanry = k.subzanry.filter((s) => subzanrBySlug[s]);
    if (!k.subzanry.length) k.subzanry = ['hard-sf'];
    return true;
  })
  .sort((a, b) => a.rok - b.rok || a.nazev.localeCompare(b.nazev, 'cs'));

export const knihaBySlug: Record<string, Kniha> = Object.fromEntries(knihy.map((k) => [k.slug, k]));

export const autori: Autor[] = [...autoriMapa.values()]
  .filter((a) => knihy.some((k) => k.autor === a.slug))
  .sort((a, b) => prijmeni(a).localeCompare(prijmeni(b), 'cs'));

export const autorBySlug: Record<string, Autor> = Object.fromEntries(autori.map((a) => [a.slug, a]));

/** Příjmení pro abecední řazení (poslední slovo jména, u dvojic první autor). */
export function prijmeni(a: Autor) {
  let prvni = a.jmeno.split(/ a | & /)[0].replace(/\s+(Jr\.|ml\.|st\.|starší|mladší)$/i, '');
  // „Arkadij a Boris Strugačtí“: první část je jen křestní jméno, příjmení je na konci
  if (!prvni.includes(' ')) prvni = a.jmeno;
  const slova = prvni.split(/\s+/);
  return slova[slova.length - 1];
}

export const knihyAutora = (slug: string) => knihy.filter((k) => k.autor === slug);

// ——— Oblasti: svět / Evropa / Česko a Slovensko ———
export type Oblast = 'svet' | 'evropa' | 'cz';

export const oblasti: Record<Oblast, { nazev: string; kratce: string; ikona: string; popis: string }> = {
  svet: {
    nazev: 'Svět',
    kratce: 'Anglosaská klasika a sci-fi z Asie, Ameriky i odjinud',
    ikona: '🌍',
    popis: 'Americká a britská klasika, moderní anglofonní hvězdy a sci-fi z Japonska, Číny, Kanady, Austrálie či Latinské Ameriky.',
  },
  evropa: {
    nazev: 'Evropa',
    kratce: 'Lem, Strugačtí, Verne, Barjavel a další',
    ikona: '🇪🇺',
    popis: 'Neanglicky psaná evropská sci-fi: Polsko, Rusko a Sovětský svaz, Francie, Německo, Skandinávie, Itálie, Maďarsko a další.',
  },
  cz: {
    nazev: 'Česko a Slovensko',
    kratce: 'Od Čapka po Kotletu',
    ikona: '🇨🇿',
    popis: 'Domácí sci-fi od Svatopluka Čecha a Karla Čapka přes Nesvadbu, Troškovy výpravy a Neffa až po současnou tvorbu.',
  },
};

const EVROPA =
  /Polsk|Rusk|SSSR|Sovět|Ukrajin|Bělorus|Franc|Belgi|Němec|NDR|NSR|Rakous|Švýcar|Itál|Španěl|Portugal|Švéd|Nor|Dán|Fin|Island|Maďar|Rumun|Bulhar|Jugoslá|Srb|Chorvat|Slovin|Nizozem|Holand|Řeck|Litv|Lotyš|Eston|Lucembur/;

export function oblastAutora(a: Autor): Oblast {
  if (/Česk|Čech|Slovensk/.test(a.zeme)) return 'cz';
  if (EVROPA.test(a.zeme)) return 'evropa';
  return 'svet';
}

export const oblastKnihy = (k: Kniha): Oblast => oblastAutora(autorBySlug[k.autor]);

// ——— Období dějin sci-fi literatury ———
export interface EraKnih {
  slug: string;
  nazev: string;
  roky: string;
  od: number;
  do: number;
  ikona: string;
  popis: string;
}

export const eryKnih: EraKnih[] = [
  {
    slug: 'prukopnici',
    nazev: 'Průkopníci',
    roky: 'do 1925',
    od: 0,
    do: 1925,
    ikona: '⚙',
    popis: 'Frankenstein, Verne, Wells a Čapkovi roboti. Vědecké romance, které žánr teprve vymýšlely.',
  },
  {
    slug: 'zlaty-vek',
    nazev: 'Zlatý věk',
    roky: '1926–1959',
    od: 1926,
    do: 1959,
    ikona: '🚀',
    popis: 'Éra pulpových magazínů: Asimov, Heinlein, Clarke a Bradbury. Na východě Jefremov a mladý Lem.',
  },
  {
    slug: 'nova-vlna',
    nazev: 'Nová vlna',
    roky: '1960–1979',
    od: 1960,
    do: 1979,
    ikona: '🌀',
    popis: 'Sci-fi dospívá: Duna, Dick, Le Guin, Lemova Solaris a Strugačtí. Méně raket, víc psychologie a experimentu.',
  },
  {
    slug: 'kyberpunk',
    nazev: 'Kyberpunk a nová space opera',
    roky: '1980–1999',
    od: 1980,
    do: 1999,
    ikona: '💾',
    popis: 'Neuromancer, Hyperion, Kultura Iaina M. Bankse. Počítačové sítě, korporace a návrat velkých vesmírných ság.',
  },
  {
    slug: 'nove-tisicileti',
    nazev: 'Nové tisíciletí',
    roky: '2000–dnes',
    od: 2000,
    do: 9999,
    ikona: '🛰',
    popis: 'Liou Cch’-sin, Expanze, Marťan i Murderbot. Klima, umělá inteligence a sci-fi z celého světa.',
  },
];

export const eraKnihy = (k: Kniha) => eryKnih.find((e) => k.rok >= e.od && k.rok <= e.do)!;

export const dekadaKnihy =(k: Kniha) => (k.rok < 1900 ? 1800 : Math.floor(k.rok / 10) * 10);
export const nazevDekady = (d: number) => (d === 1800 ? '19. století' : `${d}. léta`);

/** Filmy a seriály z katalogu, které knihu adaptují (neexistující slugy se vynechají). */
export const adaptaceKnihy = (k: Kniha): Titul[] => (k.adaptace ?? []).map((s) => titulBySlug[s]).filter(Boolean);

/** Knižní předlohy filmu či seriálu. */
export const predlohyTitulu = (slug: string): Kniha[] => knihy.filter((k) => k.adaptace?.includes(slug));

// ——— Obálky (scripts/stahni-obalky.ts), uložené v public/obalky/ ———
export interface Obalka {
  /** ID obálky v Open Library Covers API. */
  id?: number;
  /** Klíč díla v Open Library (/works/OL…W) pro odkaz na zdroj. */
  dilo?: string;
  /** Obrázek z Wikipedie a článek, ze kterého pochází. */
  wiki?: string;
  zdroj?: string;
}

const obalky = obalkyJson as Record<string, Obalka | null>;

export function obalka(k: Kniha) {
  const o = obalky[k.slug];
  if (!o) return null;
  return {
    src: `/obalky/${k.slug}.webp`,
    zdroj: o.zdroj ?? (o.dilo ? `https://openlibrary.org${o.dilo}` : 'https://openlibrary.org/'),
    zdrojNazev: o.wiki ? 'Wikipedie' : 'Open Library',
  };
}

/** Podobné knihy: stejný subžánr, bonus za stejného autora nebo oblast. */
export function podobneKnihy(k: Kniha, kolik = 6) {
  const o = oblastKnihy(k);
  return knihy
    .filter((x) => x.slug !== k.slug && x.autor !== k.autor)
    .map((x) => ({
      x,
      s:
        x.subzanry.filter((s) => k.subzanry.includes(s)).length * 3 +
        (x.subzanry[0] === k.subzanry[0] ? 2 : 0) +
        (oblastKnihy(x) === o ? 1.5 : 0) +
        (x.mustRead ? 1 : 0) -
        Math.abs(x.rok - k.rok) / 40,
    }))
    .sort((a, b) => b.s - a.s)
    .slice(0, kolik)
    .map((v) => v.x);
}
