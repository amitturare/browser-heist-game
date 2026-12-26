# Tasks

Last updated 26 December 2026. Tick an item only after looking at it in the running game.

## Open: what to fix and what to upgrade

Second audit, 25 December 2026. Our v1.4 gameplay video and the running game against the clips by lexnlin (forest car), Adidotdev (skateboard descent), jessexai_ (tow truck) and nabendu82 (bay overlook), frame by frame, with brightness, sound and car physics measured. Size: S small, M medium, L large.

The first audit list (51 items) is worked through except for B9, D5, D6, E1b, E5, F1 and F5 below. New faults go here too.

- [ ] B9 (M) People up close: soft hairlines, hands that grip what they hold
- [ ] D5 (L) Tighter road: hairpins and real drops. Needs a road that is not a function of x
- [ ] D6 (M) Sea from above: smaller, sharper waves, clearer shallows. A draft looked right in four views; its speed was not measured, so it is not in the game
- [ ] E1b (M) People who carry and serve at tables
- [ ] E5 (M) Bay islands: more kinds of house, trees between them, yards, quays with goods
- [ ] F1 (M) One look. Town is peach, forest dark green and gold, bay orange. Decide whether to bring them closer
- [ ] F5 (M) Cockpit: the edge of the opening is ragged up close (a leather roll along it was tried and floated over the arm); stitching, mirrors that work
- [ ] G1 (S) Heist: pillars and shelves built into the walls can still fill the picture
- [ ] G2 (S) Listen to all 151 voices by ear. A speech recogniser understood every line; tone and emphasis are not judged
- [ ] G3 (S) Try a real gamepad and a real tablet
- [ ] G4 (S) Tree trunks meet the ground without roots
- [ ] G5 (S) The pilot loses about one run in ten when the police push it off the road in the first bend
- [ ] G6 (S) Release 1.4 still carries the films; the version 1.5 films are recorded but not published

## Done

### Round 8: 26 December, 1:30 to morning

Faults

- [x] Cockpit: no hair or head of the driver in the picture; instruments right from the first frame after switching
- [x] "On your tail" goes with the win; the car parks in its lane at the end and traffic makes room
- [x] Opening descent stays clear of lamps and palms
- [x] The porter's moped weaves or tucks in behind instead of hopping over cars; his fall goes to the side, not into the lens
- [x] Big jump: no cab in the way, and 24 to 40 m far at every speed. A step in height was divided by one frame's time and threw the car 10 m up
- [x] Heist: partner walks on the side the lens is not on; partner, open doors and loose furniture near the lens are left out; aims are short, on a dark backing, main aim first
- [x] Dirt track instead of a concrete slab; no black feet on end walls; furniture and clothes without holes
- [x] A car on the bumper no longer fills the picture: the lens climbs over it
- [x] On the beach the car's shade, the crew's boots and Wren's scarf use the car's height, not the road's

Drive

- [x] Tyres with a limit: 1.4 g in bends (was 3.8), 31 m from 100 km/h (was 21), a tail that slides and can be caught. Numbers: `drivetest.mjs`
- [x] Tighter bends (69 m in the wood, 53 m on the cape) and a lower top speed; above 135 km/h for about 20% of a run (was 67%)
- [x] Points for near misses, slides, jumps and takedowns, with chains, that fill the boost; best style and time are kept
- [x] Three more jobs: Not a scratch, Rush hour, Against the tide
- [x] Second route along the beach through gaps in the sea wall; two paint shops to hide in
- [x] Damage matters: bent wheel pulls, tyres burst, windscreen shatters. Hit cars mostly spin instead of flying
- [x] Police take a side each, lay a spike strip and bring a helicopter
- [x] Wheels follow the ground one by one; kerbs are felt; the porter swings and slides with the car
- [x] Drivers hoot, swerve and stop at the lights in town; people on mopeds
- [x] Hydrants snap off and spout
- [x] Gamepad and touch controls (see G3)

Picture

- [x] Forest light: near black 5.2% of the picture (was 1.0%), median 61 (was 86). Measured with `tone.mjs`
- [x] Trees with four times as many sprays of half the size; leaves lift behind the car; plants bend in its wind
- [x] Water as sheets from the wheels that tear into drops; big puddles wet the lens
- [x] Cape hillside with spurs, gullies and scrub; layered sea stacks
- [x] Paint with flake and rain beads, wider panel gaps; smoke with light and shade
- [x] Town: peeling paint, pennants, washing, people on balconies, four new bodies in the crowd
- [x] Heist: thinner haze, deeper shade, clear vault
- [x] Camera leans, looks to the exit, blurs only the edges; fewer readouts
- [x] Ultra 17.5 ms a frame in the drive (was about 24, measured in turn). High unchanged at 13.8 ms, 60 fps for a whole run

Sound

- [x] 151 spoken lines for eleven speakers; people let each other finish; music ducks; mouths move
- [x] Sirens, passing cars, horns, surf, gulls and birds left and right: width 0.19 in the drive (was 0.01). Limiter; films at -14 LUFS

Page

- [x] All 36 checks passed twice on the published build; one page at a time and no network requests confirmed

### Round 7: the bay

- [x] A living bay: four islands (town with church and marina, small town with lighthouse, wooded fort, port with cranes), cable bridges and causeways with 200 moving cars, ferries, a container ship, 19 smaller boats with wakes, two skylines in the haze
- [x] Streets, houses, gardens and parked cars behind both towns, where there was bare ground
- [x] Bathing pier with a domed pavilion at the first beach
- [x] Helicopter view: press V three times. It follows the car over the beach and rises straight above the road in the wood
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
