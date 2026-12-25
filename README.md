# Vrcade

[Open the arcade](https://henryzlo.github.io/vrcade/) in Quest Browser, choose a game, then select **Enter VR**. Press a trigger to dismiss the control card. On desktop, click **Controls** or press **H**.

| Quest control | Manhattan and Deep Space | Spell Lab |
| --- | --- | --- |
| Show or hide help | Tap B | Click the right thumbstick |
| Exit VR to switch games | Hold B for 1.25 seconds | Hold the right thumbstick down for 1.25 seconds |

## [Manhattan](https://henryzlo.github.io/vrcade/?city)

Aim each hand and hold its trigger to lift a building. Swing two together to smash them, release to throw, or squeeze the grip to crush. The stick rotates and stretches a held tower. A or X flips it. An empty hand's stick flies and turns. Tap Y to switch between street and rooftop views. Hold Y for one second to reset.

Building outlines and roof heights come from [NYC Open Data](https://data.cityofnewyork.us/d/5zhs-2jue), clipped to a 300 m radius around the approximate midpoint of PS 267 and St. Catherine’s Park using the mean of each footprint’s vertices. Missing or zero heights default to 14 m. Streets and façades are illustrative. Impacts use oriented boxes around the footprints.

## [Deep Space](https://henryzlo.github.io/vrcade/)

Look to steer, trigger to fly, grip to reverse, A or X to boost and stick sideways to turn. Tap Y (desktop T) to tour the rocky planet, its low pass, the ringed gas giant and its cloud deck, a blue star, a quasar, a second gas giant, an ocean world and the black hole. Approach any three distinct scan targets, then enter the black hole to jump to a rearranged system. An early dive brings you home with scans intact. Lensing approximates Schwarzschild light paths. Scales and flight are fictional.

## [Spell Lab](https://henryzlo.github.io/vrcade/?magic)

Defend a fictional NYC avenue from six incursions. Every city run starts with **Fire** in both hands. Hold either trigger or the left mouse button to fire. Shoot orange projectiles to protect the shop and sidestep red shots aimed at you.

| Level | What you learn |
| --- | --- |
| 2 | Gravity Well and Blink. Pull loose armor and wells, or fuse a well with Fire. |
| 3 | Ward. Guard the shop or time a parry to return a shot. |
| 4 | Slice. Cut a well to detonate it or fuse Slice with Fire for a fan of bolts. |
| 5 | Warp. Throw one enemy into another. |
| 6 | Bring everything you learned to the final boss. |

These abilities come with the level. Your card pick is an extra upgrade. On Quest, your left hand equips Gravity Well automatically at level 2. Fire stays on the right. Open Controls to see what is available now.

After the first fight, try a gravity well at the apartment windows above Orchard Deli. Feed it three fireballs to pull loose fragments into the well and blow open the facade. Fire and Slice can break glass, tear down fire escapes, wreck cabs and open hydrants. Dodged enemy shots can hit the street, too. Damage lasts until you restart. Only enemy attacks on the marked shop cost you its rescue bonus.

| Action | Quest controllers | Desktop |
| --- | --- | --- |
| Walk and turn | Left stick, right stick to snap turn | WASD, right drag to look |
| Blink in the direction of travel | Y | Shift |
| Cast, hold for rapid fire | Trigger | Left click |
| Select well, fire or slice | X cycles left hand, A cycles right | 1, 2, 3 |
| Send a small enemy crashing into another | Aim and squeeze right grip | Aim and press E |
| Drag wells and pull loose armor | Left grip | Hold G |
| Shield and parry | B | Space |
| Pick one power | Point and trigger, or use stick and A or X | Click or 1, 2, 3 |
| Redraw after a rescue | B on reward screen | R on reward screen |
| Switch to sandbox and start over | Left stick click | M or Sandbox |
| Low gravity in sandbox | B | L |

Walk or blink toward the blue ring after each upgrade. The Bellkeeper and the Crowned Eye have separate health bars on their parts. Break the blue generator to expose the core, or the orange cannon to stop extra shots. Menders have green crosses. Eliminate them before they heal their allies.

Finish an incursion to choose a power for this run. Keep a shop standing to redraw once. Your best score and lifetime saves stay in this browser. Three saves unlock First responder and six unlock Rift walk in future offers. See the [progression and playtest plan](SPELL-LAB.md).

**Sandbox** opens the original physics playground with all three spells, pulling and fusion available immediately. Switch modes to start a fresh session. Release a sentinel’s glowing core to drop its wings. Slice hot armor to launch explosive fragments.

To fuse spells, start with your hands apart and a different spell in each. Bring the glowing orbs together without pressing triggers or grips, then spread them apart. Aim with your right hand. On desktop, select one spell with 1, 2 or 3, then hold F and press another spell number.

| Pair | Effect |
| --- | --- |
| Gravity + Fire | Solar well starts with two charges. Fire once more to overload or slice to detonate early. |
| Gravity + Slice | Implosion draws in armor, spins it, then throws it back out. |
| Fire + Slice | Fire fan launches five projectiles. |

Spell Lab uses `cardFan1.ogg` from [Kenney’s Casino Audio](https://cc0-sounds.exi.software/collection/kenney_casinoaudio/) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)) when dealing new powers. **Sound off** mutes it along with the combat effects.

The street uses local WebP copies of Poly Haven’s [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Brick Wall 02](https://polyhaven.com/a/brick_wall_02) and [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) under [CC0](https://polyhaven.com/license). The window, shop, damaged room and tree textures in `avenue/` were generated for this game.

## Development

Serve this directory on localhost for desktop testing. Push to main to publish via GitHub Pages. The browser loads Three.js and Cannon directly from jsDelivr. No build step. Run `node --test run.test.mjs` with Node 24 to check the progression and shield rules.
