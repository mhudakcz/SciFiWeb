/**
 * Vybere k titulům záběry z filmu/seriálu (TMDB „backdrops“) a uloží jejich cesty
 * do src/data/fotky.json. Obrázky samotné se nestahují – web je načítá z image.tmdb.org.
 *
 *   npm run fotky              doplní chybějící tituly
 *   npm run fotky -- --force   vybere znovu u všech
 *   npm run fotky -- slug …    vybere znovu jen u uvedených titulů
 *
 * TMDB má často tentýž záběr víckrát (jiný ořez, barvy, rozlišení), proto se kandidáti
 * porovnávají otiskem obrázku a podobné se přeskočí.
 *
 * Potřebuje TMDB_TOKEN v .env a TMDB id v src/data/plakaty.json (zdroj „tmdb:…“).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { tituly } from '../src/data/index';

const POCET = 6;
/** Kolik kandidátů nejvýš projít a jak moc se smí dva záběry podobat (−1 až 1). */
const KANDIDATU = 24;
const PODOBNOST = 0.72;
/** Přísnější práh pro porovnání s přiblíženým výřezem (malý otisk se podobá snáz). */
const PODOBNOST_VYREZU = 0.86;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vystup = join(root, 'src', 'data', 'fotky.json');
const token = process.env.TMDB_TOKEN;
if (!token) {
  console.error('Chybí TMDB_TOKEN v .env.');
  process.exit(1);
}
const force = process.argv.includes('--force');
const jen = process.argv.slice(2).filter((a) => !a.startsWith('--'));

const plakaty: Record<string, { zdroj: string }> = JSON.parse(readFileSync(join(root, 'src', 'data', 'plakaty.json'), 'utf8'));
const fotky: Record<string, string[]> = existsSync(vystup) ? JSON.parse(readFileSync(vystup, 'utf8')) : {};

interface Obrazek {
  file_path: string;
  iso_639_1: string | null;
  vote_average: number;
  vote_count: number;
  width: number;
}

/** Otisk: zmenšený černobílý obrázek s normalizovaným jasem a kontrastem. */
type Otisk = Float64Array;
const SIRKA = 32;
const VYSKA = 18;
async function otisk(cesta: string): Promise<Otisk> {
  const r = await fetch(`https://image.tmdb.org/t/p/w300${cesta}`);
  if (!r.ok) throw new Error(`obrázek ${r.status}`);
  const data = await sharp(Buffer.from(await r.arrayBuffer())).greyscale().resize(SIRKA, VYSKA, { fit: 'fill' }).blur(0.8).raw().toBuffer();
  return Float64Array.from(data);
}

/** Nejvyšší korelace dvou otisků při malém posunutí (zachytí i jiný ořez) a zrcadlení. */
function podobnost(a: Otisk, b: Otisk) {
  let nej = -1;
  for (const zrcadlo of [false, true])
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -9; dx <= 9; dx++) {
        let n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
        for (let y = Math.max(0, dy); y < Math.min(VYSKA, VYSKA + dy); y++)
          for (let x = Math.max(0, dx); x < Math.min(SIRKA, SIRKA + dx); x++) {
            const p = a[y * SIRKA + x];
            const bx = x - dx;
            const q = b[(y - dy) * SIRKA + (zrcadlo ? SIRKA - 1 - bx : bx)];
            n++; sa += p; sb += q; saa += p * p; sbb += q * q; sab += p * q;
          }
        const r = (n * sab - sa * sb) / Math.sqrt((n * saa - sa * sa) * (n * sbb - sb * sb) || 1);
        if (r > nej) nej = r;
      }
  return nej;
}

/** Je jeden záběr přiblíženým výřezem druhého? Okno různé velikosti jezdí po obrázku `a` a porovnává se s celým `b`. */
function jeVyrez(a: Otisk, b: Otisk) {
  const W = 16;
  const V = 9;
  const vzorek = (o: Otisk, x: number, y: number) => {
    const x0 = Math.min(SIRKA - 2, Math.floor(x));
    const y0 = Math.min(VYSKA - 2, Math.floor(y));
    const fx = x - x0;
    const fy = y - y0;
    const i = y0 * SIRKA + x0;
    return (o[i] * (1 - fx) + o[i + 1] * fx) * (1 - fy) + (o[i + SIRKA] * (1 - fx) + o[i + SIRKA + 1] * fx) * fy;
  };
  const okno = (o: Otisk, m: number, px: number, py: number, zrcadlo = false) => {
    const v = new Float64Array(W * V);
    let prumer = 0;
    for (let y = 0; y < V; y++)
      for (let x = 0; x < W; x++) {
        const sloupec = zrcadlo ? W - 1 - x : x;
        const q = vzorek(o, Math.max(0, px + ((sloupec + 0.5) / W) * SIRKA * m - 0.5), Math.max(0, py + ((y + 0.5) / V) * VYSKA * m - 0.5));
        v[y * W + x] = q;
        prumer += q / v.length;
      }
    let norma = 0;
    for (let i = 0; i < v.length; i++) norma += (v[i] -= prumer) ** 2;
    norma = Math.sqrt(norma) || 1;
    for (let i = 0; i < v.length; i++) v[i] /= norma;
    return v;
  };
  const cele = [okno(b, 1, 0, 0), okno(b, 1, 0, 0, true)];
  for (const m of [0.88, 0.78, 0.68, 0.58, 0.5])
    for (let py = 0; py <= VYSKA * (1 - m) + 0.01; py += 1)
      for (let px = 0; px <= SIRKA * (1 - m) + 0.01; px += 1) {
        const v = okno(a, m, px, py);
        for (const c of cele) {
          let r = 0;
          for (let i = 0; i < v.length; i++) r += v[i] * c[i];
          if (r > PODOBNOST_VYREZU) return true;
        }
      }
  return false;
}
const stejne = (a: Otisk, b: Otisk) => podobnost(a, b) > PODOBNOST || jeVyrez(a, b) || jeVyrez(b, a);

const souhrn = { ok: 0, preskoceno: 0, bez: 0 };
const fronta = [...tituly];
async function pracuj() {
  for (let t = fronta.shift(); t; t = fronta.shift()) {
    if (jen.length ? !jen.includes(t.slug) : !force && fotky[t.slug]) {
      souhrn.preskoceno++;
      continue;
    }
    const zdroj = plakaty[t.slug]?.zdroj;
    if (!zdroj?.startsWith('tmdb:')) {
      souhrn.bez++;
      console.log(`bez TMDB    ${t.nazev}`);
      continue;
    }
    try {
      const res = await fetch(`https://api.themoviedb.org/3/${zdroj.slice(5)}/images?include_image_language=null`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      // Bez textu, aspoň HD, nejlépe hodnocené nahoře
      const kandidati = ((data.backdrops ?? []) as Obrazek[])
        .filter((b) => b.iso_639_1 === null && b.width >= 1280)
        .sort((a, b) => b.vote_average - a.vote_average || b.vote_count - a.vote_count)
        .slice(0, KANDIDATU);
      const vyber: string[] = [];
      const otisky: Otisk[] = [];
      for (const k of kandidati) {
        if (vyber.length === POCET) break;
        const o = await otisk(k.file_path);
        if (otisky.some((x) => stejne(x, o))) continue;
        otisky.push(o);
        vyber.push(k.file_path);
      }
      if (vyber.length) {
        fotky[t.slug] = vyber;
        souhrn.ok++;
      } else {
        souhrn.bez++;
        console.log(`bez záběrů  ${t.nazev}`);
      }
    } catch (e) {
      console.log(`chyba       ${t.nazev}: ${(e as Error).message}`);
    }
  }
}
await Promise.all(Array.from({ length: 8 }, pracuj));

const serazene = Object.fromEntries(Object.keys(fotky).sort().map((k) => [k, fotky[k]]));
writeFileSync(vystup, JSON.stringify(serazene, null, 1) + '\n');
console.log('Souhrn:', souhrn);
