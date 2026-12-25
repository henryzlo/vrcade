# Riftbound · Defend the avenue

A first-time player should get an exciting result from pointing at a monster and firing. An experienced player should be able to save a shop by turning the attackers against each other. The test for each feature is whether it makes that second outcome more satisfying or easier to understand.

## How a run plays

1. **Orchard Deli** opens with a tentacled Watcher, a darting Wisp and a horned Cinder. Aim and charge Fire in safety until your first hit. Destroy a Cinder near other enemies to set off a chain reaction. Dodge Tempest's spread as it banks across the avenue.
2. **Metro Books** introduces Gravity Well, Grab and Blink. Throw a taxi at a Rook before it summons a raven. Use a charged fireball or overload a well to break Ironclaw's armor.
3. **Eastside Café** adds Ward and Time Freeze. The green Mender heals wounded allies. Break the Bellkeeper's blue generator to deal full damage or destroy its orange cannon to cut the volley short.
4. **Star Cinema** adds Slice and Warp. Cut a well to detonate it, or throw an enemy into a Huntsman to stop it calling wolves. The Silk Queen strafes and fires five shots at once. At half health she calls for help.
5. **Union Station** unlocks Starfall. Aim five meteors at a group or use them to feed a well. Break Ashwing's blue armor crystal and orange fire crystal. At half health the dragon calls reinforcements. Clear the whole wave to win.

The [controls and level table](README.md#riftbound) cover both Quest and desktop. [Dragon practice](https://henryzlo.github.io/vrcade/?magic#dragon) starts at the last wave with all abilities. Win or lose, you can try again without affecting records.

## Progression and scoring

The campaign has 20 waves and 70 enemies including five bosses. The first trio is fixed. Later waves mix specific roles and random enemies. At most three main attackers and three summoned animals fight at once. Defeating a summoner stops future calls. Any animals already present keep fighting.

A wave clear restores up to 5 HP. The rest lasts 1.45 seconds, or two seconds before the boss. A level clear restores up to 22 HP if the shop survived or 12 HP if it fell. The final clear restores up to 35 HP. Abilities unlock automatically between levels regardless of shop damage. Take as much time as you need to reach the next ring.

A kill within four seconds extends the multiplier up to 5×. Taking damage resets it. Each intercepted shop attack adds 125 points. Each level adds 200, a damage-free level adds 300, and each remaining percent of building integrity adds five. The results show the score and personal best.

## Endless

Choose Endless after victory to return to Orchard Deli with your abilities, health and score. Cars, shops and scenery reset. Each new level adds 100 HP to the boss, starting with a 600 HP Tempest. Each lap adds one enemy per non-boss wave up to three extra, and 12% of base health to ordinary foes up to twice their original health.

## Design references

- [Into the Breach](https://store.steampowered.com/app/590380/Into_the_Breach/) shows a threatened building and gives the player time to intervene. A visible attack path lets us ask players to prioritize an enemy without a permanent quest list.
- [Meta’s locomotion guidance](https://developers.meta.com/vr/design/locomotion-best-practices/) informed the choice of level ground, blink travel and snap turns around the player’s head.

## What to verify with players

Use a fresh browser profile and a returning player’s profile. Use these questions for the next headset session.

- Can a new player cast, recognize the first threat and save a shop without reading a manual?
- Can players see how many waves are left and tell when the boss is about to arrive?
- On the way to Metro Books, do they try Gravity Well, Grab or Blink without needing to open Controls?
- Can they tell which boss part matters and see its attack stop after it breaks?
- On a physical Quest 3, check seated reach, HUD legibility, grip and trigger separation, snap-turn comfort and frame timing during a well overload in the last fight.
- If players can win consistently by holding fire, test changing attack timing or formation before adding more health. If they repeatedly miss a threat, make its source and destination clearer before adding another HUD element.
