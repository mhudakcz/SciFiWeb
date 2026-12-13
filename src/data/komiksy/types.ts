/** Podoba vydání: jednotlivé album, dlouhá série, uzavřený grafický román, manga nebo novinový strip. */
export type Forma = 'album' | 'serie' | 'graficky-roman' | 'manga' | 'strip';

/** Sci-fi komiks (album, série, grafický román, manga nebo strip). */
export interface Komiks {
  slug: string;
  /** Český název (případně původní, pokud česky nevyšel). */
  nazev: string;
  /** Původní název, pokud se liší od českého. */
  original?: string;
  /** Slugy tvůrců z pole `tvurci`: scénárista první, pak kreslíř (u autora, který dělá obojí, jen jeden). */
  tvurci: string[];
  /** Rok, kdy komiks začal vycházet. */
  rok: number;
  /** Rok konce u sérií; `null` = stále vychází. U uzavřených děl vynechat. */
  rokDo?: number | null;
  /** Země původu, např. 'Francie', 'Belgie', 'Japonsko', 'USA', 'Velká Británie', 'Československo'. */
  zeme: string;
  /** Původní vydavatel či časopis (Métal hurlant, 2000 AD, Image, Kodanša…) – jen pokud je údaj jistý. */
  vydavatel?: string;
  forma: Forma;
  /** Rozsah, např. '6 alb', '33 svazků', '1 svazek' – jen pokud je údaj jistý. */
  rozsah?: string;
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
  /** Vhodné pro děti. */
  deti?: boolean;
  /** České vydání (nakladatelství, rok) – jen pokud je údaj jistý. */
  ceskeVydani?: string;
  /** Slugy filmů a seriálů z katalogu, které komiks adaptují nebo z něj vycházejí. Neexistující se tiše vynechají. */
  adaptace?: string[];
  /** Článek na Wikipedii s obálkou, např. 'en:Akira (manga)' nebo 'fr:L'Incal'. */
  wiki?: string;
}

export interface Tvurce {
  slug: string;
  /** Jméno v české podobě (japonská jména v české transkripci: Kacuhiro Ótomo). */
  jmeno: string;
  zeme: string;
  narozen?: number;
  zemrel?: number;
  /** Krátký medailonek, 2–3 věty. */
  medailon: string;
}

export interface DavkaKomiksu {
  komiksy: Komiks[];
  tvurci: Tvurce[];
}
