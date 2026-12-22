import { filmy } from './filmy';
import { serialy } from './serialy';
import { rodinneACeske } from './rodinne-a-ceske';
import { dalsi } from './dalsi';
import { vlna2Klasiky } from './vlna2-klasiky';
import { vlna2Osmdesatky } from './vlna2-osmdesatky';
import { vlna2Moderni } from './vlna2-moderni';
import { vlna2Serialy } from './vlna2-serialy';
import { vlna3Klasiky } from './vlna3-klasiky';
import { vlna3Devadesatky } from './vlna3-devadesatky';
import { vlna3Moderni } from './vlna3-moderni';
import { vlna3Svet } from './vlna3-svet';
import { vlna3Fransizy } from './vlna3-fransizy';
import { vlna3Serialy } from './vlna3-serialy';
import { vlna4EvropaSerialy } from './vlna4-evropa-serialy';
import { vlna4EvropaFilmy } from './vlna4-evropa-filmy';
import { vlna5FilmyKlasika } from './vlna5-filmy-klasika';
import { vlna5Filmy8090 } from './vlna5-filmy-80-90';
import { vlna5Filmy2000 } from './vlna5-filmy-2000';
import { vlna5FilmyNove } from './vlna5-filmy-nove';
import { vlna5Serialy } from './vlna5-serialy';
import { vlna6Komedie } from './vlna6-komedie';
import { subzanry, subzanrBySlug } from './subzanry';
import { fransizy, fransizaBySlug } from './fransizy';
import type { Nalada, Titul, Typ } from './types';

export { subzanry, subzanrBySlug, fransizy, fransizaBySlug };
export type * from './types';

export const tituly: Titul[] = [
  ...filmy,
  ...serialy,
  ...rodinneACeske,
  ...dalsi,
  ...vlna2Klasiky,
  ...vlna2Osmdesatky,
  ...vlna2Moderni,
  ...vlna2Serialy,
  ...vlna3Klasiky,
  ...vlna3Devadesatky,
  ...vlna3Moderni,
  ...vlna3Svet,
  ...vlna3Fransizy,
  ...vlna3Serialy,
  ...vlna4EvropaSerialy,
  ...vlna4EvropaFilmy,
  ...vlna5FilmyKlasika,
  ...vlna5Filmy8090,
  ...vlna5Filmy2000,
  ...vlna5FilmyNove,
  ...vlna5Serialy,
  ...vlna6Komedie,
].sort(
  (a, b) => a.rok - b.rok || a.nazev.localeCompare(b.nazev, 'cs'),
);

export const titulBySlug = Object.fromEntries(tituly.map((t) => [t.slug, t]));

export const typy: Record<Typ, { nazev: string; mnozne: string; zkratka: string }> = {
  film: { nazev: 'Film', mnozne: 'Filmy', zkratka: 'FILM' },
  serial: { nazev: 'Seriál', mnozne: 'Seriály', zkratka: 'TV' },
  mini: { nazev: 'Miniseriál', mnozne: 'Miniseriály', zkratka: 'MINI' },
  animace: { nazev: 'Animace / anime', mnozne: 'Animace a anime', zkratka: 'ANIM' },
};

export const nalady: Record<Nalada, { nazev: string; ikona: string; popis: string }> = {
  mozek: { nazev: 'K zamyšlení', ikona: '🧠', popis: 'Chci, aby mi to vrtalo hlavou ještě týden.' },
  akce: { nazev: 'Akce', ikona: '💥', popis: 'Výbuchy, honičky, adrenalin.' },
  strach: { nazev: 'Strach', ikona: '👽', popis: 'Chci se bát a zhasnout světla.' },
  smich: { nazev: 'Smích', ikona: '😂', popis: 'Něco vtipného a odlehčeného.' },
  epos: { nazev: 'Epická jízda', ikona: '🚀', popis: 'Velké světy a ještě větší příběhy.' },
  srdce: { nazev: 'Pro srdce', ikona: '💜', popis: 'Něco dojemného, co zahřeje.' },
};

export interface Era {
  slug: string;
  nazev: string;
  roky: string;
  od: number;
  do: number;
  popis: string;
}

export const ery: Era[] = [
  { slug: 'zlaty-vek', nazev: 'Zlatý věk', roky: 'do 1965', od: 0, do: 1965, popis: 'Rakety, létající talíře a atomový strach. Odtud všechno začalo.' },
  { slug: 'nova-vlna', nazev: 'Nová vlna', roky: '1966–1979', od: 1966, do: 1979, popis: 'Sci-fi dospělo. Kubrick, Tarkovskij, první Star Trek i Star Wars.' },
  { slug: 'vhs', nazev: 'Éra VHS', roky: '1980–1994', od: 1980, do: 1994, popis: 'Blockbustery, kyborgové, neony a kazety z půjčovny.' },
  { slug: 'digital', nazev: 'Digitální zlom', roky: '1995–2009', od: 1995, do: 2009, popis: 'Matrix, anime, CGI a zlatá éra televizních seriálů.' },
  { slug: 'streaming', nazev: 'Éra streamingu', roky: '2010–dnes', od: 2010, do: 9999, popis: 'Velkolepé adaptace, Netflix, Disney+ a binge-watching.' },
];

export const eraTitulu = (t: Titul) => ery.find((e) => t.rok >= e.od && t.rok <= e.do)!;

export const jeCeskoslovensky = (t: Titul) => /Českosloven|Česk|Slovensk/.test(t.zeme);

/** Odkud titul pochází; koprodukce patří do více krajů. */
export const kraje = {
  evropa: 'Evropa',
  asie: 'Asie',
  amerika: 'Amerika',
  ostatni: 'Austrálie a ostatní',
} as const;
export type Kraj = keyof typeof kraje;

export function krajeTitulu(t: Titul): Kraj[] {
  const k: Kraj[] = [];
  if (/USA|Kanada|Mexiko|Argentina|Brazílie|Kuba/.test(t.zeme)) k.push('amerika');
  if (/Japonsko|Korea|Čína|Hongkong|Tchaj-wan|Indie|Thajsko|arabské/.test(t.zeme)) k.push('asie');
  if (
    /Francie|Dánsko|SSSR|Rusko|Německo|Británie|Česk|Itálie|Španělsko|Polsko|Maďarsko|Lucembursko|Švýcarsko|Belgie|Švédsko|Finsko|Rakousko|Rumunsko|Irsko|Norsko|Portugalsko|Island|Litva|Řecko|Nizozemsko|Slovensko/.test(t.zeme)
  )
    k.push('evropa');
  if (!k.length || /Austrálie|Zéland|JAR|Jihoafrická/.test(t.zeme)) k.push('ostatni');
  return k;
}

export const rokyTitulu = (t: Titul) => {
  if (t.rokDo === undefined) return String(t.rok);
  if (t.rokDo === null) return `${t.rok}–dosud`;
  return t.rokDo === t.rok ? String(t.rok) : `${t.rok}–${t.rokDo}`;
};

export const dekada = (t: Titul) => Math.floor(t.rok / 10) * 10;

/** Seriál = hraný seriál, miniseriál nebo animovaný seriál (animovaný film nemá rokDo). */
export const jeSerial = (t: Titul) => t.typ === 'serial' || t.typ === 'mini' || (t.typ === 'animace' && t.rokDo !== undefined);

/** Popisek typu, který rozliší animovaný film od animovaného seriálu. */
export const typTitulu = (t: Titul) =>
  t.typ === 'animace' ? (jeSerial(t) ? 'Animovaný seriál' : 'Animovaný film') : typy[t.typ].nazev;

export const zkratkaTypu = (t: Titul) => (t.typ === 'animace' ? (jeSerial(t) ? 'ANIM · TV' : 'ANIM') : typy[t.typ].zkratka);

/** Deterministický pseudonáhodný generátor ze slugu – plakáty vypadají pokaždé stejně. */
export function hashSlug(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function podobne(t: Titul, kolik = 6) {
  return tituly
    .filter((o) => o.slug !== t.slug)
    .map((o) => ({
      o,
      skore:
        (o.fransiza && o.fransiza === t.fransiza ? 5 : 0) +
        o.subzanry.filter((s) => t.subzanry.includes(s)).length * 2 +
        o.nalady.filter((n) => t.nalady.includes(n)).length,
    }))
    .sort((a, b) => b.skore - a.skore || a.o.rok - b.o.rok)
    .slice(0, kolik)
    .map((x) => x.o);
}
