import hodnoceniJson from './hodnoceni.json';
import { tituly } from './index';
import type { Titul } from './types';

/** Hodnocení diváků z TMDB (scripts/stahni-hodnoceni.ts): h = průměr 0–10, n = počet hlasů, p = aktuální popularita. */
export interface Hodnoceni {
  tmdb: string;
  h: number;
  n: number;
  p: number;
}

const data = hodnoceniJson as { datum: string; tituly: Record<string, Hodnoceni> };

/** Kdy se hodnocení naposledy stáhlo (česky). */
export const datumHodnoceni = new Date(`${data.datum}T12:00:00`).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });

/** Pod touto hranicí hlasů průměr nic neříká, takže se nezobrazuje. */
const MIN_HLASU = 10;

export function hodnoceni(slug: string): Hodnoceni | null {
  const x = data.tituly[slug];
  return x && x.n >= MIN_HLASU ? x : null;
}

export const cislo = (h: number) => h.toFixed(1).replace('.', ',');
export const stupen = (h: number) => (h >= 7.5 ? 'top' : h >= 6.5 ? 'dobre' : h >= 5.5 ? 'prumer' : 'slabe');

/**
 * Vážené hodnocení pro žebříčky: titul s málo hlasy se přitáhne k průměru,
 * aby desítka od dvaceti lidí nepředběhla klasiku s desítkami tisíc hlasů.
 */
const PRUMER = 6.8;
const VAHA = 400;
export function vazene(slug: string) {
  const x = hodnoceni(slug);
  return x ? (x.n * x.h + VAHA * PRUMER) / (x.n + VAHA) : 0;
}

export const nejlepsi = (filtr: (t: Titul) => boolean, kolik: number) =>
  tituly.filter((t) => hodnoceni(t.slug) && filtr(t)).sort((a, b) => vazene(b.slug) - vazene(a.slug)).slice(0, kolik);
export const popularni = (filtr: (t: Titul) => boolean, kolik: number) =>
  tituly.filter((t) => hodnoceni(t.slug) && filtr(t)).sort((a, b) => hodnoceni(b.slug)!.p - hodnoceni(a.slug)!.p).slice(0, kolik);
