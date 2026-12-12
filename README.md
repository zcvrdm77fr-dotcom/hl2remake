# Night Freight

Two connected railway campaigns for the browser. Play as Jack Mercer in Greywick. A Rail Authority train carrying twenty-three prisoners is approaching Lock Nine. Eve can get you onto the line, but Frank needs to know which wagon to uncouple.

[Play the campaign on GitHub Pages](https://zcvrdm77fr-dotcom.github.io/hl2remake/)

![Night Freight title screen at Greywick Central](docs/title.webp)

Use the arrow keys and Enter, click or tap to choose a menu item. The sound and fullscreen controls sit in the bottom right. The title screens respect the device’s reduced motion setting.

## Wagon Six

The station clock reads 07.12. Somewhere on the freight line, a clerk has changed a head count in pencil. The correction matters when the last wagon reaches the points.

![Skylight reflected on the arrivals floor, with the ticket kiosk on the right](docs/entry.webp)

Follow the window light to the ticket office. The illuminated gate reader shows when the pass is ready. In the lower halls, the screens keep their last message so you can check which records you copied.

## From the station to the canals

At Greywick station, find the transit pass on the ticket desk underneath the clock. A Watchlight circles the concourse. Step behind cover or pulse the suit while it focuses to interrupt its photograph. Beyond the checkpoint, a cable runs from a blue Authority gate to an orange power cell. Use the Loadstar to pull it free. The Loadstar can lift the power cell, freight cases and steel drums. The needle rises with the load. Heavy cases travel a shorter distance, and you can jump onto a case and use it as a step.

![The Loadstar holding a freight case at Greywick station](docs/held.webp)

A skitter folds its legs under its shell before it leaps. It commits to the direction it was facing. Dodge sideways or aim the empty Loadstar at it in midair and click to knock it back. Concrete sheds dust when Railjack hits it, metal rings, and freight cases splinter. The Rook slide stays back after the last round.

The orange phone by the west windows connects to Frank. Answering links the confiscation lab speaker to your suit and gives you a way to draw the hollow away while you restart the freight lift. Carry the spare coil from the workbench to the switchboard by the lift door. The flywheel starts turning when the lift has power.

Downstairs, recover the fuse, restart the canal pumps and reach the service tram. Watch the settling tank empty through the grating. Closing the hand valve takes the pressure off the main and raises the sluice. You can leave as soon as the track opens. To intercept the prisoner transport, find the transfer order at the lift shaft and the wagon list at the west freight desk. Send both from the dispatch terminal before boarding. From the cab, you can see whether the last wagon stops at the tunnel mouth.

## Ned’s night trolley

![The Redbank scale between the striped drums in the goods yard](docs/freight.webp)

Ned is stuck in the flood cut. His route is optional and independent of the prisoner train.

1. Find a striped steel drum in the goods yard. Pull it onto the round scale beneath the **Redbank** sign and drop it. Give the scale a moment to turn green. The points latch and the pump room steam shuts off. You can pick the drum up again.
2. Board the tram. Press **E** or tap **Bell** once when the first white lamp comes on and once at the second. A green lens confirms each ring. Watch the left side of the junction.

The latch survives a reload. If you miss a signal, the tram keeps moving and the wagon still follows your dispatch decision.

![The service tram and illuminated dispatch cabinets on the canal platform](docs/platform.webp)

## The Lost Hour

[Play The Lost Hour](https://zcvrdm77fr-dotcom.github.io/hl2remake/lost-hour/) from the title screen. An old signal from dispatcher Arthur Bell leads Jack to Grace Piper and Ellis Finch in Bell Yard. Run the three relays in Echo Shaft, then confront the Watchmaker at Platform Zero. Open **Practice & extras** for the timed run, yard practice and Watchmaker encounter.

Both campaigns use English text and retain their existing browser save slots. The Lost Hour has 15 English radio clips synthesised with Flite. To regenerate the reel and its cue sheet after editing the dialogue, run `node scripts/voice-track.mjs` with FFmpeg built with libflite and libmp3lame.

The Lost Hour draws its instruments from ten views of the same workshop models used in Wagon Six. To rebuild the sprite sheet with Playwright and Chromium installed, run `node scripts/bake-instruments.mjs`.

## Controls

| Action | Keyboard and mouse |
|---|---|
| Move and look | WASD and mouse, or arrow keys to move forward, back and turn |
| Aim up or down without a mouse | Page Up / Page Down |
| Jump or chain jumps | Space |
| Sprint | Shift |
| Crouch or slide from a sprint | Hold C |
| Ring the tram bell | E or right mouse |
| Use an object or drop a held prop | E or right mouse |
| Pull or launch with Loadstar, swing Railjack or fire Rook | Left mouse or F |
| Equip Railjack / Rook / Loadstar | 1 / 2 / 3 |
| Locate the objective and briefly stun nearby creatures | Q |
| Toggle suit light | L |
| Pause and read the radio log | Esc |

On a touchscreen, use the left pad to move and swipe the scene to aim. Push the pad to the edge to sprint. Hold **Crouch** during a sprint to slide under a rising gate. **Swap** cycles available weapons. **Pull** picks up the object under the crosshair and becomes **Launch** while holding it. The Rook is in the goods yard.

The game saves in this browser at the generator, freight lift, fuse locker and tram platform. Choose **Continue** to resume or **Start a new campaign** to return to the station.

## Graphics

Choose **Settings** on the title screen to adjust graphics, volume and look sensitivity. Graphics quality can also be changed while paused. The browser remembers these settings.

- **Auto** starts with contact shadows, light shafts and bloom on supported desktops. It drops the reflected view first as resolution falls, then the remaining screen effects. Touchscreens start on the lighter path.
- **High** keeps the effects enabled when floating-point render targets are available. Wet patches in arrivals and freight reflect the room from a second, low-resolution camera. The renderer reuses that view between updates.
- **Performance** keeps the weathered glass, stained walls, prop shadows and projected window light. It approximates the roof reflection without rendering a second view.

The field of view is 68° vertically on foot. The Loadstar rests low while walking. Its gyroscope lifts under load and the gauge and five lamps indicate the load.

## Run locally

From the repository root, run `python3 -m http.server 8000` and open <http://localhost:8000> in a WebGL-capable browser. The game serves Three.js r187, artwork and models locally. Sound is synthesized with Web Audio. Three.js is distributed under its MIT license in `vendor/three/`.

Pushes to `feature/my-change` deploy the static game to GitHub Pages. The browser smoke test starts a new campaign on desktop and touch, checks pillar collisions, aisle clearance, graphics switching and the field puzzle, and captures representative locations.

### Checks

With Node.js 22.7 or later, run `node --test scripts/crossing.test.mjs` to check the scale and signal timing. For the WebGL and input checks, run the following from the repository root.

```sh
npm install --no-save playwright
npx playwright install chromium
node scripts/browser-smoke.mjs
```

Set `CHROMIUM_PATH` to use an existing Chromium executable. Browser captures go into `artifacts/`.

## Environment art credits

Poly Haven supplies the source photography and models under [CC0](https://polyhaven.com/license). The game serves optimized copies with the rest of the project.

- Surfaces use [Concrete Floor Damaged 01](https://polyhaven.com/a/concrete_floor_damaged_01), [Concrete Wall 006](https://polyhaven.com/a/concrete_wall_006), [Painted Concrete](https://polyhaven.com/a/painted_concrete), [Rusty Painted Metal](https://polyhaven.com/a/rusty_painted_metal) and [Factory Brick](https://polyhaven.com/a/factory_brick).
- Reception uses [Metal Office Desk](https://polyhaven.com/a/metal_office_desk), [Painted Wooden Bench](https://polyhaven.com/a/painted_wooden_bench), [Vintage Radio Transceiver](https://polyhaven.com/a/vintage_radio_transceiver) and [Hanging Industrial Lamp](https://polyhaven.com/a/hanging_industrial_lamp).
- Service equipment uses [Old Military Compressor](https://polyhaven.com/a/old_military_compressor), [Industrial Storage Cart](https://polyhaven.com/a/industrial_storage_cart), [Old Military Crate](https://polyhaven.com/a/old_military_crate) and [Steel Frame Shelves 01](https://polyhaven.com/a/steel_frame_shelves_01).
- The indoor reflections use [Abandoned Workshop](https://polyhaven.com/a/abandoned_workshop).

The two title illustrations were generated for Night Freight. If the platform image fails to load, the first campaign falls back to Sergej Majboroda’s on-location photograph DSC_0303 from [Freight Station](https://polyhaven.com/a/freight_station). The sky beyond the modelled rail yard uses the panorama from the same shoot. Track ballast uses colour and normal maps from [Gravel Stones](https://polyhaven.com/a/gravel_stones). Both sources are CC0.

The menus and enamel signs use Oswald and IBM Plex Sans, bundled under the [Oswald](assets/fonts/oswald-OFL.txt) and [IBM Plex](assets/fonts/ibm-plex-sans-OFL.txt) SIL Open Font Licenses.

Half-Life and its characters belong to Valve. This fan project is unaffiliated with Valve.
