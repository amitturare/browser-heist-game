# Tasks

Last updated 25 December 2026. Tick an item only after looking at it in the running game.

## Open: beside the three reference clips

- [ ] Leaves are finer now, but still softer than lexnlin's single, sharp leaves
- [ ] Bystanders only shift their weight; few of them walk
- [ ] Car and porter outlines still show small steps at speed
- [ ] Road winds less than Adidotdev's
- [ ] Cockpit is simple: no gauges, small screen

## Open: drive

- [ ] Passing cars have jagged edges, worst on wheels
- [ ] Front tyre looks flat where it meets the road
- [ ] Puddle reflections have stepped edges at large size
- [ ] Old vans look plain and toy-like close to the camera
- [ ] Seen from the front, the passenger's scarf or hands cover the face, and the windscreen frame cuts the driver's cap

## Open: heist

- [ ] Faces still read as game characters up close
- [ ] Bullet trail hangs across the right awning during the escape
- [ ] Blurred window lights show a dotted pattern
- [ ] Characters have hard edges against a blurred background

## Open: whole game

- [ ] Ultra is about 5% slower per frame than before round 5 (20.4 ms against 19.4 ms, one alternating test). High is unchanged
- [ ] Speed: about one frame in twenty takes over 30 ms in the drive with the frame cap off (Apple M4, 1512×860 window)
- [ ] Ultra draws at 58% size and rebuilds the rest over several frames, so fast scenes look soft
- [ ] Sound has not been compared with the reference clips
- [ ] `cullcheck.mjs` has a 1% limit, but the same view drawn twice can differ by 3.6%. Compare with a repeat of the same view

## Done

### Round 5

- [x] Jumps follow a real arc: 82 m instead of 123 m, nose drops, springs hang and compress, camera falls behind and catches up
- [x] Porter lies on the boot and holds on, kicks in the air, is thrown off at the first landing, comes back standing in a pickup and leaps on again
- [x] Driver and passenger brace and shout in the air
- [x] Forest: pale mist between trunks, light at the end of the road, lighter shade
- [x] Much less side blur
- [x] Roadster: twin fairings, wide haunches, ducktail, separate tail lamps
- [x] Cape: road drops toward a bay with rock stacks, surf, a headland and an island
- [x] Contrast kept when driving toward the sun
- [x] Speed readout about half the size
- [x] Parts under the bonnet: strut brace, power unit, reservoirs, cables
- [x] Heist: lighter shadows indoors, room light baked with the furniture in place
- [x] Scarf stays close to the body: worst stand-off 0.46 m instead of 0.70 m in the run, stop and spin test
- [x] An open door right at the lens is left out of the picture
- [x] Splitter leaves with the bumper; bonnet needs a harder hit before it opens
- [x] Models S, 3, X and Y each have their own front
- [x] Number plate steady at speed
- [x] Puddles are the same on every visit
- [x] Shop signs clear of balconies, brighter two-tone fronts, painted end walls
- [x] Beach filled with parasols, loungers, tracks and wet sand
- [x] Bends a little tighter in forest and cape
- [x] Dark backs on road signs
- [x] Library licences included in the built page
- [x] Two porter lines had been taken almost word for word from jessexai_'s clip. Replaced with our own
- [x] Driver's hands reach the wheel; no speckle where grass crosses the car
- [x] Sparks, water drops, glass and rain splashes are visible. They faced away from the camera and were never drawn in any earlier build
- [x] A car without its front bumper drags and throws sparks
- [x] Cockpit in brown stitched leather
- [x] Finer leaf sprays with sky between them; curled leaves piled at the verge
- [x] Motion blur reaches past outlines, so palms and trunks have no speckled fringe
- [x] Far hills fold softly; more people on the pavements, and they shift their weight

### Round 4

- [x] Road climbs and falls over three hills
- [x] Trees with real crowns in several kinds, some red; forest floor thick with leaves
- [x] Trees within 36 m of the car are drawn. They never were in any earlier build
- [x] Sky keeps its colour when driving into the sun
- [x] Damage: bonnet folds; bumpers, mirrors and boot lid come off
- [x] Traffic: old saloons, hatchbacks, estates, vans and pickups, with rust, dirt and visible drivers
- [x] Hotel porter chases on a moped and ends up on the boot
- [x] Number plate, tyre lettering, bolted panels, darker bronze wheels, cleaner paint reflections
- [x] Hills with ridges and bushes, paler cape grass, angular rock, more roadside plants and stones
- [x] Forest landmarks: a timber footbridge and a waterfall
- [x] Rain shower in the forest, clearing at the cape
- [x] Shop window displays, street stalls, café tables, benches, more people, fuller palms
- [x] Marina by the bridge, two new kinds of tower, calmer sea from above
- [x] Water thrown up from puddles; more tyre smoke, dust and leaves; crash smoke no longer fills the screen
- [x] Closer, lower chase camera; driver and passenger lean and brace
- [x] Staff room and vault furnished, corridor brighter, a partner in front of the lens steps out of the picture
- [x] Hair in locks; scarf hangs properly at rest
- [x] Boat escape: police cars and a searchlight on the bridge; feet stay on the boat
- [x] All 32 checks passed twice; new launch film and gameplay video

### Rounds 1 to 3

- [x] Low sun, photographed sky, long shadows, haze and sun shafts
- [x] Town, pine forest and rocky cape, with real bends in the road
- [x] Scanned trees, ferns, grass, leaves and cliffs
- [x] Temporal anti-aliasing
- [x] Car paint, brakes, lamps, underbody, splitter and diffuser
- [x] Painted shop signs, broken puddles with damp borders
- [x] Bounced light in every room and street of the heist
- [x] Partner no longer stuck behind the vault door
- [x] Glowing eyes and teeth fixed
