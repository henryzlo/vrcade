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

Look to steer, trigger to fly, grip to reverse, A or X to boost and stick sideways to turn. Fly near three planets, then enter the black hole to jump to a rearranged system. An early dive brings you home with scans intact. Lensing approximates Schwarzschild light paths. Scales and flight are fictional.

## [Spell Lab](https://henryzlo.github.io/vrcade/?magic)

A or X cycles that hand’s spell. Trigger casts, grip moves wells or blocks, B toggles low gravity and Y resets. Feed three fireballs to a well for an overload or slice it to detonate early. Cut hot blocks to launch explosive fragments.

## Development

Serve this directory on localhost for desktop testing. Push to main to publish via GitHub Pages. The browser loads Three.js and Cannon directly from jsDelivr. No build step.
