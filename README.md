# Half-Life 2: Remake

An unofficial, two-chapter Half-Life 2 fan campaign built for the browser. Play as Gordon Freeman in City 17. A Combine train carrying twenty-three prisoners is approaching Canal Junction. Alyx can get you onto the line, but Barney needs to know which wagon to uncouple.

[Play the campaign on GitHub Pages](https://zcvrdm77fr-dotcom.github.io/hl2remake/)

![Skylight reflected on the arrivals floor, with the ticket kiosk on the right](docs/entry.webp)

## Last Crossing

The station clock reads 07.12. Somewhere on the freight line, a clerk has changed a head count in pencil. The correction matters when the last wagon reaches the points.

Follow the window light to the ticket office. The illuminated gate reader shows when the pass is ready. In the lower halls, the screens keep their last message so you can check which records you copied.

## From the station to the canals

At City 17 station, find the transit pass on the ticket desk underneath the clock. A City Scanner circles the concourse. Step behind cover or pulse the suit while it focuses to interrupt its photograph. Beyond the checkpoint, a cable runs from a blue Combine field to an orange power cell. Use the gravity gun to pull it free. The gravity gun can lift the power cell, freight cases and steel drums. The needle rises with the load. Heavy cases travel a shorter distance, and you can jump onto a case and use it as a step.

A headcrab folds its legs under its shell before it leaps. It commits to the direction it was facing. Dodge sideways or aim the empty gravity gun at it in midair and click to knock it back. Concrete sheds dust when the crowbar hits it, metal rings, and freight cases splinter. The pistol slide stays back after the last round.

The orange phone by the west windows connects to Barney. Answering links the confiscation lab speaker to your suit and gives you a way to draw the zombie away while you restart the freight lift. Carry the spare coil from the workbench to the switchboard by the lift door. The flywheel starts turning when the lift has power.

Downstairs, recover the fuse, restart the canal pumps and reach the service tram. Watch the settling tank empty through the grating. Closing the hand valve takes the pressure off the main and raises the sluice. You can leave as soon as the track opens. To intercept the prisoner transport, find the transfer order at the lift shaft and the wagon list at the west freight desk. Send both from the dispatch terminal before boarding. From the cab, you can see whether the last wagon stops at the tunnel mouth.

## Olli’s night trolley

![The Kallio scale between the striped drums in the goods yard](docs/freight.webp)

Olli is stuck in the flood cut. His route is optional and independent of the prisoner train.

1. Find a striped steel drum in the goods yard. Pull it onto the round scale beneath the **Kallio** sign and drop it. Give the scale a moment to turn green. The points latch and the pump room steam shuts off. You can pick the drum up again.
2. Board the tram. Press **E** or tap **Bell** once when the first white lamp comes on and once at the second. A green lens confirms each ring. Watch the left side of the junction.

The latch survives a reload. If you miss a signal, the tram keeps moving and the wagon still follows your dispatch decision.

![The service tram and illuminated dispatch cabinets on the canal platform](docs/platform.webp)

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
| Pull or launch with gravity gun, swing crowbar or fire pistol | Left mouse or F |
| Equip crowbar / 9 mm pistol / gravity gun | 1 / 2 / 3 |
| Locate the objective and briefly stun nearby creatures | Q |
| Toggle suit light | L |
| Pause and read the radio log | Esc |

On a touchscreen, use the left pad to move and swipe the scene to aim. Push the pad to the edge to sprint. Hold **Crouch** during a sprint to slide under a rising gate. **Swap** cycles available weapons. **Pull** picks up the object under the crosshair and becomes **Launch** while holding it. The pistol is in the goods yard.

The game saves in this browser at the generator, freight lift, fuse locker and tram platform. Choose **Continue** to resume or **Start a new campaign** to return to the station.

## Graphics

Open **Graphics** in the pause menu. The browser remembers the setting.

- **Auto** starts with contact shadows, light shafts and bloom on supported desktops. It drops the reflected view first as resolution falls, then the remaining screen effects. Touchscreens start on the lighter path.
- **High** keeps the effects enabled when floating-point render targets are available. Wet patches in arrivals and freight reflect the room from a second, low-resolution camera. The renderer reuses that view between updates.
- **Performance** keeps the weathered glass, stained walls, prop shadows and projected window light. It approximates the roof reflection without rendering a second view.

The field of view is 68° vertically on foot. The instrument rests low while walking and rises to show the gauge under load.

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

The menu uses Sergej Majboroda’s on-location photograph DSC_0303 from [Freight Station](https://polyhaven.com/a/freight_station). The sky beyond the modelled rail yard uses the panorama from the same shoot. Track ballast uses colour and normal maps from [Gravel Stones](https://polyhaven.com/a/gravel_stones). Both sources are CC0.

Half-Life and its characters belong to Valve. This fan project is unaffiliated with Valve.
