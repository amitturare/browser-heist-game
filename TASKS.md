# Tasks

Last updated 25 December 2026. Tick an item only after looking at it in the running game.

## Open: found in round 5, normal gameplay beside the three reference clips

What a player sees most comes first.

- [ ] Jumps last five to seven seconds with the car level and a camera bolted behind it. It hovers. Real cars fall nose first, for one or two seconds
- [ ] Porter stands on the boot like a statue, back to the camera, for most of the drive, and hides the car
- [ ] Forest is close to black in play. The reference has pale mist between the trunks, light at the end of the road and readable ferns and leaves
- [ ] Side blur turns trees, shops and people into smears
- [ ] Roadster from behind, the view on screen for the whole drive, is a plain red slab with a light bar. The reference has haunches, humps, a dark diffuser and separate lamps
- [ ] Road looks straight for most of the run. The reference winds, and shows the next bend
- [ ] Cape has no view: a rock wall on one side, flat sand on the other. The reference looks down over sea, headlands, rock stacks and layered hills
- [ ] Sun side of the picture washes out to beige in town and on the cape
- [ ] Beach beside the second town is a flat empty sheet from the air
- [ ] Speed number covers a large part of the picture. The reference keeps it small
- [ ] Cockpit is a dark block with broken, jagged screen marks
- [ ] Heist opens on a door filling half the picture, and the shop is very dark in play

## Open: bridge jump

Seen in the launch film at about 77 to 83 s. Judged very bad and unrealistic. [Screenshot](docs/issues/bridge-jump.png)

- [ ] Porter floats above the car in a stiff kneeling pose, touching nothing, arms hanging. Needs a grip, flailing and a sense of wind
- [ ] Bonnet is crumpled open over an empty black hole. Needs an engine bay or inner structure
- [ ] Front splitter looks detached and smeared below the bumper
- [ ] Car hangs almost level, with little sense of weight or arc
- [ ] Driver and passenger sit calm and stiff, with no reaction to the jump
- [ ] Palm passes right under the car, so scale and height look wrong
- [ ] Edges are jagged and the image is soft around the car, porter and palm

## Open: drive

- [ ] Forest is darker than the [preferred look](docs/issues/preferred-look.jpg). Trees near the car are drawn now, and they hide the sea and the sun glow
- [ ] Forest shade is too dark in places since the last contrast change
- [ ] Valley view is not grand enough
- [ ] Closed Teslas share much of their front
- [ ] Porter does too little for a street story: he should chase, climb and shout more
- [ ] Leaf edges are grainy, with small bright specks against the sky
- [ ] Trees at the sides blur too much at speed
- [ ] Passing cars have jagged edges, worst on wheels
- [ ] Number plate smears at speed
- [ ] Front tyre looks flat where it meets the road
- [ ] Puddle reflections have stepped edges at large size
- [ ] Puddle layout is random on every load. Use a fixed seed, so pictures can be repeated
- [ ] Coral hotel: balconies cut through the "Tidewater" sign
- [ ] Old vans look plain and toy-like close to the camera
- [ ] Back of a road sign is bare metal and reads as a blank white board
- [ ] Seen from the front, the passenger's scarf or hands cover the face, and the windscreen frame cuts the driver's cap

## Open: heist

- [ ] Faces still read as game characters up close
- [ ] An open door can block the camera
- [ ] Scarf whips out on a fast turn
- [ ] Bullet trail hangs across the right awning during the escape
- [ ] Blurred window lights show a dotted pattern
- [ ] Characters have hard edges against a blurred background
- [ ] Baked light (`packed/slim/gi.bin`) is older than the staff room, vault and corridor furniture. Run `export-scene.mjs`, then `bake-gi.mjs`

## Open: whole game

- [ ] Speed: Ultra runs at about 50 fps in the drive, High at 45 to 60 in the heist (Apple M4, 1512×860 window)
- [ ] Ultra draws at 58% size and rebuilds the rest over several frames, so fast scenes look soft
- [ ] Sound has not been compared with the reference clips
- [ ] `build.mjs` strips library licence comments. Add the notices to the page before hosting the HTML on its own
- [ ] `cullcheck.mjs` has a 1% limit, but the same view drawn twice can differ by 3.6%. Compare with a repeat of the same view

## Done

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
