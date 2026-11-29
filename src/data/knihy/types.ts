/** Sci-fi kniha (román, novela nebo sbírka povídek). */
export interface Kniha {
  slug: string;
  /** Český název (případně původní, pokud česky nevyšla). */
  nazev: string;
  /** Původní název, pokud se liší od českého. */
  original?: string;
  /** Slug autora z pole `autori` (u dvojic jako Strugačtí jeden společný slug). */
  autor: string;
  /** Rok prvního vydání (u časopiseckých verzí rok prvního knižního nebo časopiseckého vydání podle zvyklosti). */
  rok: number;
  /** Země původu, např. 'USA', 'Velká Británie', 'Polsko', 'SSSR', 'Československo'. */
  zeme: string;
  /** Slugy ze `src/data/subzanry.ts`. */
  subzanry: string[];
  /** Jedna až dvě věty – háček. */
  perex: string;
  /** Dva odstavce textu. */
  text: string[];
  /** Proč číst – jedna až dvě věty. */
  proc: string;
  /** Povinná četba žánru. */
  mustRead?: boolean;
  /** Český překlad / první české vydání – jen pokud je údaj jistý. */
  preklad?: string;
  /** Slugy filmů a seriálů z katalogu, které knihu adaptují. Neexistující se při sestavení tiše vynechají. */
  adaptace?: string[];
  /** Dotaz pro Open Library, pokud se kniha hledá jinak než podle originálního názvu (např. anglický překlad). */
  olHledat?: { title: string; author?: string };
}

export interface Autor {
  slug: string;
  /** Jméno v české podobě (Stanislaw Lem → Stanisław Lem, Strugackij → Arkadij a Boris Strugačtí). */
  jmeno: string;
  /** Země, se kterou je autor spojen. */
  zeme: string;
  narozen?: number;
  zemrel?: number;
  /** Krátký medailonek, 2–3 věty. */
  medailon: string;
}

export interface Davka {
  knihy: Kniha[];
  autori: Autor[];
}
