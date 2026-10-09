# Krakenfaust: Story Bible

This is the narrative canon of Krakenfaust as it ships, followed by notes for writers who extend it. It was compiled from the current source in `src/game/`:

- text: `02_lang.js` (`STR` and `MTEXT`);
- characters and bosses: `07_gameplay.js` (`CHARS`, `BOSSES`);
- mission order and scripting: `08_missions.js`;
- dialogue delivery: `09_game.js`;
- visual iconography: `04_draw2d.js`, `05_three.js` and `06_models.js`.

German (DE) and English (EN) are the reference languages. The game also ships FR, ES, IT, PT, PL and RU, which the file header marks as needing a native-speaker review. Quotations below are EN, with DE in italics where the wording matters. Appendix A has every line in both languages. For how the text is wired into the game, see [`ARCHITECTURE.md`](ARCHITECTURE.md) §8 and §10.

**Contents**

- Part I: Canon. [1 Premise and setting](#1-logline-setting-and-premise) · [2 Factions](#2-factions) · [3 Characters](#3-characters) · [4 Campaign](#4-the-campaign-8-missions-in-play-order) · [5 Ending](#5-the-ending) · [6 Horde mode](#6-horde-mode) · [7 Tone and motifs](#7-tone-humor-and-recurring-motifs)
- Part II: Writer's notes. [8 Implementation notes](#8-narrative-implementation-notes-for-writers) · [9 Continuity issues](#9-continuity-issues-in-the-current-text) · [10 Gaps, opportunities and guardrails](#10-gaps-and-opportunities)
- Appendices. [A Full mission script](#appendix-a-full-mission-script) · [B Glossary](#appendix-b-glossary-de--en)

---

# Part I: Canon

## 1. Logline, setting and premise

**Logline:** In 2049, a deep-sea holdout of WWII-era fanatics is poisoning the Atlantic. The fish fight back.

**Tagline:** "Deep-sea resistance against the Legion of the Abyss" / *"Tiefsee-Widerstand gegen die Legion vom Abgrund"*

**Background text.** This is the full text of the Credits screen section "Background" / *"Hintergrund"*:

> 2049. When everything was lost in 1945, a flotilla of engineers and fanatics vanished into the depths of the Atlantic shelf. Over decades the hideout became a modern fortress: reactor, drones, armored divers. Only the uniforms, ranks and rituals stayed the same.
>
> The Legion of the Abyss is poisoning the sea to claim it. But the sea has grown teeth: leaks from their reactor changed the life on the reef. Octopuses, sharks and fish learned, thought, and armed themselves with captured tech. A defector from the Legion, engineer Dr. Ines Falk, helped them do it.
>
> They call themselves Krakenfaust.

The premise in short:

- **1945.** A flotilla of engineers and fanatics vanished into the Atlantic shelf.
- **The decades that followed.** The hideout grew into **Festung Abgrund (Fortress Abyss)**, a modern fortress with a reactor, drones and armored divers, but the same uniforms, ranks and rituals.
- **The threat.** The **Legion vom Abgrund (Legion of the Abyss)** is poisoning the sea to claim it.
- **The twist.** "The sea has grown teeth." Reactor leaks uplifted the reef life. Octopuses, sharks and fish learned, thought, and armed themselves with captured tech.
- **The catalyst.** A Legion defector, engineer **Dr. Ines Falk**, helped them.
- **The name.** They call themselves **Krakenfaust**, roughly "Kraken Fist".

**Timeline anchors in the text**

| When | What |
|---|---|
| 1944 | The ships of the Wreck Field sank. The Legion now uses them as storage. |
| 1945 | The flotilla vanished. |
| "A hundred years" | A recurring phrase. Säbel: "a hundred years of rust". The Admiral: "a hundred years of discipline", "for a hundred years we waited". The epilogue: "refused to change its uniforms for a hundred years". |
| 12 years | How long Falk worked at the docks before she defected. |
| Days to weeks | The pace of the campaign: "Without supplies the fortress won't last two weeks." |
| 2049 | The present day. |

**Geography revealed by the campaign**

| Area | Details |
|---|---|
| Outer Reef | Sunlit reef. The fortress silhouette sits on the horizon with searchlights and a red beacon. |
| Fog Bank seamount | A concrete bunker signed **"HORCHPOSTEN 4"**, which implies at least four listening posts. |
| Wreck Field | A trench with the exit at its northern edge. |
| Fortress Docks | **"FESTUNG ABGRUND · DOCK II"**, "SEKTOR 7", "KEIN ZUTRITT". |
| Torpedo Magazine | Behind the docks: **"TORPEDOMAGAZIN · ZONE B"**, plus the joke sign **"RAUCHEN VERBOTEN"** (no smoking, underwater). |
| Cooling Shaft | 200 m deep: "KÜHLSCHACHT 1", "DRUCKVENTIL", "ACHTUNG TURBINE", "SEKTOR 9". |
| Reactor airlock | At the bottom of the shaft. |
| Command Center | **"KOMMANDOZENTRALE"**, "above the reactor". Screens read "SEKTORLAGE" and "REAKTORSTATUS"; the map table reads "FESTUNG ABGRUND". |
| Reactor Core | Reached by lift: **"REAKTOR · HAUPTKAMMER"**, "STRAHLUNG", **"FLUCHTTUNNEL"** (the evacuation tunnel). |

**The campaign as a body.** The text takes the fortress apart like a body. This is implicit but consistent, and it is a strong spine for any expansion:

1. **Eyes.** The buoys: "the fortress sees every fin".
2. **Ears.** The listening post is "the ears of the fortress".
3. **Stomach.** The supply line.
4. **Heart.** "The docks are the Legion's heart."
5. **Teeth.** The torpedo magazine, "the powder keg".
6. **Lungs and circulation.** The cooling shaft.
7. **Brain.** The command center is "the brain of the Legion".
8. **The core itself.**

---

## 2. Factions

### 2.1 Krakenfaust (the resistance)

- **Who they are.** Reef animals uplifted by the leaking reactor, organized as a guerrilla commando cell that strikes at the fortress step by step.
- **Equipment.** Captured and repurposed Legion tech, built with Falk's help. The HUD reflects this: plasma, railgun and minigun, plus pickups for spread shot, hyper rail, rockets and shield. The health bar is labelled **"Oxygen" / "Sauerstoff"**.
- **Visual identity.** Sonar-cyan (#39d4ff) glowing visors and gun accents, natural creature colors and bone-white UI. This sets them apart from the Legion's black, red and field grey.
- **Field team.** The fighters Oktavian, Säbel and Hammer, with Falk on the radio.
- **Undefined.** No other members, civilians, base or home reef are named or shown.
- **The squad is canonically three.** Every fighter speaks lines in the mission script, whichever fighter the player picked. A solo Säbel player still hears Oktavian and Hammer on the radio. Co-op has two players but there are three voices.

### 2.2 Legion vom Abgrund (Legion of the Abyss)

**Concept.** A WWII remnant frozen in time. It has modern technology (reactor, drones, jetpacks, railguns, turrets) but keeps the uniforms, ranks and rituals of 1945. The satire targets this stasis: "The Legion that refused to change its uniforms for a hundred years goes down wearing them."

**Stated goal.** It is "poisoning the sea to claim it". In the command center Falk confirms that the reactor "was never built for power. It is a weapon." She hints at this earlier, in the docks: "I saw what the reactor was built for." What the weapon is meant to do is never specified.

**Rhetoric.** Duty, discipline, honor, "no prisoners", "no mercy". The Legion dehumanizes the heroes as **"fish"** and **"animals"** (*"die Tiere"*). It never delivers an ideological speech. Its lines are short and pompous, and they are punctured at once.

**Ranks and units** (German naval and army vocabulary)

| DE | EN | Notes |
|---|---|---|
| Großadmiral | Grand Admiral | Supreme commander, von Stahlgrund |
| Kapitän | Captain | Naval rank. Wessel. |
| Hauptmann | Captain | Army/air rank. Rabe. EN uses "Captain" for both. |
| Oberingenieurin | Chief Engineer | Harms |
| Jagdstaffel Drei | Hunting Squadron Three | Rabe's jet divers |
| Leibgarde (des Großadmirals) | (the Grand Admiral's) guard | Elite wave in the Command Center |
| Sprengkommando | Demolition squad | Wreck Field |
| Panzertaucher(-Elite) | (Elite) armored divers | Heavy unit with a shield |
| Jet-Taucher | Jet divers | Jetpack unit |
| Horchposten | Listening post | Sonar station |
| Legion-Funk | Legion radio | Generic hostile speaker |

**Unit roster** (`ENEMIES`)

| Unit | Look and role |
|---|---|
| Divers | Field-grey (*feldgrau*) suits, a helmet with the classic coal-scuttle (Stahlhelm-type) profile, a glowing red visor slit, rifles with red stripes. |
| Heavy armored divers | Darker field grey, steel shoulder plates, a Balkenkreuz riot shield. |
| Jet divers | Jetpacks. The "jet leader" variant has four times the HP. |
| Drones | Torpedo-shaped, with a red eye and a Balkenkreuz. |
| Turrets | Ceiling- and floor-mounted. |
| Sea mines | Chained, anchored above the seabed. |

**Iconography and how it is framed**

- **Faction emblem.** A fictional **"Zahnrad-Anker" (gear-anchor)**: a gear ring around an anchor. The code comment reads "Not a historical symbol." It appears on black banners with red bands, gates, U-boats, the Steel Kraken, the Admiral's chest plate and the hostile radio icon.
- **Balkenkreuz.** The straight-armed cross marking from WWII-era vehicles. The code comment reads "historic vehicle marking, still a Bundeswehr emblem; not a §86a symbol". It appears on drones, heavy shields, U-boats, the 1944 wrecks, depots, gates, the fortress, the Steel Kraken and the Admiral.
- **Palette and type.** Field-grey uniforms, red-on-black banners, German stencil signage (Black Ops One font), and the U-boat hull plate "U-7".
- **Deliberately absent.** No swastikas, no SS runes, no real people, no real songs or salutes. The fictional emblem stands in for symbols prohibited under German law (§86a StGB).

**Content notice** ("Before you dive" / *"Bevor du abtauchst"*). It is shown before the title screen on first launch and is always available under Options:

> Krakenfaust is a work of fiction. It shows stylized violence against soldiers of an invented organization that models itself on the Wehrmacht and National Socialism. That ideology is not glorified. It is the enemy.
>
> Not suitable for children. Contains rapid light changes and flashing effects.

The credits add: "All characters, places and organizations are fictional. Any resemblance to living persons is unintended." They also state that design, code, 3D models, art and music are procedurally generated, with no external assets, and that the engine is Three.js (MIT license).

The framing therefore has three parts:
1. The organization is invented, and it explicitly *models itself on* the historical one.
2. The ideology is the enemy.
3. The violence is stylized.

The writing supports this. The Legion is absurd, ossified, poisonous and dehumanizing. It is always undercut by the heroes, and the epilogue mocks it rather than mourning it.

---

## 3. Characters

### 3.1 The fighters (playable; `CHARS`)

**Oktavian, "The Commander" (*"Der Kommandant"*), octopus.** Id `krake`.
- **Kit.** "Eight arms, two plasma cannons. Sturdy, balanced, patient." Armor 3, Speed 3, Firepower 3. Weapon: Twin plasma (*Doppel-Plasma*). Special: Ink cloud (*Tintenwolke*), which blinds enemies for 4 s and halves damage taken.
- **Look.** Rust-orange, with a dark visor band and cyan glow strips. A stern brow line gives him a determined expression.
- **Voice.** The calm leader, with dry arithmetic humor, and the squad's moral center.
  - "Copy. Eight arms, three buoys. The math works." The DE *"Acht Arme, drei Bojen. Das geht sich aus."* uses an Austrian idiom, a subtle regional flavor.
  - "Eight arms, and I am not supposed to touch anything. Hard."
  - To Falk: "Twelve years. And you still left." This is the only personal question anyone asks in the game.
  - To the Admiral: "Fish that can read your maps. Falk, start the download." and "Your duty poisoned the sea. Ours is to end it."
- **Implied backstory.** Hammer says the Legion "copied Oktavian" to build the Steel Kraken, which hints that the Legion studied him at some point.

**Säbel, "The Blade" (*"Die Klinge"*), swordfish.** Id `schwert`.
- **Kit.** "Fastest fish in the deep. Little armor, lots of precision." Armor 2, Speed 5, Firepower 3. Weapon: Railgun (hitscan, pierces 3). Special: Ram dash (*Sturmstoß*), an invulnerable sprint that pierces everything in its path.
- **Look.** Steel blue, with a pale sword bill.
- **Voice.** Cocky speedster, and a loud-mouthed cynic about the Legion's pretensions.
  - "A hundred years of rust and they call it legacy." (*"Hundert Jahre Rost und sie nennen es Vermächtnis."*)
  - "Two hundred metres straight down. Finally a course that suits me."
  - "Then let's make them deaf. I was never quiet anyway."

**Hammer, "The Battering Ram" (*"Der Rammbock"*), armored hammerhead shark.** Id `hammer`.
- **Kit.** "Armored hammerhead with a minigun. Slow, but unstoppable." Armor 5, Speed 2, Firepower 4. Weapon: Minigun. Special: Torpedo salvo (*Torpedosalve*), four homing torpedoes with blast damage.
- **Voice.** Laconic, deadpan, heavy. Hammer delivers every boss retort.
  - "Nets tear. Ask the fishermen." This answers Wessel and hints at a personal history with nets.
  - "A tin kraken. They copied Oktavian and did it badly."
  - "A courier. That message is not getting delivered."
  - "Honor. That word ran out of oxygen down here a long time ago." (*"Ehre. Das Wort hat hier unten keinen Sauerstoff mehr."*) This is the game's thematic mic drop.

**Open decision.** Säbel and Hammer have no stated gender or pronouns in either reference language. Oktavian's name reads as masculine.

### 3.2 Dr. Ines Falk (ally; speaker `FALK`, "Dr. Falk")

- **Role.** A Legion engineer turned defector. She worked twelve years at the fortress docks and helped uplift and arm the reef animals. She runs mission control, is heard only on the radio, and is the only named character with a first name.
- **Function in the script.** She opens almost every mission and closes every one. Her closing line appears on the mission-complete screen.
- **Voice.** Precise, technical, terse. Her distinctive "shoot this, not that" corrections:
  - "Shoot the transmitters, not the chains."
  - "Hit the valve wheel, not the pipe."
  - "The depots glow blue; you can't miss them."
  - Under pressure: "Swim!", "Hold on!", "Hold the hall!", "swim for your lives!"
- **Emotional core.** One exchange: "I saw what the reactor was built for. After that I could not stay." (*"Ich habe gesehen, wofür der Reaktor gebaut wurde. Danach konnte ich nicht bleiben."*)
- **Arc beats in the text.** Docks: insider guilt. Command Center: proof that the reactor is a weapon. Core: she calls the escape.
- **Undefined.** Her physical location, her relationship to Harms and the Admiral, how she met the animals, and her life inside the Legion.

### 3.3 Villains and bosses

**Kapitän Wessel and U-Fuchs (Captain Wessel and U-Fox).** Boss of Mission 1.
- **Boss card.** "Legion guard boat · Captain Wessel". 760 HP.
- **Attacks.** Circles the arena firing its deck gun and torpedoes, drops mines from a hatch, deploys divers.
- **Line.** "Captain Wessel, U-Fox. You are fish. Fish end up in the net." (*"Ihr seid Fische. Fische enden im Netz."*)
- **Fate.** "U-Fox is going down." Wessel's own fate is unstated.
- **Model.** The hull plate reads "U-7". The model is shared with the courier and the docked boats.

**Kurier K-3 (Courier K-3).** Boss of Mission 2.
- **Boss card.** "Legion fast boat". 460 HP. A smaller, faster U-boat that fires only its gun and torpedoes.
- No named commander.

**Oberingenieurin Harms (Chief Engineer Harms).** The person behind the Mission 4 boss.
- **Boss card.** The Steel Kraken's subtitle: "Guardian of the docks · Chief Engineer Harms".
- **Only line,** delivered under the generic "Legion radio" speaker: "Chief Engineer Harms to Dock Two: release Project Steel Kraken. Let us show the animals what steel can do."
- Never seen. Her fate is unresolved. The briefing calls the Steel Kraken "her favorite project".

**Projekt Stahlkrake (Project Steel Kraken).** Boss of Mission 4. 1050 HP.
- **Body.** A riveted steel dome with a glowing red eye (the weak point), six segmented steel tentacles with red tips, a Balkenkreuz and the gear-anchor emblem.
- **Attacks.** Spiral bullet patterns, tentacle-tip lasers, tentacle slams, drone release, aimed bursts.
- It is a mechanical copy of Oktavian.

**Hauptmann Rabe and Jagdstaffel Drei (Captain Rabe and Hunting Squadron Three).** Mission 6.
- **Line.** "Captain Rabe, Hunting Squadron Three. The shaft is our ground. You will not reach the bottom alive."
- **In play,** Rabe is just a "jet leader" (a jet diver with four times the HP) in the second wave group. He has no boss intro, no boss health bar and no unique model.

**Großadmiral von Stahlgrund (Grand Admiral von Stahlgrund).** Final boss. 1450 HP.
- **Boss card.** "Master of Fortress Abyss" (*"Herr der Festung Abgrund"*).
- **Model.** An armored dive suit: steel torso, gold-trimmed epaulette blocks, coat or cape, a monocle (cyan lens, gold ring), the Stahlhelm-profile helmet under a glass dome, a cannon arm, shoulder torpedo launchers and leg thrusters.
- **Three phases, each announced with an on-screen toast:**
  1. Walks, fires cannon bursts and twin torpedoes.
  2. **"THRUSTERS ONLINE" / "SCHUBDÜSEN AKTIV"**: hovers, dashes, fires spirals, lays mines.
  3. **"NO RETREAT" / "KEIN RÜCKZUG"**: sweeping laser, bursts, summons jets, triple torpedoes, dashes.
- **Voice.** Formal, imperious, fatalistic.
  - "You are in my command center. A hundred years of discipline, and in the end I face fish."
  - "This is Grand Admiral von Stahlgrund. For a hundred years we waited for this day. That our enemy has fins changes nothing about our duty."
  - "Then we die with the fortress. That is more honor than you will ever understand."
- **Open question.** Whether he is a 1945 founder (now over 100 years old) or a successor is never addressed.

**Legion radio** (`LEGION`, "Legion radio" / *"Legion-Funk"*). Anonymous operators whose every line is an order or an alarm:
- "All posts: contact at the outer reef. Seal Sector Four. No prisoners."
- "Depots lost. Demolition squad: arm the minefield. The field is cleared in ninety seconds."
- "Listening post to fortress: masts lost, database being read. Courier K-3 is leaving. Stop them!"
- "Magazine alarm! All bulkheads sealed. Nobody leaves the magazine until the animals are dealt with."
- "Guard to the Grand Admiral: we are clearing the center. No mercy."

**Name motifs.** The Legion's named threats carry animal names: Fuchs (fox), Rabe (raven), Stahlkrake (steel kraken). Yet the Legion sneers at "animals". Falk's surname echoes *Falke* (falcon). "Stahlgrund" means "steel ground" or "steel bottom" and rhymes with "Abgrund" (abyss).

---

## 4. The campaign: 8 missions in play order

The order follows `MISSIONS` in `08_missions.js`. The `MTEXT` table in `02_lang.js` lists them as reef, wrecks, docks, shaft, sonar, magazine, command, core. This suggests the listening post, the magazine and the command center were inserted later, which explains several continuity errors (section 9).

**How dialogue is delivered**

- Each phase can trigger a dialogue group (`start`, `mid`, `boss` or `end`) 1.2 s after the phase begins (2.5 s for boss phases).
- Lines appear one at a time in a radio box at the bottom of the screen. Fighters show their portrait. Falk shows a cyan radio icon. The Legion and the Admiral show a red radio icon with the emblem.
- The first `end` line appears on the mission-complete screen, always labelled "Dr. Falk". The exception is the Reactor Core, whose `end` line plays in-game during the escape.

### Mission 1: Außenriff / Outer Reef
*"Approach to Fortress Abyss" (Anmarsch zur Festung Abgrund)*

- **Location.** A sunlit reef with kelp, coral and a lone wreck. The fortress looms on the horizon with searchlights, a blinking red beacon, banners and a giant Balkenkreuz.
- **Briefing.** Sonar buoys seal the reef; "while they transmit, the fortress sees every fin." Destroy the three buoys, clear the approach, and expect patrols and U-Fox, Captain Wessel's guard boat.
- **Objectives.**
  1. Destroy the three sonar buoys (they hang on anchor chains).
  2. Repel the patrol (two waves).
  3. Sink U-Fox.
- **Boss.** U-Fuchs, Captain Wessel.
- **Beats.**
  - *Start.* Falk: shoot the transmitters, not the chains. Oktavian: "Eight arms, three buoys. The math works."
  - *Mid (patrol).* Legion radio: "Contact at the outer reef. Seal Sector Four. No prisoners."
  - *Boss.* Wessel: "You are fish. Fish end up in the net." Hammer: "Nets tear. Ask the fishermen."
  - *End.* Falk: "U-Fox is going down. The reef is blind to them now. Next stop: the wreck field. That is where they keep their supplies." The next mission is actually the listening post (section 9, issue 1).

### Mission 2: Horchposten Nebelbank / Fog Bank Listening Post
*"The ears of the fortress" (Die Ohren der Festung)*

- **Location.** A seamount in murky green fog, topped by a concrete bunker ("HORCHPOSTEN 4") with banners, emblem and red neon. There are three turrets, and chained mines on the slopes.
- **Briefing.** Three antenna masts report every movement. Destroy them, hold the station until Falk downloads the Legion's tactical maps, and sink the courier submarine before it delivers the warning.
- **Objectives.**
  1. Destroy the three antenna masts.
  2. Hold the station until the download completes (45 s).
  3. Sink courier submarine K-3.
- **Boss.** Kurier K-3.
- **Beats.**
  - *Start.* Falk: "Without them the Legion is deaf." Säbel: "Then let's make them deaf. I was never quiet anyway."
  - *Mid (hold).* Legion radio: "Masts lost, database being read. Courier K-3 is leaving. Stop them!"
  - *Boss.* Hammer: "A courier. That message is not getting delivered."
  - *End.* Falk: "I have their patrol schedules and the location of the supply depots. The wreck field. That is where we hit them where it hurts." The DE line doubles a word: *"Dort treffen wir sie dort, wo es wehtut."*

### Mission 3: Wrackfeld / Wreck Field
*"The Legion's supply line" (Die Nachschublinie der Legion)*

- **Location.** Six shipwrecks from 1944, marked with the Balkenkreuz and turned into storage, among 26 chained mines. A sloping trench leads to an exit gate lit in cyan.
- **Briefing.** Ammunition and fuel are stacked "between the wrecks of the old war". Destroy four depots. The Legion will then blow the field; find the exit before the mines detonate.
- **Objectives.**
  1. Destroy the four supply depots (they glow blue).
  2. Eliminate the elite armored divers.
  3. Reach the exit before the mines detonate (90 s timer, chain-detonating mines).
- **Boss.** None.
- **Beats.**
  - *Start.* Falk: "These ships sank in 1944. The Legion turned the hulls into storage." Säbel: "A hundred years of rust and they call it legacy."
  - *Mid (at the escape, not the elite fight).* Legion radio: "Demolition squad: arm the minefield. The field is cleared in ninety seconds." Falk: "They are blowing everything. The exit is at the northern trench edge; follow the marker. Swim!"
  - *End.* Falk: "Without supplies the fortress won't last two weeks. Now we go through the front door: the docks."

### Mission 4: Docks der Festung / Fortress Docks
*"Behind the gates of Fortress Abyss" (Hinter den Toren von Festung Abgrund)*

- **Location.** A huge interior hall ("FESTUNG ABGRUND · DOCK II") with pillars, banners, Balkenkreuz decals, two U-boats moored on gantries, crates, hazard stripes, six ceiling turrets and two floor turrets, and the inner bulkhead gate.
- **Briefing.** "The docks are the Legion's heart: shipyard, armory, barracks." Four generators power the inner bulkhead. "Chief Engineer Harms will not give up her favorite project without a fight."
- **Objectives.**
  1. Destroy the four generators.
  2. *(Not listed in the briefing)* Repel the counterattack, an elite wave.
  3. Hold the docks until the bulkhead opens (40 s).
  4. Destroy Project Steel Kraken.
- **Boss.** Project Steel Kraken, under Chief Engineer Harms.
- **Beats.** This mission holds the game's only character moment.
  - *Start.* Falk: "I worked here for twelve years. The generators sit at the pillars. Stay away from the ceiling turrets." Oktavian: "Twelve years. And you still left." Falk: "I saw what the reactor was built for. After that I could not stay."
  - *Mid (hold).* Legion radio, voicing Harms: "Release Project Steel Kraken. Let us show the animals what steel can do."
  - *Boss.* Hammer: "A tin kraken. They copied Oktavian and did it badly."
  - *End.* Falk: "The bulkhead is open. Beyond it is the cooling shaft. It leads straight to the reactor. Von Stahlgrund knows we are coming now." This is the first mention of the Admiral. The next mission is actually the magazine (section 9, issue 2).

### Mission 5: Torpedomagazin / Torpedo Magazine
*"The powder keg of the fortress" (Das Pulverfass der Festung)*

- **Location.** A low hall of torpedo shelving ("TORPEDOMAGAZIN · ZONE B", "RAUCHEN VERBOTEN"), with hazard lines, four turrets and a side lock leading into an escape tunnel.
- **Briefing.** Behind the docks. Destroy six storage racks and let the chain reactions do the rest. Then hold until the lock opens and get out before the magazine blows.
- **Objectives.**
  1. Destroy six torpedo racks (of eight).
  2. Hold out until the lock opens (40 s).
  3. Leave the magazine before it explodes (75 s timer; the remaining racks detonate at random).
- **Boss.** None.
- **Beats.**
  - *Start.* Falk: "Every hit can take the neighbors with it." Oktavian: "Eight arms, and I am not supposed to touch anything. Hard."
  - *Mid.* Legion radio: "Magazine alarm! All bulkheads sealed. Nobody leaves the magazine until the animals are dealt with." Falk: "The lock is on a time delay. I am bypassing it. Hold on!"
  - *End.* Falk: "The magazine is history. Without torpedoes their boats are just tin cans. On to the cooling shaft."

### Mission 6: Kühlschacht / Cooling Shaft
*"Descent into the fortress" (Abstieg ins Innere der Festung)*

- **Location.** A 200 m vertical cylinder: rusty pipes, red and amber neon rings, three spinning turbines at 150, 100 and 50 m, seven wall turrets, and signs ("KÜHLSCHACHT 1", "DRUCKVENTIL", "ACHTUNG TURBINE", "SEKTOR 9"). The player starts at the top and descends to a cyan-lit airlock pad.
- **Briefing.** Three valves regulate the reactor's pressure; sabotage them on the way down. Mind the turbines. Captain Rabe and his jet divers guard the shaft.
- **Objectives.**
  1. Sabotage the three pressure valves (in alcoves next to red lamps).
  2. Defeat Captain Rabe and his squadron.
  3. Reach the reactor airlock at the bottom of the shaft.
- **Boss.** None formally. Rabe is a beefed-up jet diver.
- **Beats.**
  - *Start.* Falk: "Hit the valve wheel, not the pipe. And stay clear of the turbines." Säbel: "Two hundred metres straight down. Finally a course that suits me."
  - *Mid (squadron).* Rabe on Legion radio: "The shaft is our ground. You will not reach the bottom alive."
  - *End.* Falk: "The reactor is running hot. Von Stahlgrund has barricaded himself in the core with everything he has left. This is the end, one way or another." The next mission is actually the Command Center (section 9, issue 3).

### Mission 7: Kommandozentrale / Command Center
*"The brain of the Legion" (Das Gehirn der Legion)*

- **Location.** A hall above the reactor: a holographic sonar map table ("FESTUNG ABGRUND"), video walls ("SEKTORLAGE", "REAKTORSTATUS"), a raised gallery, a row of banners, a large emblem, four relay servers, ceiling turrets and a cyan-ringed lift.
- **Briefing.** Destroy the four relays, repel the Grand Admiral's guard, and hold the hall until Falk has extracted the reactor plans. Then take the lift down into the core.
- **Objectives.**
  1. Destroy the four relay servers.
  2. Repel the Grand Admiral's guard.
  3. Hold the hall until the reactor plans are extracted (45 s).
  4. Reach the lift to the reactor core.
- **Boss.** None. The elite guard wave includes a jet leader.
- **Beats.**
  - *Start.* The Admiral's first appearance on air: "You are in my command center. A hundred years of discipline, and in the end I face fish." Oktavian: "Fish that can read your maps. Falk, start the download."
  - *Mid (guard wave).* Legion radio: "Guard to the Grand Admiral: we are clearing the center. No mercy." Falk: "The plans are huge. I need time. Hold the hall!"
  - *End.* Falk: "I have everything: four containment clamps, an evacuation tunnel, a reactor that was never built for power. It is a weapon. Let's end this."

### Mission 8: Reaktorkern / Reactor Core
*"The end of the Legion" (Das Ende der Legion)*

- **Location.** A vast chamber lit a sickly green and red. A glass reactor column glows green inside steel rings, held by four clamps. Catwalk rings, eight pillars, banners and decals, a "STRAHLUNG" warning, and a gate to the "FLUCHTTUNNEL".
- **Briefing.** Release the four clamps and the core goes unstable. Von Stahlgrund will face you in his armored dive suit. Defeat him, then you have ninety seconds to escape through the evacuation tunnel before the fortress implodes.
- **Objectives.**
  1. Release the four reactor clamps.
  2. *(Not listed in the briefing)* Repel the counterattack.
  3. Defeat Grand Admiral von Stahlgrund.
  4. Escape through the evacuation tunnel (90 s meltdown, with explosions, shaking and a pulsing core).
- **Boss.** Grand Admiral von Stahlgrund.
- **Beats.**
  - *Start.* The Admiral: "This is Grand Admiral von Stahlgrund. For a hundred years we waited for this day. That our enemy has fins changes nothing about our duty." Oktavian: "Your duty poisoned the sea. Ours is to end it."
  - *Boss start.* Falk: "The clamps are off. The core is going unstable. You won't have much time once he falls."
  - *Boss.* The Admiral: "Then we die with the fortress. That is more honor than you will ever understand." Hammer: "Honor. That word ran out of oxygen down here a long time ago."
  - *Phase toasts.* "THRUSTERS ONLINE", then "NO RETREAT".
  - *Escape (in-game).* Falk: "He is down. The core is going critical. The tunnel is behind the reactor; swim for your lives!"

---

## 5. The ending

There is one ending. The header **"The fortress has fallen" / "Die Festung ist gefallen"** appears over the dimmed last scene, with distant orange explosions. Three lines fade in:

1. "The reactor of Fortress Abyss goes dark. The pressure of the deep does the rest." (*"Der Reaktor von Festung Abgrund erlischt. Der Druck der Tiefe erledigt den Rest."*)
2. "The Legion that refused to change its uniforms for a hundred years goes down wearing them." (*"Die Legion, die ihre Uniformen hundert Jahre lang nicht wechseln wollte, geht mit ihnen unter."*)
3. "The reef breathes again. But the sea does not forget, and Krakenfaust keeps watch." (*"Das Riff atmet auf. Doch das Meer vergisst nicht, und Krakenfaust bleibt wachsam."*)

Then "Thanks for playing." appears with the total score, and the saved campaign is cleared.

There is no character epilogue. The fates of Falk, Harms, Wessel and Rabe are not told, and there is no reunion and no aftermath for the reef. "Krakenfaust keeps watch" is an open sequel hook.

---

## 6. Horde mode

- **Menu text.** "Horde mode / Horde-Modus: Endless waves, no respawns. How long can you last?"
- **Arena.** A reef-like seabed (a different seed) with one wreck and no fortress on the horizon. The objective reads "Survive the waves".
- **Escalation.** Waves start with drones and divers. Jets join from wave 2, heavies from wave 4, and jet leaders from wave 9. Every fifth wave adds two heavies and a jet leader. Each break between waves lasts 6 s and drops pickups. HUD: "Wave N", "Next wave in".
- **Game over.** "The horde prevailed." The best wave is recorded.
- **Narrative framing: none.** Horde mode has no briefing, no speaker, no dialogue, and no explanation of where or when it takes place. An unused string, `objHoldPos` ("Hold the position" / *"Halte die Stellung"*), is ready for use.

---

## 7. Tone, humor and recurring motifs

- **Register.** A B-movie premise (uplifted octopus commandos against a deep-sea WWII cult) played with a straight face. Clipped military radio prose, almost never more than two sentences per line. No exposition dumps; the briefings are tactical.
- **Humor.** Dry, deadpan and understated, built on understatement and arithmetic:
  - Oktavian's eight-arm jokes.
  - Hammer's one-line puncturing of villain pomp.
  - Säbel's swagger.
  - Set-dressing gags, such as "RAUCHEN VERBOTEN" underwater and the U-boats as "tin cans".
- **Seriousness.** The sea is being poisoned and the reactor is a weapon. Falk's defection is played straight and is the only emotional beat. The humor never mocks the victims; it mocks the Legion.
- **The Legion is always undercut.** Every boast is followed by a hero retort or by the Legion's own failure. The Legion never gets the last word in a scene.
- **Motifs.**
  - **"A hundred years" of stasis**: rust passed off as legacy, uniforms that never change.
  - **Fish, nets and "animals"**: dehumanizing language that the heroes turn back on the Legion.
  - **Steel against life**: Stahlgrund, Stahlkrake, "what steel can do", the "tin kraken", "tin cans".
  - **Oxygen and breath**: the HP bar is "Oxygen"; "Honor … ran out of oxygen"; "The reef breathes again."
  - **Senses and body**: the fortress's eyes are blinded, its ears deafened, and its heart, brain and core destroyed.
  - **Precision**: Falk's "this, not that" instructions.

---

# Part II: Writer's notes

## 8. Narrative implementation notes (for writers)

- **Text format.** Mission text lives in `MTEXT[id]` with `name`, `sub`, `brief`, `objectives[]` and `dialogue.{start, mid, boss, end}`. Each dialogue line is `{ s: speaker, de, en, fr, es, it, pt, pl, ru }`. Other dialogue block names are allowed and need no code change to trigger, as long as a phase names them.
- **Speakers.** The valid speakers are `FALK`, `LEGION`, `ADMIRAL` and the fighter ids (`krake`, `schwert`, `hammer`).
  - The HUD treats only `LEGION` and `ADMIRAL` as hostile (red).
  - Named villains such as Harms, Wessel and Rabe currently have to speak as `LEGION`. A new speaker needs a new `STR` key and a HUD change.
- **Phases.** A mission is a list of phases (`destroy`, `wave`, `hold`, `reach`, `boss`, and `horde` for horde mode). Each phase can name one dialogue group, and a phase's `onStart` can call `say()` directly.
- **Display time.** Each line shows for 3.2 s plus 0.035 s per character. Lines queue one after another.
- **Mission-complete screen.** It shows only the first `end` line, always labelled "Dr. Falk". There is no between-mission scene system; the flow is mission-complete screen, then briefing.
- **Fighter lines are fixed.** They play whichever fighter the player chose. No line varies by fighter.
- **Localization.** Every new line costs 8 languages. DE and EN are the references; the rest need native review. A line missing its `en` text crashes the game, while other missing languages fall back to EN.

---

## 9. Continuity issues in the current text

1. **Reef end line.** It names "the wreck field" as the next stop, but Mission 2 is the Fog Bank Listening Post. The listening post's own end line then correctly sets up the wreck field.
2. **Docks end line.** It says the bulkhead leads to the cooling shaft, but Mission 5 is the Torpedo Magazine. The magazine's end line then correctly says "On to the cooling shaft".
3. **Shaft end line.** It says von Stahlgrund is barricaded in the core and "this is the end", but Mission 7 is the Command Center. There is also a spatial wrinkle: the shaft ends at the "reactor airlock", yet the Command Center lies "above the reactor" and a lift then leads down to the core.
4. **Command Center revelation.** "A reactor that was never built for power. It is a weapon" is framed as a reveal, but Falk already said in the Docks that she "saw what the reactor was built for". Reframing it as proof, or as a detail of the weapon, would fix this.
5. **Command Center timing.** Falk's `mid` line ("I need time. Hold the hall!") plays at the start of the guard wave, before the hold phase begins.
6. **Missing dialogue.** The Wreck Field's elite-diver phase has none. Its `mid` lines fire at the escape phase, which works but leaves the elite fight silent.
7. **Unlisted objectives.** The Docks and Core briefings don't list the "Repel the counterattack" phase.
8. **Rabe.** He is named in the briefing and an objective, but gets no boss intro, boss health bar or model. Players may not notice they fought him.
9. **Unresolved fates.** Harms, the courier crew and Wessel.
10. **Ambiguous "Captain".** Kapitän Wessel and Hauptmann Rabe are both "Captain" in EN.
11. **Hull number.** U-Fox carries the plate "U-7", shared with the other boats. That is fine, but a named boat could have its own plate.
12. **Typo.** The DE sonar end line doubles "dort": *"Dort treffen wir sie dort, wo es wehtut."*

---

## 10. Gaps and opportunities

These suggestions keep the existing tone: terse radio, deadpan humor, a Legion that is always undercut, and the ideology framed as the enemy, never as spectacle.

### 10.1 What's missing

- **Origin.** The uplift moment, how Falk found the animals, and why the team is called Krakenfaust.
- **People and places.** No home: no base, no reef community, no civilians, and no stakes beyond "the sea".
- **The Legion's purpose.** No defined goal for the weapon, and no inner life for the Legion (generations born underwater, doubters, defectors other than Falk).
- **Character depth.** No personal arcs for the fighters. They are well voiced but static.
- **Villains.** Mostly radio voices. Harms is wasted, Rabe is invisible, and the Admiral's identity is unexplained.
- **Structure.** No choices, one ending, no hub, and horde mode has no framing.

### 10.2 Between-mission scenes (low cost, high value)

- **Radio debriefs.** Replace the single line on the mission-complete screen with a short exchange of 3 to 6 lines in the existing `{s, de, en, …}` format: a Falk debrief, squad banter and one Legion intercept. This also fixes the bridging errors in section 9. Example: after the Reef, Falk explains that the fortress has more ears, pointing to the "HORCHPOSTEN 4" sign.
- **Intercepted Legion traffic.** Optional, skippable intercepts that show the Legion's absurd bureaucracy, so it is mocked rather than mythologized. Examples:
  - a quartermaster still logging "uniform replacement denied";
  - a watch officer reporting "fish activity" in full ceremonial phrasing;
  - Wessel being reprimanded for losing U-Fox.
- **Fighter-specific variants.** Swap the `start` reply to match the chosen fighter, so solo players hear their own fighter more often. Alternatively, frame the other two as present: "Säbel, take point; Hammer and I cover the flank."

### 10.3 A hub: the Krakenfaust base

- **Concept.** A repurposed hull in the reef, mirroring how the Legion repurposed the 1944 wrecks. Krakenfaust makes something living out of the rust the Legion calls "legacy".
- **Working names.** *"Die Grotte"* (The Grotto), or a sunken ship renamed by the animals.
- **Contents.**
  - Falk's workbench: a narrative frame for upgrades built from captured tech.
  - A map table for mission select, showing the fortress body diagram as it is dismantled.
  - Reef civilians as a background chorus, such as a school of fish, an old turtle, or crabs bedding down in captured Legion banners. Trophies are mockery, never displayed with reverence.
  - The reef visibly healing (less poison haze) as missions are cleared.

### 10.4 Character arcs

- **Falk: from guilt to atonement.** Seed a shared past with Harms: former colleague, mentor or rival. Harms built the Steel Kraken by copying Oktavian, and Falk knows how. A late confrontation (a lab mission, or Harms on the radio) gives Falk her own boss fight, fought in words.
- **Oktavian: patience and restraint.** Turn Hammer's "They copied Oktavian" into backstory: Oktavian was once a specimen in the Legion's labs, and Falk's escape freed him. His arc runs from wanting revenge to choosing to end the threat, which ties into an ending choice.
- **Säbel: speed and hubris.** "I was never quiet anyway." Give Säbel one reckless mistake (a sprint into a trap that costs something) and a later moment of discipline. Keep the swagger.
- **Hammer: nets and fishermen.** "Nets tear. Ask the fishermen" implies that Hammer once survived a net. A net-barrier mission (10.6) can pay this off quietly, in Hammer's style, in one or two lines.
- **Wessel: a recurring nemesis.** He survives U-Fox's sinking and returns in an overly proud replacement boat (*"U-Fuchs II"*) with a grudge about nets. A comic-relief rival suits the tone.
- **Rabe: give him a real fight.** Add a boss card ("Hauptmann Rabe · Jagdstaffel Drei"), a raven-motif jetpack, and a duel with Säbel ("the shaft is our ground" against "a course that suits me").
- **Von Stahlgrund.** Decide, and reveal lightly, whether he is the 1945 founder kept alive (a creepy option) or a successor raised inside the ritual. The successor option suits the "uniforms never changed" satire: he inherited a costume and a cause he never questioned.

### 10.5 Choices with light consequences

These fit the content-notice framing: people can walk away from the ideology, as Falk did.

1. **The defector.** In the Docks or the Command Center, a Legion technician on the radio wants out. Help them escape (costs time or a bonus) or ignore them. If helped, they return later with intel, such as the location of the reef poison outflow.
2. **The maps.** After the listening post, use the stolen patrol schedules to hit the Wreck Field (the current path), or first warn or evacuate a threatened reef settlement. Each option changes a later mission's difficulty and dialogue.
3. **Harms.** At the end of a lab mission, capture her (Falk wants answers) or leave her to the flooding.
4. **The Admiral's last wish.** He wants to "die with the fortress" for the sake of "honor". The squad can deny him that martyrdom by hauling him out during the escape, so that a surface court tries him and he gets no heroic death. This is the strongest optional beat thematically, and it fits the epilogue's tone exactly.

### 10.6 New missions that fit the body metaphor

| Working title (DE / EN) | Placement | Hook |
|---|---|---|
| *Das Leck* / The Leak | Prologue or tutorial | The first uplift and the first contact with Falk |
| *Netzsperre* / The Net Barrier | Early | Anti-submarine nets; Hammer's backstory |
| *Giftleitung* / The Poison Pipeline | Mid | Makes "poisoning the sea" concrete; seal the outflows |
| *Das Labor* / The Specimen Labs | Before or after the Docks | Harms's lab, captive reef life, the Steel Kraken prototypes; Oktavian's origin |
| *Horchposten 2* / Listening Post 2 | Side mission | The "4" on the sign implies a network |
| *Rabenhorst* / Raven's Roost | Before the Shaft | Rabe's jet-diver hangar and a proper duel |
| *Das Archiv* / The Archive | Optional | The Legion's century of records, played as bureaucratic farce, never as a shrine |
| *Nachbeben* / Aftershock | Post-game | Remnant cells; pays off "Krakenfaust keeps watch" |

### 10.7 Multiple endings

Keep the current epilogue as the baseline. Branch its last line, or add a fourth line, based on the choices above:

- **Clean Sea.** Defectors saved and pipelines sealed: "The reef breathes again" becomes literal, and the hub visibly heals.
- **Pyrrhic.** A settlement was lost: the same victory, told in a quieter voice.
- **Tribunal.** The Admiral is taken alive and denied martyrdom: "The Legion that refused to change its uniforms will now hear a verdict while wearing them." The wording needs a pass.
- **Engineer's Debt.** Harms was captured: Falk's coda closes her arc.
- **Sequel hook.** Unchanged: "Krakenfaust keeps watch."

### 10.8 Horde-mode framing

Frame horde mode as **"Riffverteidigung / Reef Defense"**: the Legion's counterattack on Krakenfaust's home reef, set either between campaign chapters or after the fall of the fortress (remnant cells).
- Falk gives a radio bark every five waves.
- A Legion commander's taunts change with the wave tier.
- Use the unused `objHoldPos` ("Hold the position").
- Name the wave tiers after Legion units: *Sprengkommando*, *Jagdstaffel*, *Leibgarde*.

### 10.9 Guardrails for any expansion

- Keep the fictional gear-anchor emblem and the current symbol set: the fictional emblem plus the Balkenkreuz, per the code comments. Add no swastikas, SS runes, real people, slogans, songs or salutes.
- Keep the content notice, and update it if the scope changes.
- Never give the Legion a persuasive speech or the last word. Villain lines stay short and are undercut. Mock the Legion's ideas; never stage them as spectacle.
- Defection and humanity (Falk, the technician) are the counterweight. Sympathy for the cause is not.
- Keep the radio-length rhythm: one or two sentences per line, deadpan delivery, and Falk's precise "this, not that" instructions.
- Budget for 8-language localization from day one.

---

# Appendices

## Appendix A: Full mission script

Every mission text and dialogue line as shipped, in play order. EN comes first and DE follows in italics. "Trigger" names the phase that plays the block.

### A.1 Outer Reef (`reef`)

- **Name / subtitle.** Outer Reef: Approach to Fortress Abyss. *Außenriff: Anmarsch zur Festung Abgrund.*
- **Briefing.** The Legion has sealed the reef with sonar buoys. While they transmit, the fortress sees every fin. Destroy the three buoys, then clear the approach. Expect patrols and U-Fox, Captain Wessel's guard boat.
  *Die Legion hat das Riff mit Sonarbojen abgeriegelt. Solange sie senden, sieht die Festung jede Flosse. Zerstöre die drei Bojen, dann räume den Anmarschweg frei. Rechne mit Patrouillen und mit U-Fuchs, dem Wachboot von Kapitän Wessel.*
- **Objectives.** 1. Destroy the three sonar buoys. 2. Repel the patrol. 3. Sink U-Fox.

| Trigger | Speaker | EN | DE |
|---|---|---|---|
| start (phase 1) | Dr. Falk | Krakenfaust, Falk here. The buoys hang on anchor chains above the reef. Shoot the transmitters, not the chains. | *Krakenfaust, hier Falk. Die Bojen hängen an Ankerketten über dem Riff. Schießt die Sender ab, nicht die Ketten.* |
| start | Oktavian | Copy. Eight arms, three buoys. The math works. | *Verstanden. Acht Arme, drei Bojen. Das geht sich aus.* |
| mid (phase 2) | Legion radio | All posts: contact at the outer reef. Seal Sector Four. No prisoners. | *An alle Posten: Kontakt am Außenriff. Sektor Vier abriegeln. Keine Gefangenen.* |
| boss (phase 3) | Legion radio (Wessel) | Captain Wessel, U-Fox. You are fish. Fish end up in the net. | *Hier Kapitän Wessel, U-Fuchs. Ihr seid Fische. Fische enden im Netz.* |
| boss | Hammer | Nets tear. Ask the fishermen. | *Netze reißen. Frag die Fischer.* |
| end (mission-complete screen) | Dr. Falk | U-Fox is going down. The reef is blind to them now. Next stop: the wreck field. That is where they keep their supplies. | *U-Fuchs sinkt. Das Riff ist blind für sie. Nächster Halt: das Wrackfeld. Dort lagern sie ihren Nachschub.* |

### A.2 Fog Bank Listening Post (`sonar`)

- **Name / subtitle.** Fog Bank Listening Post: The ears of the fortress. *Horchposten Nebelbank: Die Ohren der Festung.*
- **Briefing.** On a seamount inside the fog bank the Legion runs a listening post. Three antenna masts report every movement to the fortress. Destroy the masts, hold the station until Falk has downloaded the Legion's tactical maps, and sink the courier submarine before it delivers the warning.
  *Auf einem Seeberg in der Nebelbank betreibt die Legion einen Horchposten. Drei Antennenmasten melden jede Bewegung an die Festung. Zerstöre die Masten, halte die Station, bis Falk die Lagekarten der Legion heruntergeladen hat, und versenke das Kurier-U-Boot, bevor es die Warnung überbringt.*
- **Objectives.** 1. Destroy the three antenna masts. 2. Hold the station until the download completes. 3. Sink courier submarine K-3.

| Trigger | Speaker | EN | DE |
|---|---|---|---|
| start (phase 1) | Dr. Falk | The listening post hears every fin stroke all the way to the fortress. The masts are on the roof. Without them the Legion is deaf. | *Der Horchposten hört jeden Flossenschlag bis zur Festung. Die Masten stehen auf dem Dach. Ohne sie ist die Legion taub.* |
| start | Säbel | Then let's make them deaf. I was never quiet anyway. | *Dann machen wir sie taub. Leise war ich noch nie.* |
| mid (phase 2, hold) | Legion radio | Listening post to fortress: masts lost, database being read. Courier K-3 is leaving. Stop them! | *Horchposten an Festung: Masten verloren, Datenbank wird ausgelesen. Kurier K-3 läuft aus. Haltet sie auf!* |
| boss (phase 3) | Hammer | A courier. That message is not getting delivered. | *Ein Kurier. Die Nachricht kommt nicht an.* |
| end | Dr. Falk | I have their patrol schedules and the location of the supply depots. The wreck field. That is where we hit them where it hurts. | *Ich habe ihre Patrouillenpläne und die Lage der Nachschubdepots. Das Wrackfeld. Dort treffen wir sie dort, wo es wehtut.* |

### A.3 Wreck Field (`wrecks`)

- **Name / subtitle.** Wreck Field: The Legion's supply line. *Wrackfeld: Die Nachschublinie der Legion.*
- **Briefing.** Between the wrecks of the old war the Legion stacks ammunition and fuel. Destroy the four depots. Then it gets loud: the Legion will blow the field. Find the exit before the mines detonate.
  *Zwischen den Wracks des alten Krieges stapelt die Legion Munition und Treibstoff. Zerstöre die vier Depots. Danach wird es laut: Die Legion sprengt das Feld. Finde den Ausgang, bevor die Minen zünden.*
- **Objectives.** 1. Destroy the four supply depots. 2. Eliminate the elite armored divers. 3. Reach the exit before the mines detonate.

| Trigger | Speaker | EN | DE |
|---|---|---|---|
| start (phase 1) | Dr. Falk | These ships sank in 1944. The Legion turned the hulls into storage. The depots glow blue; you can't miss them. | *Diese Schiffe sanken 1944. Die Legion hat die Rümpfe zu Lagern umgebaut. Die Depots glühen blau, ihr könnt sie nicht verfehlen.* |
| start | Säbel | A hundred years of rust and they call it legacy. | *Hundert Jahre Rost und sie nennen es Vermächtnis.* |
| mid (phase 3, escape) | Legion radio | Depots lost. Demolition squad: arm the minefield. The field is cleared in ninety seconds. | *Depots verloren. Sprengkommando: Minenfeld scharf schalten. Das Feld wird in neunzig Sekunden geräumt.* |
| mid | Dr. Falk | They are blowing everything. The exit is at the northern trench edge; follow the marker. Swim! | *Sie sprengen alles. Der Ausgang liegt am nördlichen Grabenrand, folgt dem Marker. Schwimmt!* |
| end | Dr. Falk | Without supplies the fortress won't last two weeks. Now we go through the front door: the docks. | *Ohne Nachschub hält die Festung keine zwei Wochen. Jetzt gehen wir durch die Vordertür: die Docks.* |

### A.4 Fortress Docks (`docks`)

- **Name / subtitle.** Fortress Docks: Behind the gates of Fortress Abyss. *Docks der Festung: Hinter den Toren von Festung Abgrund.*
- **Briefing.** The docks are the Legion's heart: shipyard, armory, barracks. Four generators power the inner bulkhead. Knock them out and the way inside opens. Chief Engineer Harms will not give up her favorite project without a fight.
  *Die Docks sind das Herz der Legion: Werft, Waffenkammer, Kaserne. Vier Generatoren speisen das innere Schott. Schalte sie aus, dann öffnet sich der Weg nach innen. Oberingenieurin Harms wird ihr Lieblingsprojekt nicht kampflos aufgeben.*
- **Objectives.** 1. Destroy the four generators. 2. Hold the docks until the bulkhead opens. 3. Destroy Project Steel Kraken. In play, an unlisted "Repel the counterattack" phase comes between 1 and 2.

| Trigger | Speaker | EN | DE |
|---|---|---|---|
| start (phase 1) | Dr. Falk | I worked here for twelve years. The generators sit at the pillars. Stay away from the ceiling turrets. | *Ich habe hier zwölf Jahre gearbeitet. Die Generatoren stehen an den Pfeilern. Haltet euch von den Geschütztürmen an der Decke fern.* |
| start | Oktavian | Twelve years. And you still left. | *Zwölf Jahre. Und du bist trotzdem gegangen.* |
| start | Dr. Falk | I saw what the reactor was built for. After that I could not stay. | *Ich habe gesehen, wofür der Reaktor gebaut wurde. Danach konnte ich nicht bleiben.* |
| mid (phase 3, hold) | Legion radio (Harms) | Chief Engineer Harms to Dock Two: release Project Steel Kraken. Let us show the animals what steel can do. | *Oberingenieurin Harms an Dock Zwei: Projekt Stahlkrake freigeben. Zeigen wir den Tieren, was Stahl kann.* |
| boss (phase 4) | Hammer | A tin kraken. They copied Oktavian and did it badly. | *Eine Blechkrake. Sie haben Oktavian kopiert und es schlecht gemacht.* |
| end | Dr. Falk | The bulkhead is open. Beyond it is the cooling shaft. It leads straight to the reactor. Von Stahlgrund knows we are coming now. | *Das Schott ist offen. Dahinter liegt der Kühlschacht. Er führt direkt zum Reaktor. Von Stahlgrund weiß jetzt, dass wir kommen.* |

### A.5 Torpedo Magazine (`magazine`)

- **Name / subtitle.** Torpedo Magazine: The powder keg of the fortress. *Torpedomagazin: Das Pulverfass der Festung.*
- **Briefing.** Behind the docks the Legion stores its torpedoes in long rows of racks. Destroy six storage racks; the chain reactions will do the rest. Then the alarm sounds: hold out until the lock opens and leave the magazine before it blows.
  *Hinter den Docks lagert die Legion ihre Torpedos in langen Regalreihen. Zerstöre sechs Lagergestelle; die Kettenreaktionen erledigen den Rest. Danach wird Alarm ausgelöst: Halte durch, bis sich die Schleuse öffnet, und verlasse das Magazin, bevor es hochgeht.*
- **Objectives.** 1. Destroy six torpedo racks. 2. Hold out until the lock opens. 3. Leave the magazine before it explodes.

| Trigger | Speaker | EN | DE |
|---|---|---|---|
| start (phase 1) | Dr. Falk | Careful with the racks. Every hit can take the neighbors with it. Keep your distance when it goes off. | *Vorsicht mit den Gestellen. Jeder Treffer kann die Nachbarn mitreißen. Haltet Abstand, wenn es kracht.* |
| start | Oktavian | Eight arms, and I am not supposed to touch anything. Hard. | *Acht Arme, und ich soll nichts anfassen. Schwer.* |
| mid (phase 2, hold) | Legion radio | Magazine alarm! All bulkheads sealed. Nobody leaves the magazine until the animals are dealt with. | *Magazin-Alarm! Alle Schotten dicht. Niemand verlässt das Magazin, bis die Tiere erledigt sind.* |
| mid | Dr. Falk | The lock is on a time delay. I am bypassing it. Hold on! | *Die Schleuse hängt an einem Zeitschloss. Ich überbrücke es. Haltet durch!* |
| end | Dr. Falk | The magazine is history. Without torpedoes their boats are just tin cans. On to the cooling shaft. | *Das Magazin ist Geschichte. Ohne Torpedos sind ihre Boote nur noch Blechdosen. Weiter zum Kühlschacht.* |

### A.6 Cooling Shaft (`shaft`)

- **Name / subtitle.** Cooling Shaft: Descent into the fortress. *Kühlschacht: Abstieg ins Innere der Festung.*
- **Briefing.** A two-hundred-metre shaft that draws the fortress's cooling water. Three valves regulate the reactor's pressure. Sabotage them on the way down. Mind the turbines: they crush anything caught in their blades. Captain Rabe and his jet divers guard the shaft.
  *Ein zweihundert Meter tiefer Schacht, durch den die Festung ihr Kühlwasser zieht. Drei Ventile regeln den Druck des Reaktors. Sabotiere sie beim Abstieg. Achte auf die Turbinen: Sie zermalmen alles, was in ihre Blätter gerät. Hauptmann Rabe und seine Jet-Taucher bewachen den Schacht.*
- **Objectives.** 1. Sabotage the three pressure valves. 2. Defeat Captain Rabe and his squadron. 3. Reach the reactor airlock at the bottom of the shaft.

| Trigger | Speaker | EN | DE |
|---|---|---|---|
| start (phase 1) | Dr. Falk | The valves sit in the alcoves, always next to a red lamp. Hit the valve wheel, not the pipe. And stay clear of the turbines. | *Die Ventile sitzen in den Nischen, immer neben einer roten Lampe. Trefft das Ventilrad, nicht das Rohr. Und bleibt weg von den Turbinen.* |
| start | Säbel | Two hundred metres straight down. Finally a course that suits me. | *Zweihundert Meter senkrecht. Endlich eine Strecke, die zu mir passt.* |
| mid (phase 2) | Legion radio (Rabe) | Captain Rabe, Hunting Squadron Three. The shaft is our ground. You will not reach the bottom alive. | *Hauptmann Rabe, Jagdstaffel Drei. Der Schacht ist unser Revier. Ihr kommt hier nicht lebend unten an.* |
| end | Dr. Falk | The reactor is running hot. Von Stahlgrund has barricaded himself in the core with everything he has left. This is the end, one way or another. | *Der Reaktor läuft heiß. Von Stahlgrund hat sich im Kern verschanzt, mit allem, was er noch hat. Das ist das Ende, so oder so.* |

### A.7 Command Center (`command`)

- **Name / subtitle.** Command Center: The brain of the Legion. *Kommandozentrale: Das Gehirn der Legion.*
- **Briefing.** Above the reactor lies the command center: map tables, video walls, relay servers. Destroy the four relays, repel the Grand Admiral's guard and hold the hall until Falk has extracted the reactor plans. Then the lift leads down into the core.
  *Über dem Reaktor liegt die Kommandozentrale: Kartentische, Bildschirmwände, Relaisserver. Zerstöre die vier Relais, schlage die Leibgarde des Großadmirals zurück und halte den Saal, bis Falk die Reaktorpläne ausgelesen hat. Dann führt der Aufzug nach unten in den Kern.*
- **Objectives.** 1. Destroy the four relay servers. 2. Repel the Grand Admiral's guard. 3. Hold the hall until the reactor plans are extracted. 4. Reach the lift to the reactor core.

| Trigger | Speaker | EN | DE |
|---|---|---|---|
| start (phase 1) | Grand Admiral | You are in my command center. A hundred years of discipline, and in the end I face fish. | *Sie sind in meiner Zentrale. Hundert Jahre Disziplin, und am Ende stehen mir Fische gegenüber.* |
| start | Oktavian | Fish that can read your maps. Falk, start the download. | *Fische, die deine Karten lesen können. Falk, fang an.* |
| mid (phase 2, guard wave) | Legion radio | Guard to the Grand Admiral: we are clearing the center. No mercy. | *Leibgarde an den Großadmiral: Wir räumen die Zentrale. Keine Gnade.* |
| mid | Dr. Falk | The plans are huge. I need time. Hold the hall! | *Die Pläne sind riesig. Ich brauche Zeit. Haltet den Saal!* |
| end | Dr. Falk | I have everything: four containment clamps, an evacuation tunnel, a reactor that was never built for power. It is a weapon. Let's end this. | *Ich habe alles: vier Halteklammern, ein Fluchttunnel, ein Reaktor, der nie für Energie gebaut wurde. Es ist eine Waffe. Beenden wir das.* |

### A.8 Reactor Core (`core`)

- **Name / subtitle.** Reactor Core: The end of the Legion. *Reaktorkern: Das Ende der Legion.*
- **Briefing.** Four containment clamps secure the reactor core. Release them and the core goes unstable. Grand Admiral von Stahlgrund will face you in his armored dive suit. Defeat him. Then you have ninety seconds to escape through the evacuation tunnel before the fortress implodes.
  *Vier Halteklammern sichern den Reaktorkern. Löse sie, und der Kern wird instabil. Großadmiral von Stahlgrund wird dich im Panzer-Taucheranzug stellen. Besiege ihn. Dann hast du neunzig Sekunden, um durch den Fluchttunnel zu entkommen, bevor die Festung implodiert.*
- **Objectives.** 1. Release the four reactor clamps. 2. Defeat Grand Admiral von Stahlgrund. 3. Escape through the evacuation tunnel. In play, an unlisted "Repel the counterattack" phase comes between 1 and 2.

| Trigger | Speaker | EN | DE |
|---|---|---|---|
| start (phase 1) | Grand Admiral | This is Grand Admiral von Stahlgrund. For a hundred years we waited for this day. That our enemy has fins changes nothing about our duty. | *Hier spricht Großadmiral von Stahlgrund. Hundert Jahre haben wir auf diesen Tag gewartet. Dass unser Feind Flossen hat, ändert nichts an unserer Pflicht.* |
| start | Oktavian | Your duty poisoned the sea. Ours is to end it. | *Eure Pflicht hat das Meer vergiftet. Unsere ist es, das zu beenden.* |
| mid (boss phase start, immediately) | Dr. Falk | The clamps are off. The core is going unstable. You won't have much time once he falls. | *Die Klammern sind gelöst. Der Kern wird instabil. Ihr habt nicht viel Zeit, wenn er fällt.* |
| boss (boss phase, +2.5 s) | Grand Admiral | Then we die with the fortress. That is more honor than you will ever understand. | *Dann sterben wir mit der Festung. Das ist mehr Ehre, als ihr je verstehen werdet.* |
| boss | Hammer | Honor. That word ran out of oxygen down here a long time ago. | *Ehre. Das Wort hat hier unten keinen Sauerstoff mehr.* |
| end (escape phase, in-game) | Dr. Falk | He is down. The core is going critical. The tunnel is behind the reactor; swim for your lives! | *Er ist gefallen. Der Kern geht hoch. Der Tunnel liegt hinter dem Reaktor, schwimmt um euer Leben!* |

The Admiral's phase toasts are "THRUSTERS ONLINE" (*"SCHUBDÜSEN AKTIV"*) and "NO RETREAT" (*"KEIN RÜCKZUG"*). They are currently hard-coded in DE and EN only.

### A.9 Other narrative strings

| Key | EN | DE |
|---|---|---|
| `victory` | The fortress has fallen | *Die Festung ist gefallen* |
| `endText1` | The reactor of Fortress Abyss goes dark. The pressure of the deep does the rest. | *Der Reaktor von Festung Abgrund erlischt. Der Druck der Tiefe erledigt den Rest.* |
| `endText2` | The Legion that refused to change its uniforms for a hundred years goes down wearing them. | *Die Legion, die ihre Uniformen hundert Jahre lang nicht wechseln wollte, geht mit ihnen unter.* |
| `endText3` | The reef breathes again. But the sea does not forget, and Krakenfaust keeps watch. | *Das Riff atmet auf. Doch das Meer vergisst nicht, und Krakenfaust bleibt wachsam.* |
| `thanks` | Thanks for playing. | *Danke fürs Spielen.* |
| `hordeDesc` | Endless waves, no respawns. How long can you last? | *Endlose Wellen, keine Wiederbelebung. Wie lange hältst du durch?* |
| `hordeOver` | The horde prevailed | *Die Horde hat gesiegt* |
| `objRepel` | Repel the counterattack | *Schlage den Gegenangriff zurück* |
| `objHoldPos` (unused) | Hold the position | *Halte die Stellung* |
| `objSurviveWaves` | Survive the waves | *Überlebe die Wellen* |
| `speakerFalk` / `speakerLegion` / `speakerAdmiral` | Dr. Falk / Legion radio / Grand Admiral | *Dr. Falk / Legion-Funk / Großadmiral* |
| `health` | Oxygen | *Sauerstoff* |
| `contactLost` | Returning to checkpoint… | *Verbindung zum Kontrollpunkt…* |
| `deathPenalty` | Loss: −500 | *Verlust: −500* |

---

## Appendix B: Glossary (DE / EN)

| DE | EN | What it is |
|---|---|---|
| Krakenfaust | Krakenfaust ("Kraken Fist") | The resistance |
| Legion vom Abgrund | Legion of the Abyss | The enemy faction |
| Festung Abgrund | Fortress Abyss | The Legion's base |
| Oktavian, Säbel, Hammer | Oktavian, Säbel, Hammer | The three fighters (ids `krake`, `schwert`, `hammer`) |
| Dr. Ines Falk | Dr. Ines Falk | The defector and handler |
| Großadmiral von Stahlgrund | Grand Admiral von Stahlgrund | The final boss |
| Kapitän Wessel / U-Fuchs | Captain Wessel / U-Fox | Mission 1 boss |
| Kurier K-3 | Courier K-3 | Mission 2 boss |
| Oberingenieurin Harms / Projekt Stahlkrake | Chief Engineer Harms / Project Steel Kraken | Mission 4 boss |
| Hauptmann Rabe / Jagdstaffel Drei | Captain Rabe / Hunting Squadron Three | Mission 6 jet leader and squadron |
| Zahnrad-Anker | Gear-anchor | The fictional Legion emblem |
| Balkenkreuz | Balkenkreuz (straight-armed cross) | The historic vehicle marking used on Legion hardware |
| Horchposten | Listening post | Mission 2 |
| Wrackfeld | Wreck Field | Mission 3 |
| Torpedomagazin | Torpedo Magazine | Mission 5 |
| Kühlschacht | Cooling Shaft | Mission 6 |
| Kommandozentrale | Command Center | Mission 7 |
| Reaktorkern / Fluchttunnel | Reactor Core / evacuation tunnel | Mission 8 |
| Tintenwolke / Sturmstoß / Torpedosalve | Ink cloud / Ram dash / Torpedo salvo | The fighters' specials |
| Sauerstoff | Oxygen | The HP bar |
