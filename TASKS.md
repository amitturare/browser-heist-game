# Tasks

Last updated 25 December 2026. Tick an item only after looking at it in the running game.

## Open: audit of 25 December against four clips

Frames of our v1.4 gameplay video next to frames of the clips by lexnlin (forest car), Adidotdev (skateboard descent), jessexai_ (tow truck) and nabendu82 (bay overlook), plus measurements in the running game. Biggest first in each group. **Top** marks the nine that would change the impression most.

### Gameplay

- [ ] **Top.** The drive is over in about 45 seconds on one road with no choices. jessexai_ has a series of jobs, nabendu82 a mission with targets
- [ ] **Top.** Nothing rewards good driving. Adidotdev pays for close passes, slides and air on the spot, with a multiplier, a rival and a best time; we only show a list at the end
- [ ] Flat out is always right: the car runs at 148 km/h nearly everywhere, so braking and choosing a line hardly matter
- [ ] The police chase and ram but do not plan: no boxing in from both sides, no spike strips
- [ ] No gamepad and no touch controls
- [ ] The aim in the heist list is hard to see: thin text over busy walls, and the radio timer sits on top of the picture

### Physics

- [ ] **Top.** The car grips like a slot car. Measured: about 3 g in a bend (a road car manages about 1), 100 km/h to standstill in 20.5 m (real: about 33 m). It needs weight, slides and a limit you can feel
- [ ] Body roll is at most 4.4 degrees and dive under braking about 2 degrees, so hard driving does not show
- [ ] Wheels do not follow the ground one by one; kerbs and verges are felt by the body as a whole
- [ ] Tyres never burst or come off, glass never breaks out of a frame, and damage does not change how the car drives
- [ ] The porter is a set of poses, not a body with weight. Adidotdev's rider leans, crouches and puts a hand down with the bend
- [ ] Traffic lights are scenery: traffic does not stop for them, signal or change lanes

### Nature

- [ ] **Top.** Trees at 20 to 80 m turn into soft painted blobs. lexnlin's stay needles, twigs and single leaves at every distance
- [ ] **Top.** Forest floor: ours is flat tarmac with a leaf strip at the side. lexnlin has deep loose leaves, earth, roots, thousands of ferns and undergrowth right up to the trunks
- [ ] The cape's hillside is one sandy sheet with trees stuck on it. Adidotdev has layered hills, dense scrub, long grass and cracked cliffs along the road
- [ ] Rocks on the slope look laid on, not grown out of it
- [ ] Trees, grass and palms hardly react to wind or to a passing car
- [ ] Sea stacks seen from the air have no wet band and little surf

### Graphics

- [ ] **Top.** The picture is milky: haze lifts the blacks in town, forest and bay. All four clips keep deep shadows next to bright sun
- [ ] **Top.** Water thrown up by the tyres looks like white needles lying on the road. lexnlin's is a splash of drops and foam with body
- [ ] Car paint: reflections are lumpy and the red reads as plastic. lexnlin's body is smooth, with crisp trees and sky in it, panel gaps, vents and drops of rain
- [ ] Tyre smoke is a white cloud without light or shade in it
- [ ] Motion blur smears near cars and trees into streaks. The clips blur the edge of the picture and keep the subject sharp
- [ ] Cockpit is dark and its edges are rough
- [ ] Porter's outline shows small steps while he leaps or rides beside the car
- [ ] Ultra draws at 58% size, so fast scenes look soft

### Realism

- [ ] **Top.** Faces, hands and hair still read as game characters up close: straight hairlines, even skin
- [ ] Only three body types walk the streets, all adults in similar clothes. Nobody carries, cycles, sunbathes or sits in the shops
- [ ] Buildings are clean and alike: little dirt, few cables, no open windows, few people on balconies. jessexai_ has overhead wires, washing, worn paint and big hand-painted signs
- [ ] Street furniture is sparse between the towns, and side streets end in a bare concrete slab, plain to see from the helicopter
- [ ] Island houses and trees are simpler than nabendu82's
- [ ] Sound has not been compared with the clips; the drive's engine note and voices are made by code, and nobody speaks aloud

### Aesthetics

- [ ] **Top.** No single look: the town is peach, the forest green-grey, the bay orange. Each clip holds one light and one palette
- [ ] Camera sits square behind the car. The clips lean into bends, drop low and frame the view ahead
- [ ] Too much on the picture at once: key help, distance, damage, tail count, progress line, speed and speech
- [ ] The road winds less than Adidotdev's; hairpins need a road that is not a function of x

### Errors

- [ ] "1 on your tail" stays on after the win
- [ ] During the big jump the roof of the car carrier fills the bottom of the picture for a moment
- [ ] In the heist the partner or a cupboard often stands right in front of the lens
- [ ] The key display in the gameplay video says "Run" while driving; it should say "Boost"
- [ ] Ultra does not hold 60 fps in the drive: about 22 ms a frame, roughly 45 fps
- [ ] The bay made High 0 to 15% slower (four tests: 13.2 to 14.5 ms against 12.7 to 13.3 ms); the spread is unexplained. Still inside the 16.7 ms of 60 fps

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
