import { hry } from '../data/hry';
import { knihy } from '../data/knihy';
import { komiksy } from '../data/komiksy';
import { rokyTitulu, tituly, typy } from '../data';

export function GET() {
  const data = tituly.map((t) => ({
    s: t.slug,
    n: t.nazev,
    o: t.original ?? '',
    r: rokyTitulu(t),
    t: typy[t.typ].nazev,
  }));
  // `u` = sekce webu, u titulů se vynechává
  const dalsi = [
    ...knihy.map((k) => ({ u: 'knihy', s: k.slug, n: k.nazev, o: k.original ?? '', r: String(k.rok), t: 'Kniha' })),
    ...komiksy.map((k) => ({ u: 'komiksy', s: k.slug, n: k.nazev, o: k.original ?? '', r: String(k.rok), t: 'Komiks' })),
    ...hry.map((h) => ({ u: 'hry', s: h.slug, n: h.nazev, o: '', r: String(h.rok), t: 'Hra' })),
  ];
  return new Response(JSON.stringify([...data, ...dalsi]), { headers: { 'Content-Type': 'application/json' } });
}
