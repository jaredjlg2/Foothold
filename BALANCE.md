# Foothold 1.5 • Balance notes

## Victory points

Each side has 720 points. Controlling two uncontested major sectors wins in twelve minutes from full points. Controlling three takes four minutes. One side can interrupt the drain by contesting enough sectors to deny a majority. Resource sites contribute income only. Six Roads applies the drain to every opposing army independently.

## Infantry kits

Each unit may equip one kit. Prices are per soldier and the purchase applies only to eligible, unoccupied units without a kit. The match server checks eligibility, resources and troop ownership.

| Kit | Supplies | Fuel | Effect |
| --- | ---: | ---: | --- |
| Grenadier | 40 | 4 | 7.3 m blast radius, 182 base damage and an 8-second cooldown. Rifle and assault troops throw automatically at nearby infantry. |
| AT grenades | 55 | 9 | 20 m range, 16-second cooldown. Replaces standard grenades. Strong hits slow armor by 48% for four seconds. Limited infantry damage. |
| HEAT rockets | 52 | 12 | Bazooka teams deal 25% more damage against armor. |
| Field dressings | 32 | 0 | Infantry heal 8 HP/s after four seconds without damage. Veterans heal 10 HP/s. |

## Sniper and rifleman

Both can kill a full-health rifleman with one headshot up close. At 75 m the M43 takes one head hit or two torso hits. The M1 takes three head hits or eight torso hits. These numbers assume a player firing at ordinary, unassisted AI infantry with no healing between shots. The M1 can fire every 0.23 seconds. A missed M43 shot leaves a 1.58-second opening. Player-controlled targets have additional damage resistance.

One sniper replaces one rifleman on player teams. Snipers have 78 health and a five-round magazine. A team can field two, including the training queue. A sniper helps a push by marking positions, but nearby enemies who see the muzzle flash also get a brief location report. Smoke prevents spotting. Sniper rounds deal no damage to armor or buildings.

An AI sniper takes time to line up a shot and deals 57 base damage with a minimum of 2.05 seconds between shots. Movement, suppression and close assaults reduce its accuracy. Training, Easy and Recruit opponents do not buy snipers. Regular and Veteran AI can buy one after 85 seconds. Veteran starts with one.

The open-ground AI trials in `node test/matchups.mjs` use 120 seeded encounters per scenario. The sniper beat a rifleman 42 times at 18 m, 63 at 35 m, and 82 at 50 m. A stationary rifleman at 76 m was out of range and lost all 120 trials. Two advancing riflemen at that distance cut the sniper to 49 wins. An assault soldier at 12 m beat the sniper every time. These trials measure isolated matchups and do not predict whole-match win rates.

## Combined arms

A rifleman can keep an assault soldier at bay across a field. In a village alley the advantage shifts to the assault soldier. A bazooka is expensive and vulnerable to either, so the commander needs to send riflemen along with it. Smoke gives infantry a way across an MG nest's firing arc. The tank commander can reverse, keeping the thickest armor pointed at the threat.

## Online teams

Both teams in versus start with ten infantry, a tank, 290 supplies and 52 fuel. Additional players share the existing force. Training and Easy advantages apply only to a human team facing an AI-only opponent. A match with people on both sides uses Recruit, Regular or Veteran for any AI teammates. With no bots, both sides rely on players for all purchases and commands beyond local self-defense.

Each AI commands a share of its team's troops and uses the same production queue and resources as its teammates. Direct orders take priority. AI commanders on human teams leave a reserve of up to 65 supplies. Additional commanders split their purchase opportunities. They receive no free troops. Difficulty is shared across AI slots. On Training and Easy, friendly AI uses Recruit behavior while the opposing AI uses the selected assisted level.

Friendly leadership auras overlap without adding a second bonus. Leadership XP, Rally cooldown, capture statistics and the penalty for losing a controlled soldier are tracked separately for each team. Killing an opposing player earns XP and disrupts the other team's leadership. Planning always runs at full speed online. The following opening trials use the solo simulation.

## Difficulty and opening orders

Artillery, field radio research and the scripted bombardment at the freight yard are disabled. On Frontline, the first enemy rifleman starts 18.5 m away. The local patrol can fight immediately, even while the main force waits. The player starts with ten infantry and a tank at every difficulty.

| Setting | Supplies / fuel | Starting enemy force | Main advance | Damage taken | Solo Field Orders speed |
| --- | ---: | --- | ---: | ---: | ---: |
| Training | 510 / 100 | 6 infantry | 90 s | 45% | Paused |
| Easy | 390 / 75 | 7 infantry | 50 s | 60% | Paused |
| Recruit | 290 / 52 | 10 infantry and a tank | 24 s | 100% | 20% |
| Regular | 290 / 52 | 10 infantry and a tank | 10 s | 100% | 20% |
| Veteran | 290 / 52 | 10 infantry and a tank | 4 s | 100% | 20% |

In solo and co-op, the enemy Recruit tank waits at least 65 seconds before joining the advance. Recruit opponents aim more slowly and have a 14% relative accuracy reduction against units. Both sides in versus use the same aim rules and AI commanders give their first orders after four seconds.

Recruit, Regular and Veteran commanders count live troops and queued reinforcements against limits of 12, 14 and 16 units. Their tank limits are one, two and three respectively. New tank orders unlock after 130, 100 and 85 seconds. Veteran can order a third tank after 180 seconds. Human purchases still follow the ordinary resource and production rules.

Training caps the enemy force at eight infantry. Easy allows ten units and the AI can start training a single tank after 160 seconds. Neither assisted level lets the AI build machine gun nests.

Run `node test/easy.mjs` for five seeds on each of the two starts per difficulty. At 20 seconds, West goes to A, Center to B and East to C. There is no further player input, shooting or construction. Each match runs for up to twelve minutes.

| Setting | Wins | Losses | Still playing at twelve minutes |
| --- | ---: | ---: | ---: |
| Training | 10 | 0 | 0 |
| Easy | 7 | 0 | 3 |
| Recruit | 0 | 10 | 0 |

This tests whether a new commander can win with only three orders. The results apply to this opening and these seeds.

### Reinforced openings

Run `node test/campaign.mjs .. 4 0,1,2 resupply` for four seeds in each of the two starts. The script sends the wings at 12 seconds, builds a barracks, supply depot and motor pool, and sends fresh units toward weak sectors. The human leader never shoots. These counts compare five-minute simulations with the same orders. They do not predict human win rates.

| Difficulty | Version | Wins | Losses | Still playing |
| --- | --- | ---: | ---: | ---: |
| Recruit | 1.0 | 3 | 2 | 3 |
| Recruit | 1.0.1 | 8 | 0 | 0 |
| Regular | 1.0 | 1 | 3 | 4 |
| Regular | 1.0.1 | 4 | 0 | 4 |
| Veteran | 1.0 | 0 | 2 | 6 |
| Veteran | 1.0.1 | 1 | 1 | 6 |

## Direct control

When you take control, a rifle body hit inside 12 m deals 31% extra damage. A Thompson body hit in the same range gains 20%. The bonus does not stack with a headshot or apply against armor or buildings.

A knife thrust reaches 2.13 m standing or kneeling and 1.52 m prone. It lands after 0.156 seconds for 145 damage. An automatic infantry strike reaches 1.44 m and lands after 0.345 seconds for 44 damage. The game checks distance, direction and obstacles when the blow lands, so an opponent can still dodge behind cover. A knife attack pauses a reload.

A grenade has a 1.48-second fuse after release, a 6 m blast radius and a 12-second cooldown per soldier. Damage peaks at 165 and falls with distance. Holding G previews the same path used in flight. Obstacles shorten a throw and solid walls shield troops from fragments.

AI infantry take time to acquire a new target. Training adds the longest delay, with a shorter response on higher settings. Soldiers recheck the line of sight at firing time. Thompson users alternate three, four or six rounds with a pause depending on distance. Infantry can run to cover, duck to reload or dodge a visible grenade unless a direct order takes priority. Regular commanders can throw at an exposed group or a stationary soldier in cover after 50 seconds, with a 44-second team cooldown. Veteran unlocks throws at 25 seconds and uses a 30-second cooldown.

## Squad leadership

Each level of morale adds 9 percentage points to automatic hit chance, shortens standard automatic firing intervals by 15% of the base interval (12% for Thompson burst pauses) and removes an extra 0.45 seconds of suppression per second. Leadership supplies one level to nearby friendly infantry while you control a unit. Inspiration adds a temporary level. Destroying a tank personally inspires nearby infantry for 12 seconds. Losing the controlled unit removes inspiration and disables both leadership and Rally for 12 seconds.

Leadership XP belongs to the player for the match. Personal kills earn 1 XP per infantryman, 2 for a building or 3 for a tank. Kills by soldiers under your orders and inside your leadership radius earn 1 XP. Be inside a sector when it falls to earn 2 XP for a major sector or 1 for a cache. The leadership radius increases from 24 to 34 m at 3 XP. Rally unlocks at 6 XP, clears suppression and inspires nearby infantry for 10 seconds with a 40-second cooldown. Squad movement gains 20% at 10 XP.

## Freight-yard openings in the earlier build

Run `node test/openings.mjs`. For each order, ten Regular-difficulty openings use seeds 1 through 10. The leader stands still, never fires, and issues the initial order at the same enemy rifleman. Each run lasts 12 seconds. The table totals casualties and kills for the whole side. The last column counts how often the original leader survived.

| First order | Friendly losses | Enemy losses | Leader survived |
| --- | ---: | ---: | ---: |
| No new order | 24 | 33 | 9 / 10 |
| Hold here | 11 | 40 | 10 / 10 |
| Flank left | 24 | 21 | 8 / 10 |
| Flank right | 20 | 27 | 10 / 10 |
| Suppress | 22 | 26 | 10 / 10 |
| Take cover | 10 | 39 | 8 / 10 |
| Focus fire | 12 | 40 | 10 / 10 |
| Follow me | 9 | 38 | 2 / 10 |
| Move up | 25 | 33 | 10 / 10 |

Hold Here kept all ten leaders alive. Take Cover cost ten friendly soldiers across ten openings. Follow Me left the stationary leader exposed as troops formed up behind him. These short tests do not predict full-match win rates or measure player shooting skill.

## Open-ground combat trials in the earlier build

These results come from `node test/matchups.mjs`. The game runs normal automatic targeting for up to 22.5 seconds per trial with 120 fixed seeds per row. Each unit starts at full health. Both groups start in the open with no movement orders. The AI may maneuver on contact. No research or direct control applies except where indicated. A draw means both sides still have at least one survivor. The two bazooka soldiers stand 9 m apart.

| Attacker | Defender | Range | Wins | Losses | Draws |
| --- | --- | ---: | ---: | ---: | ---: |
| Rifleman | Assault | 13 m | 4 | 116 | 0 |
| Rifleman | Assault | 38 m | 119 | 0 | 1 |
| Rifleman | Bazooka | 26 m | 114 | 6 | 0 |
| Bazooka | Tank front | 34 m | 23 | 97 | 0 |
| Bazooka | Tank rear | 34 m | 71 | 49 | 0 |
| Two bazookas | Tank front | 34 m | 92 | 28 | 0 |
| Tank | Tank front | 47 m | 62 | 55 | 3 |
| Tank with AP | Tank front | 47 m | 93 | 26 | 1 |
| Assault | Tank front | 15 m | 0 | 118 | 2 |

The 38 m result reflects the assault unit's shorter engagement range. In a match a moving assault unit can close the gap. The AP upgrade gains an advantage in a tank duel and gives up some effectiveness against dispersed infantry. A focused test like this does not measure how easily a player can reach a flank, keep a veteran alive, or win a whole skirmish.

## Design references

The three contested sectors and separate income points take inspiration from [Rails and Metal](https://vestigo.gg/en/coh2/maps/4p_rails_and_metal). [The Company of Heroes 2 manual](https://www.feralinteractive.com/en/manuals/companyofheroes2/latest/steam/) informed the use of suppression, cover, smoke, retreat and armor facing. The battlefield, rules, costs, trial design and numerical values here are specific to Foothold.
