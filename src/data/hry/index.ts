import { titulBySlug } from '../index';
import type { Titul } from '../types';
import hryJson from './hry.json';

/** Sci-fi počítačová hra (data z projektu RetroWeb, scripts/nacti-hry.ts). */
export interface Hra {
  slug: string;
  nazev: string;
  rok: number;
  studio: string;
  zanr: string;
  platforma: string;
  mustPlay?: boolean;
  subzanry: string[];
  /** Slugy filmů a seriálů z katalogu, se kterými hra sdílí svět nebo předlohu. */
  souvisi: string[];
  perex: string;
  text: string[];
  proc: string;
  obal: boolean;
  snimku: number;
  retroweb: string;
}

export const hry: Hra[] = (hryJson as Hra[]).sort((a, b) => a.rok - b.rok || a.nazev.localeCompare(b.nazev, 'cs'));

export const eryHer = [
  { slug: 'osmibity', nazev: 'Osmibity a disketa', roky: 'do 1989', od: 0, do: 1989, popis: 'Commodore, Atari a Amiga. Pár barev, obrovská fantazie.' },
  { slug: 'dos', nazev: 'Zlatý věk DOSu', roky: '1990–1996', od: 1990, do: 1996, popis: 'Doom, Wing Commander, UFO a první hry na CD.' },
  { slug: 'windows', nazev: 'Nástup 3D', roky: '1997–2003', od: 1997, do: 2003, popis: 'Half-Life, Fallout, StarCraft a Deus Ex.' },
  { slug: 'steam', nazev: 'Velké příběhy', roky: '2004–2012', od: 2004, do: 2012, popis: 'BioShock, Mass Effect, Portal a návrat Falloutu.' },
  { slug: 'soucasnost', nazev: 'Současnost', roky: '2013–dnes', od: 2013, do: 9999, popis: 'Otevřené světy, nezávislé objevy i návraty legend.' },
];
export const eraHry = (h: Hra) => eryHer.find((e) => h.rok >= e.od && h.rok <= e.do)!;

export const zanryHer = [...new Set(hry.map((h) => h.zanr))].sort((a, b) => a.localeCompare(b, 'cs'));

export const obalHry = (h: Hra) => (h.obal ? `/hry/${h.slug}.webp` : null);
export const snimkyHry = (h: Hra) => Array.from({ length: h.snimku }, (_, i) => `/hry/${h.slug}-${i + 1}.webp`);

const FRANSIZY: [RegExp, string][] = [
  [/^Star Wars/, 'star-wars'],
  [/^Star Trek/, 'star-trek'],
  [/^Alien(:|s v)/, 'vetrelec'],
  [/Dune/, 'duna'],
  [/^Mad Max/, 'mad-max'],
  [/^Blade Runner/, 'blade-runner'],
];
export const fransizaHry = (h: Hra) => FRANSIZY.find(([r]) => r.test(h.nazev))?.[1];
export const hryFransizy = (slug: string) => hry.filter((h) => fransizaHry(h) === slug);

export const tituly = (h: Hra): Titul[] => h.souvisi.map((s) => titulBySlug[s]).filter(Boolean);
export const hryTitulu = (slug: string) => hry.filter((h) => h.souvisi.includes(slug));

export function podobneHry(h: Hra, kolik = 8) {
  const fr = fransizaHry(h);
  return hry
    .filter((x) => x.slug !== h.slug)
    .map((x) => ({
      x,
      skore:
        x.subzanry.filter((s) => h.subzanry.includes(s)).length * 3 +
        (x.zanr === h.zanr ? 2 : 0) +
        (fr && fransizaHry(x) === fr ? 5 : 0) +
        (x.nazev.slice(0, 5) === h.nazev.slice(0, 5) ? 4 : 0) +
        (x.mustPlay ? 1 : 0) -
        Math.abs(x.rok - h.rok) / 12,
    }))
    .sort((a, b) => b.skore - a.skore)
    .slice(0, kolik)
    .map((v) => v.x);
}
