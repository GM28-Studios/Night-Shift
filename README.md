# Slipstream • Night Shift v3.7

A keyboard-driven, four- and five-lane arcade racer with a configurable showroom, solo time trials and private parallel runs for up to four drivers. The highway, cars, decals, lighting and sound are generated locally. No game assets, branded UI or map data from other games are included.

## Quick start

Use a desktop browser with WebGL 2 and hardware acceleration. Use Node.js 22.12+ on the 22.x line, or Node.js 24, with npm. In the directory containing package.json run

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Pick a car in the gallery. Double-click to enter the bay. Drag the car view to orbit and scroll to zoom. Select a route, traffic density and session length, then click **Start solo**. Hold W during the countdown. The first vehicles are ahead of the start and will come into view as you gain speed.

Solo uses no signaling service. After package installation the local development server and the production preview can run without internet. The source index.html needs Vite. Opening it as a local file will prevent module loading.

## Download and replay

Use **Download Offline HTML** in the Garage header or Esc menu. Open the downloaded offline.html directly in Chrome. This solo build contains its own favicon, scripts, styles and license notices. It uses direct WebGL rendering, skips the cockpit mirror, and omits PeerJS, online music and bloom. Downloading creates a clean game file. Saved progress belongs to the browser and origin where you play.

The production build also generates dist/Slipstream.html with full features and a compressed copy of the solo game. The deployed site serves dist/offline.html directly. Keep build.js and offline-build.js at the repository root with vite.config.js.

Press **V** while driving to review up to eight seconds. Replay samples vehicle poses, steering, wheel travel, boost, backfire, AI traffic and visible peers up to 30 times per second. Drag the timeline, pause, select half speed or switch among chase, roadside, front and overhead cameras. **Screenshot** saves a PNG. **Export WebM** plays the clip from the beginning and records the canvas in real time. Use Finish clip to stop early. Video is silent and excludes the HTML controls. WebM requires browser support for canvas capture and MediaRecorder.

Solo replay and the Esc menu freeze the session clock. Party sessions keep running during both, including traffic and collisions. Press Esc or Return to regain control. The cockpit includes a sweeping tachometer, shift lights, gear, MPH and nitrous pressure. The digital mirror refreshes at about 15 Hz outside Performance mode.

## Graphics and Chromebook setup

Open the gear in the garage. The first visit selects Performance for up to four logical processors, up to 4 GB reported memory, or a reported Celeron, Intel UHD 600/605 or SwiftShader renderer. Other devices start in Auto. Browser privacy settings can limit detection. Preferences save under `shift-graphics` on this device.

| Preset | Render scale | Effects |
| --- | --- | --- |
| Performance | 0.7× | Direct framebuffer, 30 FPS cap, rain and reflection effects disabled, shorter draw distance |
| Auto | 0.65–1.5× | Adapts every two seconds during runs |
| Balanced | 1× | Medium bloom, reflections and route weather |
| Quality | Device scale up to 2× | Stronger bloom, denser rain and longer visibility |

**Test performance** measures five seconds of uncapped Balanced rendering on FDR with moving traffic and rain. It reports average FPS and the 95th percentile frame time. Smaller frame times are smoother. Choose Apply recommended to save the suggestion. Run it outside a party. The simulation awards no points or heat. Real frame rates depend on hardware.

Advanced settings adjust render scale, bloom, weather, 30/60/unlimited FPS, shake and volume. A manual scale switches Auto to fixed rendering. Quality uses native DPR up to 2× before manual changes. Only rendering and audio are local. The room shares the route, traffic seed, density and start timestamp.

## Controls

| Input | Action |
| --- | --- |
| W / Up | Accelerate |
| S / Down | Brake |
| A and D / Left and Right | Steer |
| Space | Reduce grip and slide |
| F | Flash high beams to request a lane change ahead |
| C | Cycle low chase, far chase, hood, bumper and cockpit |
| B | Bank the current chain |
| Shift | Nitrous, 4 seconds of boost followed by 18 seconds of recharge |
| N | Activate Midnight Protocol |
| T | Open or hide race chat. Enter sends and Esc dismisses the input |
| 1 / 2 / 3 | Send Ready, Nice pass or Bank now in the party |
| Tab (hold) | Look back, release to return |
| V | Open or close instant replay |
| L | Live steering controls |
| R (hold) | Reverse from a stop, up to the starting line |
| Esc | Open the run menu. Choose End run to finish solo, end a hosted session or leave as a guest. |
| Mouse drag / wheel | Orbit / zoom in the showroom |

The game targets desktop keyboards. It does not include touch pedals, gamepad controls or a pause screen. A session keeps time in the background. Switching tabs can throttle rendering and put you at a disadvantage.

## Huracán EVO

The EVO costs 4,200 coins. Owner Mode includes the EVO and all five upgrade stages. The EVO uses a 5.2 L naturally aspirated V10 with 631 hp and a 203 mph gameplay baseline. [Lamborghini’s EVO specifications](https://www.lamborghini.com/history/huracan-evo) describe the road car's suspended spoiler. Slipstream adds an arcade active wing.

Press **G** or click the ALA badge for a four-second low-drag request. **Shift** also requests low drag and uses nitrous when available. A straight run above 60 m/s (about 134 mph) activates it automatically. The wing flattens, reducing drag and raising the speed cap by up to 3.5%. Sharp steering or braking takes priority, pitching the blade up for stability or air braking. The wing angle travels with party motion packets and is captured in instant replay. Factory exhaust uses the high titanium outlets. Select a different exhaust or engine under Body to override the factory setup.

## Garage

- **Paint** offers eight quick colors, arbitrary RGB paint, four finishes and colored underglow.
- **Body** adjusts the carbon hood, splitter and canards, spoiler, window transmission, plate and banner. Plate text is limited to eight characters. The banner supports 22 characters and suggested phrases.
- **Wheels** adjusts rim style, caliper color, vertical body offset and camber. Tire centers compensate for camber.
- **Tune** offers five permanent stages per car and category. Each track costs 300, 700, 1,400, 2,500 and 4,200 coins in order. Engine & Turbo adds 3% maximum speed and 4.5% acceleration per stage. Suspension & Tires improves steering and grip. Transmission & Aero shortens shifts by 45 ms for each of the first three stages and 15 ms for each remaining stage and settles lateral motion faster at speed. Brakes adds larger rotors, multi-piston calipers, stronger high-speed deceleration and better fade resistance. Earlier saves begin with stock brakes.
- **Driver** selects a persona. The Surgeon smooths steering and allows 0.55 m near misses. Adrenaline Junkie adds an extra multiplier level per award. Night Owl multiplies Midnight rewards by another 1.25. Scroll down in Driver to choose one of twelve visor finishes, a helmet shell and accent color. All helmet finishes are free.
- **Paint → Headlights & DRLs** unlocks account-wide colors for 100–400 coins. Each car retains its own choice.

### Engines, exhaust and vinyl

Open Body for swaps, exhaust and clean glass. The exposed blower selects the supercharged V8 and adds a chrome intake, headers and spinning butterflies. Selecting another engine removes it. Factory settings restore the original engine and exhaust layout. A swap uses the donor engine sound and power and blends acceleration and top speed with the chassis. Exhaust selection changes tip geometry, resonance and pop cadence. Clean Glass hides the banner and keeps your text for later.

Paint offers center stripes, side flames, Japanese street graphics, a two-tone split and geometric camouflage. Select a decal color independently of body paint.

### Car gallery

Filter the 21-car roster by class or choose All Cars or Owned. Click a tile to inspect a rotating preview. Double-click it or press Enter Garage / Customize to move into the interactive bay. Click Gallery to return. The level and coins button opens Driver settings directly. Previewing a locked model is free. Buy it with the inspector button, then use Drive / Select to launch with the current route settings. Only the host starts a party run.

| Class | Cars | New unlocks in coins |
| --- | --- | --- |
| Street / Sport | M4 Competition, RS6 Avant, GR Supra, RX-7 Spirit R | Existing prices |
| JDM / Euro | GT-R NISMO, 911 GT3 RS, Skyline R34, Impreza 22B | Skyline 3,000 · 22B 2,400 |
| Muscle | Challenger Redeye, GT500, Camaro ZL1 1LE, Charger Widebody | Ford 4,100 · Chevrolet 3,700 · Charger 3,400 |
| Supercars | Huracán Performante, Corvette Z06, Huracán EVO, AMG GT Black Series, R8 | R8 7,900 |
| Hypercars | 918 Spyder, Huayra BC, P1, Agera RS | 11,800 · 13,700 · 14,500 · 15,900 respectively |

Special Tech appears on equipped Supercars and Hypercars. Accelerate from low speed to trigger the R8’s Quattro launch or the 918’s hybrid assist. Quattro also improves wet traction. The 918 and P1 wings and Huayra flaps deploy above 36 m/s, during boost or on a four-second G request. Braking adds air resistance and turning biases the Huayra flaps by side. Factory exhaust preserves the 918 deck outlets and Huayra center cluster. The 22B defaults to Rally gold rims. Speeds, acceleration, audio synthesis and aero behavior are gameplay approximations.

The Mazda RX-7 Spirit R costs 2,300 coins and features raised projector pods, a carbon wing and a high-revving rotary profile. The Mercedes-AMG GT Black Series costs 4,600 coins and has vertical grille slats, a vented carbon hood, twin wing planes and a flat-plane V8 profile. The first v3.6 or newer load retires the previous slot 8 inventory, parts and upgrades without transferring them to the Mazda or changing coin balances. Slot 9 remains the EVO.

Figures are game values. Speed shows the engine-adjusted cap before boost or active aero. The 0–60 time uses a dry standing start with current gearing and shift delays. Handling shows the suspension-adjusted grip coefficient. Braking is initial dry deceleration at 65 m/s. Open Tune to buy stages and return to the gallery to compare. The gallery renders one uncached thumbnail per frame using the existing WebGL context. Garage effects follow master volume.

To extend the roster, append an entry to src/cars/CarCatalog.js. Keep existing indices stable, choose an existing voice and set detail to a new key in the details table of src/cars/CarBuilder.js. That function receives one side of the shared body at a time. Prices, filters, stage tracks, owner access, thumbnails and multiplayer bounds follow the catalog.

### Driving controls

Open Settings or press **L** during a run. Sensitivity controls turn speed and response. Stiffness increases resistance and speeds up centering. Both settings range from 60% to 150%, default to 100% and persist locally. C switches camera. The Shift gauge drains over four seconds and turns amber while refilling over 18 seconds.

## Career and Midnight Protocol

Choose the BMW M4, Nissan GT-R or Toyota Supra for free. Body → License plate sets a single eight-character plate across all cars. On first load v3 imports the last selected v2 plate. Buy Nitrous under Driver for 100 coins at level one. Select a locked car to preview it and see its purchase button. Select a locked route to buy it in the studio. The host supplies route access during party sessions. Guests can join even if they have yet to buy that route.

Earn 3.5 XP every 100 m, 10 XP for a near miss and 1 XP per 200 points banked. Each XP pays half a coin. Each 500 XP advances one level and grants 200 more coins. Fractional credit carries over. Rewards save immediately to localStorage under `shift-career`. A crash clears the active scoring chain. Only garage purchases spend coins. Clearing browser data removes local progress. Use one active tab per profile.

Buy Midnight Protocol in Driver for 900 coins. Press N or click the circular button after GO for 30 seconds of neon lighting and 1.5× XP and coin earnings. The ring then counts down 90 seconds. Ending a run stops its effects. The recharge deadline persists across sessions.

Party crashes and leaving a timed party via End run each add one heat. At 3 heat the garage suspends party access. Choose Clear record for 400 coins or finish a full timed solo session with at least 1 km and zero traffic crashes. Endless runs cannot complete probation. Heat and currency are local game rules.

## Owner verification

In **Driver → Owner Panel**, choose **Reset Save / Back to Stock** and click again within eight seconds to confirm. This clears career progress, saved paint and parts, profile name and crew, then opens the stock BMW with only the three starter cars available. The owner credential and graphics preferences stay saved. Standard progression stays active across reloads until you choose **Owner Mode → Active**.

Tap **v3.7** five times and enter the owner PIN configured in `src/config.js`, or use the `owner` URL parameter with that PIN. The game removes this parameter and remembers activation for the tab session. In **Driver → Owner panel**, **Owner Mode** controls temporary full inventory, Stage 5 upgrades and testing tools. Turning it off restores earned progression. **Show [OWNER] Badge** independently controls the Garage, leaderboard, floating labels and new chat messages. Hiding the badge does not erase chat history. The host still processes priority claims.

**The published PIN is a developer shortcut anyone can use.** Treat badges as cosmetic. For private access set `ownerPin` to an empty string in `src/config.js` and rebuild. The original private Ed25519 credential still works via the footer. The game stores this credential in `shift-owner` on that browser. Clear it and close the tab to sign out. Never commit the private credential. The host checks signatures bound to the room, ID, name and requested plate. Active signed owners have the highest priority, followed by active PIN users, then standard players. Use trusted rooms. A modified client or host can misrepresent local data.

To rotate the private key, run the following in the project root with Node. Store the printed value privately, commit the changed public key file, then rebuild.

```sh
node -e "const c=require('node:crypto'),fs=require('node:fs'),k=c.generateKeyPairSync('ed25519');fs.writeFileSync('src/network/key.js','export const publicKey='+JSON.stringify(k.publicKey.export({format:'jwk'}).x));console.log(k.privateKey.export({format:'der',type:'pkcs8'}).toString('base64url'))"
```

The game saves the selected car, driver name and one setup per vehicle under the localStorage key `nightshift-v1`. Builds stay in the current browser and origin. If storage is unavailable the studio shows SESSION ONLY. Clearing that key restores defaults on reload.

## Plates and verification

Open **Body → License plate**. Enter up to eight characters including punctuation, symbols and numbers. Room comparisons use normalized uppercase text. Blank plates fall back to SHIFT. The host allocates one plate per player, preserving first claim at equal priority. Conflicts get a temporary suffix like SHIFT-2 on the car, leaderboard and nameplate. The original save is unchanged. Edit the plate or leave the room to release a claim. **1 OF 1 VERIFIED · ROOM** applies only to the active lobby.

### Optional Firebase registry

Leave `plateEndpoint` empty for normal offline and PeerJS use. To enable global reservations, set it in `src/config.js` to your Firebase Realtime Database HTTPS root URL without a trailing path or .json, then rebuild and deploy. Use a dedicated database with create-only rules such as these for a small trusted group.

```json
{
  "rules": {
    "plates": {
      "$plate": {
        ".read": true,
        ".write": "!data.exists() && newData.exists()",
        ".validate": "$plate.matches(/^[0-9a-f]{2,64}$/) && newData.isString() && newData.val().length === 36"
      }
    }
  }
}
```

Choose **Claim globally** to reserve the displayed plate. This explicit step prevents every keystroke from creating an irreversible reservation. The client reads the UTF-8 hex plate key under /plates and uses a [conditional Firebase PUT](https://firebase.google.com/docs/reference/rest/database) with If-Match null_etag for new entries. Success displays **1 OF 1 VERIFIED · GLOBAL**. Press the same button after reload to recheck. Failed connections leave room enforcement available. A taken reservation cannot receive global verification. Players can still drive under unverified names.

Reservations persist until deleted by a database administrator. Clearing browser data loses the local claim ID. This lightweight registry stores a readable random browser ID and supports one record per plate, without verified identities or protection against automated claims. Use authenticated server rules and rate limits for a public service. Keep admin credentials out of the browser.

## Tester profile

In the garage, open Settings and enter **QA123** in Tester Code, or launch with **?test=QA123**. The tester profile starts with 50,000 extra coins and every route. It saves purchases and progress separately and displays a cyan [TESTER] badge. Choose **Return to normal profile** in Settings to switch back. The code is a public gameplay preset and grants no Owner privileges.

## Radio

Choose **♫ Radio** in the Garage or on the highway. Load a full Spotify track, album or playlist link, a public SoundCloud track or set URL, or a YouTube video or playlist. The presets open [Lo-fi Beats](https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn) and [Synthwave Night Drive](https://open.spotify.com/playlist/0iAeUtwINlqfjwAyQ4ykur). The minus button collapses the dock without unloading the player. **Stop** removes it. Drag the Radio title bar to reposition the player. The browser remembers the position. Click outside, choose Resume Driving or press Escape to return to driving. Embedded sites can consume keystrokes while focused, so the game also reclaims focus after a player click during a run.

Media loads only on request, contacts the chosen provider and requires internet. Playback depends on provider permissions, sign-in and autoplay policy. You may need to press Play. YouTube may require the hosted HTTPS page for a valid referrer. Music stays local to the listener and uses the provider's volume control.

## Vehicle baselines

These are gameplay targets. Each car uses a simplified acceleration curve and six virtual shift bands. Stage 4 and 5 transmissions add seventh gear. Engine profiles are synthesized. Geometry and steering are stylized approximations. Trim, model year and optional equipment matter when comparing these numbers with road cars.

| Car | hp | Baseline mph | Profile and reference |
| --- | ---: | ---: | --- |
| BMW M4 Competition G82 | 503 | 180 | Balanced twin-turbo I6, [BMW USA](https://newsroom.bmwgroup.com/americas/the-new-2025-bmw-m4-coupe-and-m4-convertible/) |
| Nissan GT-R NISMO R35 | 600 | 191 | Strong launch, twin-turbo V6, [2015 test](https://www.caranddriver.com/reviews/a15109000/2015-nissan-gt-r-nismo-test-review/) |
| Lamborghini Huracán EVO | 631 | 203 | 5.2 L V10, active aero |
| Lamborghini Huracán Performante | 631 | 202 | Fast V10, [2018 test](https://www.caranddriver.com/reviews/a18665738/2018-lamborghini-huracan-performante-test-review/) |
| Porsche 911 GT3 RS 992 | 518 | 184 | High grip, flat-six, [Porsche USA](https://newsroom.porsche.com/en_US/2022/products/porsche-911-gt3-rs-world-premiere-29439.html) |
| Dodge Challenger SRT Hellcat Redeye | 797 | 203 | Loose rear, supercharged V8, [FCA US](https://www.prnewswire.com/news-releases/demon-possessed-2019-dodge-challenger-srt-hellcat-redeye-comes-to-life-300723221.html) |
| Audi RS6 Avant C8 | 591 | 190 | Twin-turbo V8 wagon · 2,100 coins |
| Toyota GR Supra A90 | 382 | 155 | B58 turbo I6 · starter |
| Chevrolet Corvette Z06 C8 | 670 | 195 | Flat-plane V8 · 3,500 coins |

### Road conditions and handling

Pick **Road condition** beside Route on any of the five highways. The host can also choose it in Party. Everyone in a room uses the same condition, even if their local graphics preset hides rain or reflections. Use v3.7 on every device in the party.

| Condition | Run XP and coins | Handling |
| --- | --- | --- |
| Dry / Clear | 1.0× | Full tire grip and braking |
| Damp / Overcast | 1.2× | Light mist, reduced grip and 92% braking |
| Wet / Rain | 1.4× | Rain, wet pavement, longer slides and 78% braking |

Condition bonuses apply once to distance, close passes, banked points and shared bonuses. Flow and Midnight bonuses can stack with the condition. The 200-coin level award stays fixed. The benchmark always runs a wet FDR sample.

Keyboard steering ramps in exponentially. Stock lateral speed is 25% higher than in the initial v3.1 tune. Sensitivity eases down from 100 to 160 mph and caps at an 8% reduction. The stock BMW reaches 95% of its dry full-lock lateral speed in about 0.13–0.15 seconds, depending on driver persona. Each suspension stage adds 1.8% to the lateral speed cap, improves tire response by 4.5% and recovers 11% of the surface grip deficit. Let go earlier on wet pavement to allow for sideways momentum.

### Routes

Shuto Expressway places warm and cool gantries against a twilight skyline. I-110 uses warm lamps, palm trees and sunset haze. FDR Drive follows the waterfront beneath steel trusses. These are fictional endless roads with sweeping curves, mild banking and closed construction exits with repeating procedural scenery. The locations inspire the scenery, with no attempt at geographic navigation. The four-lane A9 costs 1,400 coins and runs through pines and turbines. Bay Bridge costs 2,000 coins and features suspension spans and a coastal rock face.

## Scoring

Passing traffic above 27 m/s earns a near miss within 0.45 m of side clearance, or 0.55 m with the Surgeon. Ordinary passes and sustained speed alone give no callout or combo. Draft within 9 m of the bumper and 0.8 m of its centerline continuously for at least 1.5 seconds, then pull out and overtake within 2.5 seconds. The HUD shows at most two stunt cards and holds up to three pending cards. Crashing clears the queue.

Each event refills the five-second ring. The multiplier caps at 99×. Press B to bank early, or allow the timer to expire. Ending a session banks the remaining chain. Collision with traffic costs the live chain and most of your speed, with 2.4 seconds of recovery. Previously banked points remain. Barriers scrub speed. The live board sorts everyone by banked plus unbanked points. Crashing can change your rank immediately.

The bottom lane bars light up for nine seconds after crossing a lane at 15 m/s or faster. One or two lanes give 1× Flow, three give 1.25×, four give 1.5× and five give 1.75×. Full Sweep triggers at four lanes on A9 and five elsewhere. Flow increases stunt points before banking, so converted XP and coins carry the bonus once. It also scales near-miss and distance rewards. Crashes clear coverage.

| Callout tier | Conditions and base points |
| --- | --- |
| Common | Drafting 250, near miss 500 |
| Uncommon | Three lane changes in 1.5 seconds with a nearby tight pass 750, brake within 0.4 seconds of impact and escape 800, flash and pass displaced fast-lane traffic 900, thread opposite tight passes within 0.18 seconds 1,000 |
| Rare | Three distinct near misses in 2.5 seconds 2,000, thread moving traffic at 45 m/s or faster 2,400, pass within 10 cm at 160+ mph 2,800, hold 170+ mph and 10× for 10 seconds with a tight pass at least every 3 seconds 5,000 |

Cooldowns in seconds are 4 for Thread the Needle and Late Braker, 5 for Drafting, 6 for High Beam Bully, 7 for Lane Splitter, 8 for Pixel Perfect, 10 for Triple Threat, 12 for Ghost Cut and 25 for Apex Predator. They continue through banking and crashes.

## Crew Partners and party modes

Open Party → Crew Partners or use Driver → Crew Partners. Enter a 3–4 letter tag, name and color. Save locally or select Join beside another connected driver's crew. Membership is a shared visual identity. Anyone can adopt matching details.

Free-for-all ranks individual session points. Team Co-Op adds all live multipliers when scoring a new stunt. A 4× and a 6× streak give a 10× team combo. Banking while a teammate has a live chain grants each connected driver another 10% of the bank, rounded up. Shared credits enter banked totals directly and generate no further bonuses. The team header sums current individual totals. Standings reset each run. Chat and standings stay within the room.

## Party showroom

With two to four drivers connected, the Garage parks each customized car on a separate pad with crew, visible owner badge, driver name and assigned plate. The host occupies a central spot. Close the lobby panel to inspect your own car again. Saved changes trigger updates immediately, with a 30-second refresh for idle builds. Use v3.7 across the room.

## Host and join

1. Everyone opens the same deployed version. The host clicks **Party**, chooses a driver name, then clicks **Create party**.
2. Share the four-character room code privately or use **Copy invite**. Friends can open the invite, confirm their name and click **Join party**. They can also enter the code manually in Party.
3. Check the crew list. The host counts toward the four seats. Close the dialog to customize cars. The host chooses route, traffic and 1, 2, 3, 5, 10 or 15 minutes or Endless.
4. The host clicks **Start party** once all drivers are connected. Everyone gets a countdown. Free-for-All uses non-colliding ghosts. Team Co-Op starts each teammate in a separate lane. The host resolves overlapping car bounds and sends both drivers opposite impulses. Side contact pushes cars apart and a rear tap transfers speed to the leader. Contact sparks carry no direct crash penalty. A push into traffic can still cause a crash. F requests are relayed to the room and affect the same traffic row.
5. Timed runs finish automatically. The host can end the session with Esc → End run and select **Return to garage** after the podium. Use **Leave party** in the lobby to return to solo.

PeerJS uses its public signaling service for connection setup. No application server is deployed to Pages. After connection the host distributes telemetry and events over reliable WebRTC data channels. Drivers share their name, crew, customization, plate, status and score. Motion packets carry road distance, lateral offset, speed, yaw, roll, pitch, brakes and high beams up to about 20 times per second. Ghosts use the same curve and bank as the highway. Brief speed prediction and smoothing absorb jitter. Stale ghosts disappear after 1.6 seconds. Teammates use separate contact checks and only AI traffic awards passing stunts. The renderer limits range, skips extra point lights and cabin detail, and frees ghost resources on departure or return to the Garage. The room code is an invitation, with optional owner verification. Use trusted participants. The host must stay connected. There is no host migration, persistent leaderboard or server-side score validation.

The shared start timestamp uses a round-trip clock estimate. Traffic is sampled from a seed, row, lane pair and elapsed time, independently of each driver's distance. Rows translate at 23 m/s. Adjacent lane pairs bound lane changes. Flash orders are timestamped by the host. Latency and background tabs can temporarily affect synchronization. The live board refreshes five times per second. Give final scores a moment to reach the host.

If a room fails, check that it is still in the garage and has a free seat. Try a fresh room if a code is in use. Restrictive networks may block WebRTC. No dedicated TURN relay is provisioned. Copying an invite requires clipboard access on a secure origin. A local development URL may be unreachable from another device. Use the deployed HTTPS URL for remote play.

## Build and test

```sh
npm test
npm run build
npm run preview
```

The Node test suite covers steering response, grip, weather bonuses, popup limits, stunt cooldowns, drivetrain limits, mesh bounds, normals and disposal, seeded traffic, lane requests, crash recovery, scoring and pool capacity. The build writes a static site to dist. Production dependencies are bundled into the game. Three.js and its postprocessing stack can trigger Vite's large-chunk advisory. The npm override selects the WebAssembly distribution of Rollup for environments that block native Rollup extensions.

Before releasing a change, test the preview in a fresh profile. Switch all 21 cars, change a plate, reload, then run all five routes. Confirm audio starts after a click, C changes views, F produces a flash and B banks a live combo. Test a full room across the networks you plan to use. Check the fifth join is rejected and host exit returns guests to solo.

## GitHub Pages

1. Create an empty GitHub repository. Put the contents of this folder at the repository root, including the hidden .github directory and package-lock.json.
2. In repository **Settings → Pages → Build and deployment**, choose **GitHub Actions**. Allow Actions to run for this repository.
3. If starting from an extracted folder, initialize Git and push to your empty repository. Set REPO_URL to the clone URL you copied from GitHub. The commands below use Bash or Git Bash.

```sh
git init -b main
git add .
git commit -m "Publish Slipstream Night Shift"
read -r -p "GitHub repository clone URL? " REPO_URL
git remote add origin "$REPO_URL"
git push -u origin main
```

4. Open the **Actions** tab and inspect **Deploy Slipstream**. It installs the lockfile, runs tests, builds and uploads dist, then deploys to the github-pages environment. Follow the deployment URL. Subsequent pushes to main repeat the workflow. Use Run workflow to retry after changing Pages settings.

Vite uses a relative base so project subpaths work. Keep generated assets together. Do not commit node_modules or dist. If the root page is blank, check that the deployed artifact came from dist, that the asset requests return JavaScript and that WebGL 2 is available.

## Source guide

| File | Responsibility |
| --- | --- |
| index.html, style.css | Page, studio panels, race overlays and dialogs |
| src/ui/Settings.js | Device detection, presets and benchmark analysis |
| src/network/Session.js | Live ranks, team scoring, crew profiles and chat |
| src/world/Curve.js | Shared road and traffic curvature |
| src/main.js | Render loop, lighting, scene lifetime, camera transitions, keyboard and session flow |
| src/cars/CarBuilder.js | Local geometry, material batching, decals, wheels, cockpit and cleanup |
| src/network/PartyManager.js | Peer lifecycle, room limits, clock estimate, host relay |
| src/physics/VehiclePhysics.js | Roster, longitudinal and lateral motion, crash checks |
| src/world/HighwayGenerator.js | Showroom, tiled highway, wet highlights, weather and skyline |
| src/traffic/TrafficManager.js | Deterministic traffic samples, pooled meshes, passes and signals |
| src/scoring/ComboSystem.js | Multiplier, chain, timeout, awards and banking |
| src/audio/SoundEngine.js | Oscillators, filtered noise, shift pops, flutter and pass-bys |
| src/ui/HUD.js | Studio inputs, saved builds, crew, telemetry and feedback |
| src/config.js | Optional database root and session PIN |
| src/cars/Ghosts.js | Remote car lifetime, fading and floating labels |
| src/network/Motion.js | Cosmetic validation, pose sampling and smoothing |
| src/network/PlateRegistry.js | Host allocation and optional Firebase reservations |
| src/ui/Radio.js | Supported music links and embed controls |
| tests/*.test.js | Node regression suite |
| public/THIRD_PARTY.txt | Bundled dependency notices |

Coordinates use right-handed Y-up space. Forward is negative Z. The player stays near Z = 0 while the road and traffic move relative to cumulative distance. A mirrored car under a translucent floor creates the showroom reflection. Asphalt uses procedural roughness, local lights and textured additive highlights. Shared resources live as long as their pool or scene. Swapping cars detaches the mirror and disposes the original resources once. Highway scenery is released on garage return.

Slipstream is an independent arcade project. The vehicle and location names identify its inspirations. No affiliation or endorsement is implied.
