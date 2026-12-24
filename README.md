# Vrcade

[Play in Quest Browser or on desktop](https://henryzlo.github.io/vrcade/). Choose a game before entering VR. Exit immersive mode to switch.

- **Deep Space** — Look and hold a trigger to fly. Grip reverses. Approach all three planets, then cross the event horizon to return to the start. The lensing shader approximates Schwarzschild light paths. Planet sizes, distances and flight are fictional.
- **Manhattan** — Point and hold a trigger per building. Move your hands together to smash, squeeze grip to crush, or use the stick to stretch. An empty hand's stick flies. A or X resets.

- **Spell Lab** — A or X cycles each hand between gravity well (purple), fire (gold) and slice (mint). Trigger casts, grip pulls blocks, B toggles gravity and Y restores the arena. Three fireballs overload a well. Slice it to detonate early.

Serve this directory on localhost for desktop testing. Push to main to publish via GitHub Pages. No build step.

Building outlines and roof heights from [NYC Open Data, Building Footprints](https://data.cityofnewyork.us/d/5zhs-2jue), clipped to a 300 m radius around the approximate midpoint of PS 267 and St. Catherine’s Park (using the mean of each footprint’s vertices), rotated to the street grid and rounded to local meters. Missing or zero heights default to 14 m. Streets and building surfaces are illustrative.
