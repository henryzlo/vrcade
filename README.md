# Vrcade

[Open the arcade](https://henryzlo.github.io/vrcade/) in Quest Browser, choose a game, then select **Enter VR**. Riftbound starts on the street. In Manhattan and Deep Space, press a trigger to dismiss the control card. On desktop, click **Controls** or press **H**.

| Quest control | Manhattan and Deep Space | Riftbound |
| --- | --- | --- |
| Show or hide help | Tap B | Click the right thumbstick |
| Exit VR to switch games | Hold B for 1.25 seconds | Hold the right thumbstick down for 1.25 seconds |

## [Manhattan](https://henryzlo.github.io/vrcade/?city)

Aim each hand and hold its trigger to lift a building. Swing two together to smash them, release to throw, or squeeze the grip to crush. The stick rotates and stretches a held tower. A or X flips it. An empty hand's stick flies and turns. Tap Y to switch between street and rooftop views. Hold Y for one second to reset.

Building outlines and roof heights come from [NYC Open Data](https://data.cityofnewyork.us/d/5zhs-2jue), clipped to a 300 m radius around the approximate midpoint of PS 267 and St. Catherine’s Park using the mean of each footprint’s vertices. Missing or zero heights default to 14 m. Streets and façades are illustrative. Impacts use oriented boxes around the footprints.

## [Deep Space](https://henryzlo.github.io/vrcade/)

Look to steer, trigger to fly, grip to reverse, A or X to boost and stick sideways to turn. Tap Y (desktop T) to tour the rocky planet, its low pass, the ringed gas giant and its cloud deck, a blue star, a quasar, a second gas giant, an ocean world and the black hole. Approach any three distinct scan targets, then enter the black hole to jump to a rearranged system. An early dive brings you home with scans intact. Lensing approximates Schwarzschild light paths. Scales and flight are fictional.

## [Riftbound](https://henryzlo.github.io/vrcade/?magic)

Defend five stops along a fictional NYC avenue. Aim at a creature and tap a trigger to fire. Hold for 1.4 seconds and release for a bigger blast. Each hand can charge independently. The first wave waits for a hit, so you can practice aiming without taking damage. Shoot down orange attacks to protect the deli and dodge red shots aimed at you.

| Level | Tier | New abilities | Waves | Enemies | Final wave |
| --- | --- | --- | --- | --- | --- |
| 1 | Common | Fire | 2 | 4 | Tempest · 100 HP |
| 2 | Uncommon | Gravity Well, Grab, Blink | 3 | 8 | Ironclaw · 200 HP |
| 3 | Rare | Ward, Time Freeze | 4 | 13 | Bellkeeper · 300 HP |
| 4 | Epic | Slice, Warp | 5 | 19 | Silk Queen · 400 HP |
| 5 | Legendary | Starfall | 6 | 26 | Ashwing · 500 HP |

Counts include the boss. Rooks and Huntsmen can summon extra ravens and wolves. Waves start automatically after a short rest. After each boss and its allies fall, your new abilities unlock and you can walk or blink to the next ring. On Quest, level 2 equips Gravity Well on the left and keeps Fire on the right. Open Controls to see the actions available now.

Feed a well three Fire shots or a single full charge to overload it. Slice can detonate a well early. Time Freeze gives you four seconds to dodge, charge Fire or shoot suspended projectiles. It recharges in 12 seconds. Starfall drops five meteors where you aim and recharges in nine seconds.

[Practice against Ashwing](https://henryzlo.github.io/vrcade/?magic#dragon) with every ability. Practice ends after one encounter and leaves your records unchanged.

Hold a grip over a car, wreck or smaller enemy and move that hand to lift it. Keep holding and pull the trigger to crush it. Swing two held targets together, slam one into the asphalt or let go to throw it at a monster. Bosses stay anchored. On desktop, hold G to lift one target and move the mouse to aim.

Cars explode and hurt nearby enemies. Fire and Slice can break glass, tear down fire escapes and open hydrants. A well overloaded near a window blows open the façade. Dodged enemy shots can hit the street too. Damage lasts until the next lap or restart. Only enemy hits on the marked shop cost you its rescue bonus.

| Action | Quest controllers | Desktop |
| --- | --- | --- |
| Walk and turn | Left stick, right stick to snap turn | WASD, right drag to look |
| Blink in the direction of travel | Y | Shift |
| Cast or charge Fire | Tap or hold a trigger, then release | Tap or hold left click, then release |
| Select well, fire or slice | Tap X for left, A for right | 1, 2, 3 |
| Grab a car, foe, well or loose armor | Hold either grip | Hold G |
| Throw or crush a car or foe | Release grip or pull trigger while holding | Release G or click while holding G |
| Freeze time | Hold X | Q |
| Warp a small enemy into another | Tap right grip | E |
| Shield and parry | B | Space |
| Call down Starfall | Hold A | R |
| Continue in Endless after victory | Trigger | Click or Enter |
| Start over after victory | A | R |
| Switch to sandbox and start over | Left stick click | M or Sandbox |
| Low gravity in sandbox | B | L |

Protect a shop to recover extra health. Your personal best and lifetime saves stay in this browser. Defeating Ashwing and clearing the last wave wins the campaign. Choose Endless on the victory screen to keep your abilities and score on a harder lap. See the [encounter guide and playtest plan](RIFTBOUND.md).

**Sandbox** opens the original physics playground with all three spells, pulling and fusion available immediately. Switch modes to start a fresh session. Release a sentinel’s glowing core to drop its wings. Slice hot armor to launch explosive fragments.

To fuse spells, start with your hands apart and a different spell in each. Bring the glowing orbs together without pressing triggers or grips, then spread them apart. Aim with your right hand. On desktop, select one spell with 1, 2 or 3, then hold F and press another spell number.

| Pair | Effect |
| --- | --- |
| Gravity + Fire | Solar well starts with two charges. Fire once more to overload or slice to detonate early. |
| Gravity + Slice | Implosion draws in armor, spins it, then throws it back out. |
| Fire + Slice | Fire fan launches five projectiles. |

The street uses local WebP copies of Poly Haven’s [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Brick Wall 02](https://polyhaven.com/a/brick_wall_02) and [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) under [CC0](https://polyhaven.com/license). The window, shop, damaged room and tree textures in `avenue/` were generated for this game.

## Development

Serve this directory on localhost for desktop testing. Push to main to publish via GitHub Pages. The browser loads Three.js and Cannon directly from jsDelivr. No build step. Run `node --test run.test.mjs` with Node 24 to check progression, enemy waves, practice, Time Freeze and shield rules.
