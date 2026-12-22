/**
 * Stáhne aktuální hodnocení titulů z TMDB do src/data/hodnoceni.json.
 *
 *   npm run hodnoceni   obnoví hodnocení všech titulů
 *
 * Potřebuje TMDB_TOKEN v .env a TMDB id v src/data/plakaty.json (zdroj „tmdb:…“)
 * nebo v src/data/plakaty-opravy.json. Tituly bez TMDB id zůstanou bez hodnocení.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tituly } from '../src/data/index';

const data = join(import.meta.dirname, '..', 'src', 'data');
const token = process.env.TMDB_TOKEN;
if (!token) {
  console.error('Chybí TMDB_TOKEN v .env.');
  process.exit(1);
}
const nacti = (f: string) => JSON.parse(readFileSync(join(data, f), 'utf8'));
const plakaty: Record<string, { zdroj: string }> = nacti('plakaty.json');
const opravy: Record<string, { tmdb?: string }> = nacti('plakaty-opravy.json');

const titulyHodnoceni: Record<string, { tmdb: string; h: number; n: number; p: number }> = {};
const bez: string[] = [];
const fronta = [...tituly];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let t = fronta.shift(); t; t = fronta.shift()) {
      const zdroj = plakaty[t.slug]?.zdroj;
      const cesta = zdroj?.startsWith('tmdb:') ? zdroj.slice(5) : opravy[t.slug]?.tmdb;
      if (!cesta) {
        bez.push(t.slug);
        continue;
      }
      const r = await fetch(`https://api.themoviedb.org/3/${cesta}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!r.ok) {
        console.log(`chyba ${r.status}  ${t.slug} (${cesta})`);
        continue;
      }
      const d = await r.json();
      titulyHodnoceni[t.slug] = { tmdb: cesta, h: Math.round(d.vote_average * 10) / 10, n: d.vote_count, p: Math.round(d.popularity * 10) / 10 };
    }
  }),
);
const serazene = Object.fromEntries(Object.keys(titulyHodnoceni).sort().map((k) => [k, titulyHodnoceni[k]]));
writeFileSync(join(data, 'hodnoceni.json'), JSON.stringify({ datum: new Date().toISOString().slice(0, 10), tituly: serazene }, null, 1) + '\n');
console.log(`Hodnocení: ${Object.keys(serazene).length}/${tituly.length}; bez TMDB: ${bez.join(', ')}`);
