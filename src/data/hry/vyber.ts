/**
 * Výběr sci-fi her z katalogu RetroWebu (retroweb.eu). Texty, obaly a snímky k nim stahuje
 * scripts/nacti-hry.ts do src/data/hry/hry.json a public/hry/.
 *
 * Řádek: název přesně podle RetroWebu | subžánry (první = hlavní) | tituly z katalogu, se kterými hra souvisí
 */
export const vyber = `
Half-Life|prvni-kontakt
Half-Life 2|dystopie,prvni-kontakt
Half-Life: Opposing Force|prvni-kontakt
Portal|umela-inteligence,komedie
Portal 2|umela-inteligence,komedie
Doom|kosmicky-horor
Doom II: Hell on Earth|kosmicky-horor
Doom 3|kosmicky-horor
Doom Eternal|kosmicky-horor
Crysis|prvni-kontakt
Titanfall 2|umela-inteligence,space-opera
BioShock|dystopie,genetika
BioShock 2|dystopie,genetika
BioShock Infinite|dystopie,cestovani-casem
S.T.A.L.K.E.R.: Shadow of Chernobyl|postapo|stalker
S.T.A.L.K.E.R.: Clear Sky|postapo|stalker
S.T.A.L.K.E.R.: Call of Pripyat|postapo|stalker
S.T.A.L.K.E.R. 2: Heart of Chornobyl|postapo|stalker
Metro 2033|postapo
Metro: Last Light|postapo
Metro Exodus|postapo
Fallout|postapo|fallout
Fallout 2|postapo|fallout
Fallout 3|postapo|fallout
Fallout: New Vegas|postapo|fallout
Fallout 4|postapo|fallout
Fallout 76|postapo|fallout
Fallout Tactics: Brotherhood of Steel|postapo|fallout
Wasteland|postapo
Wasteland 2|postapo
Mad Max|postapo|sileny-max
Deus Ex|kyberpunk,dystopie
Deus Ex: Invisible War|kyberpunk,dystopie
Deus Ex: Human Revolution|kyberpunk,genetika
Cyberpunk 2077|kyberpunk|cyberpunk-edgerunners
Syndicate|kyberpunk,dystopie
Blade Runner|kyberpunk,umela-inteligence|blade-runner
Beneath a Steel Sky|kyberpunk,dystopie
System Shock|kyberpunk,umela-inteligence
System Shock 2|kosmicky-horor,umela-inteligence
Uplink|kyberpunk
Omikron: The Nomad Soul|kyberpunk
Katana ZERO|kyberpunk,dystopie
Dead Space|kosmicky-horor
Alien: Isolation|kosmicky-horor|vetrelec
Aliens versus Predator|kosmicky-horor|vetrelci,predator
Project Firestart|kosmicky-horor
Alien Breed / Tower Assault|kosmicky-horor
Enemy Zero|kosmicky-horor
Returnal|kosmicky-horor,cestovani-casem
Quake II|prvni-kontakt
Quake 4|prvni-kontakt
Unreal|prvni-kontakt
Unreal Tournament|space-opera
Unreal Tournament 2004|space-opera
Halo: Combat Evolved|space-opera
Halo 2|space-opera
Halo: Reach|space-opera
Halo: The Master Chief Collection|space-opera
Halo Infinite|space-opera
Halo Wars 2|space-opera
Gears of War|prvni-kontakt
Gears 5|prvni-kontakt
Destiny 2|space-opera
Warframe|space-opera
Borderlands|space-opera,komedie
Borderlands 2|space-opera,komedie
Red Faction: Guerrilla|dystopie
Lost Planet: Extreme Condition|prvni-kontakt
Vanquish|umela-inteligence
Far Cry 3: Blood Dragon|komedie,kyberpunk
Mass Effect|space-opera,prvni-kontakt
Mass Effect 2|space-opera
Mass Effect 3|space-opera
Star Wars: Knights of the Old Republic|space-opera|star-wars-nova-nadeje
Star Wars: Knights of the Old Republic II - The Sith Lords|space-opera
Star Wars Jedi Knight: Dark Forces II|space-opera
Star Wars: Jedi Knight II - Jedi Outcast|space-opera
Star Wars Jedi Knight: Jedi Academy|space-opera
Star Wars: Dark Forces|space-opera
Star Wars: X-Wing|space-opera
Star Wars: TIE Fighter|space-opera
Star Wars: X-Wing Alliance|space-opera
Star Wars: Republic Commando|space-opera
Star Wars: Empire at War|space-opera
Star Wars: The Old Republic|space-opera
Star Wars: Battlefront II|space-opera
Star Wars Jedi: Fallen Order|space-opera
Star Wars: Rebel Assault|space-opera
Star Wars Episode I: Racer|space-opera
Star Trek: 25th Anniversary|space-opera,prvni-kontakt|star-trek
Star Trek: Judgment Rites|space-opera,prvni-kontakt|star-trek
Star Trek: Voyager – Elite Force|space-opera|star-trek-voyager
Star Trek: Elite Force II|space-opera
Star Trek: Bridge Commander|space-opera
Star Trek: Armada|space-opera
Star Trek: Starfleet Command|space-opera
Star Trek: Klingon Academy|space-opera
Star Trek Online|space-opera
Wing Commander|space-opera
Wing Commander II: Vengeance of the Kilrathi|space-opera
Wing Commander III: Heart of the Tiger|space-opera
Wing Commander IV: The Price of Freedom|space-opera
Wing Commander: Prophecy|space-opera
Wing Commander: Privateer|space-opera
FreeSpace 2|space-opera
Independence War|hard-sf,space-opera
Independence War II: Edge of Chaos|hard-sf,space-opera
Elite|space-opera
Frontier: Elite II|hard-sf,space-opera
EVE Online|space-opera
No Man's Sky|space-opera,prvni-kontakt
Starfield|space-opera
Stellaris|space-opera,prvni-kontakt
Master of Orion|space-opera
Master of Orion II: Battle at Antares|space-opera
Imperium Galactica|space-opera
Homeworld|space-opera
Homeworld: Cataclysm|space-opera,kosmicky-horor
Homeworld 2|space-opera
Homeworld: Deserts of Kharak|space-opera
Homeworld 3|space-opera
Nexus: The Jupiter Incident|space-opera
Conquest: Frontier Wars|space-opera
FTL: Faster Than Light|space-opera
Space Engineers|hard-sf
StarCraft|space-opera,prvni-kontakt
StarCraft II: Wings of Liberty|space-opera
Total Annihilation|umela-inteligence
Supreme Commander|umela-inteligence
Command & Conquer|prvni-kontakt
Command & Conquer: Tiberian Sun|prvni-kontakt,dystopie
Command & Conquer 3: Tiberium Wars|prvni-kontakt
Command & Conquer: Red Alert|cestovani-casem
Command & Conquer: Red Alert 2|cestovani-casem,komedie
Dune|space-opera|duna-1984
Dune II: The Building of a Dynasty|space-opera|duna-1984
Emperor: Battle for Dune|space-opera|duna-1984
Warhammer 40,000: Dawn of War|space-opera
Warhammer 40,000: Space Marine|space-opera
Ground Control|space-opera
Earth 2160|space-opera
Original War|cestovani-casem
UFO: Enemy Unknown|prvni-kontakt
X-COM: Terror from the Deep|prvni-kontakt,kosmicky-horor
X-COM: Apocalypse|prvni-kontakt,dystopie
XCOM: Enemy Unknown|prvni-kontakt
XCOM 2|prvni-kontakt,dystopie
UFO: Aftermath|prvni-kontakt,postapo
Sid Meier's Alpha Centauri|hard-sf,prvni-kontakt
Sid Meier's Civilization: Beyond Earth|hard-sf
RimWorld|space-opera,hard-sf
Frostpunk|postapo,dystopie
Factorio|hard-sf
Satisfactory|hard-sf,komedie
Subnautica|prvni-kontakt
Outer Wilds|cestovani-casem,hard-sf
The Dig|prvni-kontakt,hard-sf
Another World|prvni-kontakt
Flashback: The Quest for Identity|prvni-kontakt,kyberpunk
I Have No Mouth, and I Must Scream|umela-inteligence,postapo
Zak McKracken and the Alien Mindbenders|komedie,prvni-kontakt
Day of the Tentacle|cestovani-casem,komedie
Space Quest IV: Roger Wilco and the Time Rippers|komedie,cestovani-casem
Tex Murphy: Under a Killing Moon|postapo,komedie
The Journeyman Project 3: Legacy of Time|cestovani-casem
The Feeble Files|komedie,dystopie
Captain Blood|prvni-kontakt,genetika
Outcast|prvni-kontakt
Anachronox|space-opera,komedie
Septerra Core: Legacy of the Creator|umela-inteligence
Oddworld: Abe's Oddysee|dystopie,komedie
Fahrenheit|prvni-kontakt
Beyond: Two Souls|genetika
Detroit: Become Human|umela-inteligence,dystopie
NieR:Automata|umela-inteligence,postapo
Horizon Zero Dawn Complete Edition|postapo,umela-inteligence
Horizon Forbidden West Complete Edition|postapo,umela-inteligence
Death Stranding|postapo
The Last of Us Part I|postapo|the-last-of-us
The Last of Us Part II Remastered|postapo|the-last-of-us
Stellar Blade|postapo,genetika
Enslaved: Odyssey to the West Premium Edition|postapo
Inside|dystopie
Final Fantasy VII|dystopie,genetika
Ratchet & Clank: Rift Apart|space-opera,komedie
Star Trek: The Rebel Universe|space-opera
Duke Nukem 3D|komedie,prvni-kontakt
Descent|umela-inteligence
MDK|prvni-kontakt,komedie
Dino Crisis|cestovani-casem
Shadowgrounds|kosmicky-horor
Startopia|komedie,space-opera
Creatures Exodus|genetika,umela-inteligence
Battlefield 2142|postapo
Chaser|dystopie
RoboCop|kyberpunk|robocop
Paradroid|umela-inteligence
Impossible Mission|umela-inteligence
Uridium|space-opera
Turrican II: The Final Fight|umela-inteligence
Carrier Command|hard-sf
Midwinter|postapo
Captive|umela-inteligence,space-opera
R-Type|space-opera
Starglider|space-opera
`;
