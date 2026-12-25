# Vrcade

[Open the arcade](https://henryzlo.github.io/vrcade/) in Quest Browser, choose a game, then select **Enter VR**. Press a trigger to dismiss the control card. On desktop, click **Controls** or press **H**.

| Quest control | Manhattan, Deep Space and Gangster Cats | Spell Lab |
| --- | --- | --- |
| Show or hide help | Tap B | Click the right thumbstick |
| Exit VR to switch games | Hold B for 1.25 seconds | Hold the right thumbstick down for 1.25 seconds |

## [Manhattan](https://henryzlo.github.io/vrcade/?city)

Aim each hand and hold its trigger to lift a building. Swing two together to smash them, release to throw, or squeeze the grip to crush. The stick rotates and stretches a held tower. A or X flips it. An empty hand's stick flies and turns. Tap Y to switch between street and rooftop views. Hold Y for one second to reset.

Building outlines and roof heights come from [NYC Open Data](https://data.cityofnewyork.us/d/5zhs-2jue), clipped to a 300 m radius around the approximate midpoint of PS 267 and St. Catherine’s Park using the mean of each footprint’s vertices. Missing or zero heights default to 14 m. Streets and façades are illustrative. Impacts use oriented boxes around the footprints.

## [Deep Space](https://henryzlo.github.io/vrcade/)

Look to steer, trigger to fly, grip to reverse, A or X to boost and stick sideways to turn. Tap Y (desktop T) to tour the rocky planet, its low pass, the ringed gas giant and its cloud deck, a blue star, a quasar, a second gas giant, an ocean world and the black hole. Approach any three distinct scan targets, then enter the black hole to jump to a rearranged system. An early dive brings you home with scans intact. Lensing approximates Schwarzschild light paths. Scales and flight are fictional.

## [Spell Lab](https://henryzlo.github.io/vrcade/?magic)

A or X cycles that hand’s spell. Trigger casts, grip moves wells or pulls armor, B toggles low gravity and Y resets. Rip out a sentinel’s glowing core to drop its wings. Slice hot armor to launch explosive fragments.

To fuse spells, start with your hands apart and a different spell in each. Bring the glowing orbs together without pressing triggers or grips, then spread them apart. Aim with your right hand. On desktop, select one spell with 1, 2 or 3, then hold F and press another spell number.

| Pair | Effect |
| --- | --- |
| Gravity + Fire | Solar well starts with two charges. Fire once more to overload or slice to detonate early. |
| Gravity + Slice | Implosion draws in armor, spins it, then throws it back out. |
| Fire + Slice | Fire fan launches five projectiles. |

## [Gangster Cats](https://henryzlo.github.io/vrcade/?cats)

Leave the house and stash three snacks on your green mat before losing nine lives. The left stick moves, the right stick turns, A or X sprints, and the trigger talks, steals or shares food. Recruit a cat to fend off pursuers. Grip hisses at nearby threats and can recover stolen loot from a rival for eight seconds. Hold Y to restart.

On desktop use WASD, drag to look, E to interact, Space to hiss and Shift to sprint.

## Development

Serve this directory on localhost for desktop testing. Push to main to publish via GitHub Pages. The browser loads Three.js and Cannon directly from jsDelivr. No build step.
