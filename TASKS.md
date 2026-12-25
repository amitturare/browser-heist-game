# Tasks

Last updated 25 December 2026. Tick an item only after looking at it in the running game.

## Open: beside the three reference clips

- [ ] Leaves are finer now, but still softer than lexnlin's single, sharp leaves
- [ ] Porter's outline still shows small steps while he leaps or rides beside the car
- [ ] Road winds more on the cape now, but still less than Adidotdev's; hairpins need a road that is not a function of x

## Open: heist

- [ ] Faces still read as game characters up close (eyes are better; hairlines are straight and skin is even)

## Open: whole game

- [ ] Speed against v1.3, two passes each: High 3% slower (12.7 ms against 12.4 ms), Ultra 2% and 11%. Smoother puddle reflections are the likely cost
- [ ] Ultra draws at 58% size and rebuilds the rest over several frames, so fast scenes look soft
- [ ] Far houses and trees are plain when the camera is right beside them (only possible in films, not in play)
- [ ] Speed with the bay, High, against the build before it: 0%, 5%, 13% and 15% slower in four tests (13.2 to 14.5 ms against 12.7 to 13.3 ms). Helicopter 14.1 ms. All under the 16.7 ms of 60 fps, but the spread is unexplained
- [ ] Sound has not been compared with the reference clips

## Done

### Round 7: the bay

- [x] A living bay: four islands (town with church and marina, small town with lighthouse, wooded fort, port with cranes), cable bridges and causeways with 200 moving cars, ferries, a container ship, 19 smaller boats with wakes, two skylines in the haze
- [x] Streets, houses, gardens and parked cars behind both towns, where there was bare ground
- [x] Bathing pier with a domed pavilion at the first beach
- [x] Helicopter view: fourth press of V. It follows the car over the beach and rises straight above the road in the wood
- [x] The drive opens above the bay and drops in behind the car; after a win the lens rises until the bay is in the picture
- [x] The sea used its own copy of the coastline and missed the wider cape bends; it now shares `lie.js`
- [x] Gameplay films: the drive was recorded at a third of the size (see CLAUDE.md, "Film sharpness")

### Round 6

- [x] Pavements full of people: 417 walkers and 188 who sit, chat or lean, in dyed clothes. They step round benches, clear the way for a car, and some stop and stare. Same frame time as before when added
- [x] Vans: signwriting, rear windows, hinges, door rail. Older cars: readable number plates, fuel flap, side repeaters
- [x] Cockpit: live curved display (speed, power, gear, boost, map of the real road with traffic and police), new wheel, vents
- [x] Smoothing and motion blur follow the car's tilt and bounce: sharp outlines, readable instruments
- [x] No black shards beside the bonnet after a crash
- [x] Crew's faces clear of scarf and windscreen frame at speed, seen from the front
- [x] Heist lens blur: no dots round lamps, soft outlines
- [x] The "bullet trail" on the awning was its own pale trim; now a dark seam
- [x] Eye whites were drawn at 40% brightness
- [x] Cape road bends 60% wider; the autopilot brakes for bends
- [x] Patrol cars are built while loading. Building one mid-drive had cost up to 35 ms
- [x] `cullcheck.mjs` allows for a view's own change and runs in parts: 168 views, none wrong
- [x] `spot.mjs` waited on the wrong buffer, so its last frames were not counted; fixed
- [x] Puddle reflections no longer step at building edges
- [x] Passing cars' edges and the front tyre looked at again at full size on High: no fault seen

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
