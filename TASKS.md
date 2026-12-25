# Tasks

Last updated 26 December 2026. Tick an item only after looking at it in the running game.

## Open: what to fix and what to upgrade

Second audit, 25 December 2026. Our v1.4 gameplay video and the running game against the clips by lexnlin (forest car), Adidotdev (skateboard descent), jessexai_ (tow truck) and nabendu82 (bay overlook), frame by frame, with brightness, sound and car physics measured. Size: S small, M medium, L large.

### A. Fix: faults a player sees

- [x] A1 (S) Cockpit: strands of the driver's beard float over the steering wheel, because his head is hidden but its hair is not. Done when no hair shows in any of 200 cockpit frames
- [x] A2 (S) Cockpit: the display shows 0 km/h and P for the first moment after switching to it, at any speed. Update it on the switch
- [x] A3 (S) "1 on your tail" stays after the win. Clear it with the finish
- [x] A4 (S) Opening descent: a lamp post and a palm sweep right through the lens. Move the path or hide them
- [x] A5 (S) The porter's moped hops 1.6 m over parked cars with no ramp and seems to float. Let him weave through gaps. Now weaves through gaps or tucks in behind the car
- [x] A6 (S) Big jump: the roof of the car carrier fills the bottom of the picture for a moment. The trailer has no cab any more, which the car flew through anyway
- [x] A7 (M) Heist: the partner, an open door, a cupboard or a pillar often fills a third of the picture. Fade whatever stands within a metre of the lens; send the partner to the other side. The partner walks on the side the lens is not on and is left out within 1.35 m; an open door within 1.15 m. Cupboards and pillars can still come close (A7b)
- [x] A8 (S) Heist list and radio timer are hard to read over bright walls. Add a soft dark backing; show only the present aim. 
- [x] A9 (S) Side street at the start of the cape ends in a bare concrete slab. The tarmac gives out into a dirt track with wheel ruts
- [x] A10 (S) Walls at the ends of buildings fade to black at the bottom, plain to see from the helicopter
- [x] A11 (M) Ultra took about 24 ms a frame in the drive; now 17.5 ms measured in turn, about 57 fps, with the same look at normal distance
- [x] A12 (S) Key display in the gameplay video says "Walk" and "Run" while driving
- [x] A13 (S) Gameplay video is too quiet: -23 LUFS against -11 to -17 in the clips. Bring it to -14. The join command in video/README.md now sets -14 LUFS, and the game itself is louder
- [x] A14 (S) The porter's outline shows small steps while he leaps or rides beside the car

- [x] A7b (S) Heist: single pieces of furniture within half a metre of the lens are left out. Pillars, and shelves built into the walls, are not

### B. Upgrade first: these change the impression most

- [x] B1 (M) Forest light. Clear air near the lens, darker shade, brighter patches where the sun comes through. Near black 5.2% of the picture (was 1.0%, lexnlin 8%), median 61 (was 86, lexnlin 63). Measured with `tone.mjs`
- [x] B2 (L) Trees at 20 to 80 m melt into painted blobs. Keep single leaves and twigs at that distance, lit from behind, dark inside the crown. Crowns are built from four times as many sprays of half the size, so leaves read as leaves at every distance
- [x] B3 (L) Forest floor (leaves now lift and swirl behind the car). Deep loose leaves with relief, earth, roots, stones, thick ferns up to the trunks; leaves whirl up behind the car. Leaf litter, ferns up to the trunks and leaves that lift behind the car. Exposed roots are still missing
- [x] B4 (M) Water. Each wheel of the player's car now trails a sheet that rises, tears into drops and foam and catches the sun. Still missing: drops on the lens (B4b)
- [x] B4b (S) Big puddles should wet the lens
- [x] B5 (M) Car handling. Tyres have a limit now: 1.4 g in bends (was 3.8 with a full turn), 31 m from 100 km/h to standstill (was 21), body roll 5.5 degrees, a tail that steps out under power, on the brakes or with the handbrake and can be caught. Numbers: `drivetest.mjs`
- [x] B6 (M) Speed. Tighter bends (69 m in the wood, 53 m on the cape), lower top speed without boost. The pilot is now above 135 km/h for about 20% of the drive (was 67%), between 90 and 135 for 54%, and a run takes 50 to 60 s
- [x] B7 (M) Rewards on the spot: near miss, slide, air, takedown, with a multiplier, a best run that is kept, and a rival or a clock. Near misses, close shaves, slides, air and takedowns pay points, fill the boost and chain up to x8; a hit breaks the chain. Best style and best time are kept and shown at the end
- [x] B8 (L) More to do. The drive lasts 44 seconds. A second route, a choice at the junction, a hideout to turn into, three short jobs. Three extra jobs on the same road: Not a scratch, Rush hour, Against the tide, each with its own goal and best score. A second route and a hideout are still missing (B8b)
- [ ] B9 (M) People up close: uneven skin, soft hairlines, moving eyes, hands that grip what they hold

- [x] B8b (L) A second route. Two gaps in the sea wall in each town lead over plank ramps to the beach: soft sand, parasols and loungers to scatter, spray at the water's edge, points for a beach run, rocks at the end for anyone who misses the way up
- [x] B8c (M) A hideout. Two paint shops in the side streets of the towns: another colour, mended bodywork, nobody behind

### C. Upgrade: car and crashes

- [x] C1 (M) Paint: reflections are lumpy and red reads as plastic. Smooth the body, crisp trees and sky in it, deeper colour, drops after rain. Deeper red, flake, rain beads that dry and come back in the shower
- [x] C2 (M) Body detail: door gaps, vents, a proper rear with diffuser, tyre lettering, brake discs. Wider panel gaps; vents, diffuser, tyre lettering were there already
- [x] C3 (M) Damage should matter: bent wheel pulls to one side, a burst tyre throws sparks, glass breaks out of its frame. A bent wheel pulls, a tyre can burst (spikes or hard side hits), loses grip and throws sparks. Glass still does not leave its frame (C3b)
- [x] C4 (M) Hit cars fly too easily and too high; most should spin, slide and scrape. In the v1.4 gameplay video two cars tumble above roof height within one second. A car only goes over above about 50 km/h difference, and lower; the rest spin and scrape
- [x] C5 (S) Tyre smoke is a flat white cloud. Give it light, shade and the colour of the ground. Puffs have a lit side, a shaded side and light through the edge
- [x] C6 (S) Wheels should follow bumps one by one; kerbs should be felt
- [x] C7 (M) The porter moves between fixed poses. Give him weight: swing out in bends, slide on braking, drag his feet. He swings out in bends, slides forward on the brakes and comes back late

- [x] C3b (S) Glass breaks out of its frame. The roadster’s windscreen shatters after heavy front hits

### D. Upgrade: nature

- [x] D1 (L) Cape hillside is one sandy sheet with trees set on it. Layered ridges, dense scrub, long lit grass at the roadside, tall cracked cliffs right beside the road. Spurs and gullies, more trees and scrub, painted scrub in the distance
- [x] D2 (M) Rocks lie on the slope instead of growing out of it. Set deeper into the slope
- [x] D3 (M) Sea stacks look like flat grey cut-outs from the air (they stand deeper in the water now, no longer seem to float). Rock texture, wet band, surf, birds. Layered stone with ledges, a wet band and light in the shade
- [x] D4 (S) Wind: trees, palms and grass should move, and bend as the car passes
- [ ] D5 (L) Tighter road: hairpins and real drops. Needs a road that is not a function of x
- [ ] D6 (M) Sea from above: smaller, sharper waves, clearer shallows

### E. Upgrade: town, people and traffic

- [x] E1 (M) Only three bodies walk the streets. More builds, ages and clothes; people who carry, cycle, sunbathe, serve at tables. Seven bodies now, four of them new. Carrying, cycling and serving are still missing (E1b)
- [x] E2 (M) Buildings are clean and alike. Peeling paint, rust streaks, wires, lamps and pennants across the street, towels on the rails, people on the balconies
- [x] E3 (M) Traffic: stop at lights, signal, change lanes, brake and hoot when we cut in. They hoot when cut in and swerve when met head on. Lights and signals are still missing (E3b)
- [x] E4 (M) Police: work as a team, box in from both sides, spike strips, a helicopter light. One car on each side, a third behind, a spike strip on the cape. The helicopter light is still missing (E4b)
- [ ] E5 (M) Bay islands: more kinds of house, trees between them, yards, quays with goods
- [x] E6 (M) Things to knock over: signs, bins, crates, hydrants with a jet of water. Hydrants snap off and spout; bins, crates, tables, chairs, parasols and news racks flew before

- [ ] E1b (M) People who carry and serve at tables (people on mopeds are in)
- [x] E3b (M) Traffic stops at lights and signals. Four crossings run green, amber, red; drivers stop at the line
- [x] E4b (S) Police helicopter with a searchlight. It keeps 30 m ahead over the sea side, leans as it flies, with rotor sound and a lamp

### F. Upgrade: picture, camera and sound

- [ ] F1 (M) One look. Town is peach, forest green-grey, bay orange. Choose one light and one palette and carry it through
- [x] F2 (M) Camera sits square behind the car. Lean into bends, drop lower, look towards the exit, react to hits. Leans into bends and looks towards the exit
- [x] F3 (S) Motion blur smears near cars. Blur the edges of the picture, keep the car and what matters sharp. Blur is weak in the middle and full at the edges
- [x] F4 (S) Too many readouts at once. Key help only at the start, distance and damage only when they change. Key help goes after 8 seconds; distance and damage show only at the start, near the bridge and after a hit
- [ ] F5 (M) Cockpit (lighter now, and the driver's own head no longer shows). Rough edges remain;  add stitching, moving hands, mirrors that work
- [x] F6 (M) Sound is almost mono in the drive (width 0.01; lexnlin and Adidotdev about 0.15). Place traffic, sea, birds and sirens left and right; stronger motor and wind. Sirens, passing cars, horns, surf, gulls and birds have a place left or right; wind at each ear
- [x] F7 (L) Voices. 151 lines for eleven speakers, made from our own text with an open speech model; checked with a speech recogniser, not yet by ear. Mouths move, music ducks, nobody is cut off
- [x] F8 (S) Heist vault: blue haze lies over everything and hides the detail
- [x] F9 (S) Gamepad and touch controls. Touch was tried in an emulated tablet, the gamepad not at all: neither on real hardware yet

## Done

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
