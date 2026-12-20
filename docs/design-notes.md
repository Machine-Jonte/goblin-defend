# Obstacle coverage

## Agreed tower roles and sending balance

Replace Classic and Attack with one primary role per tower:
Damage: Watchtower, Crossbow, Poison Tower, Sniper, Executioner, Prism.
Splash: Siege Tower, Chain Lightning, Cannon, Flame, Earthquake.
Control: Frost Keep, Curse. Support: War Drum, Power Totem.
Economy: Gold Mine. These are browsing categories, not changes to tower
models, effects, upgrade levels or combat.

Sending prices are fixed on every send, never exponential. All twelve
units are available when the shared 60-second building period ends:
Ghoul 10/+1; Runner 100/+10; Slime Swarm 200/+20; Orc 350/+35;
Skeleton 600/+60; Imp 1000/+100; Wraith 1600/+160;
Forest Troll 2500/+250; Stone Golem 4000/+400;
Necromancer 6000/+600; Death Knight 8000/+600; Ghoul Lord 10000/+700.
Only the exceptionally strong Death Knight and Ghoul Lord give less than
10% income. Each send goes to every living rival, never the sender.
Income still pays every 10 seconds; there is no new turn-based income.
Every creature, tower, projectile and prop is a low-poly model made for
this game in Blender, loaded from the gd2-*.glb Assets (one file per
creature with Walk/Idle/Death, gd2-towers-2.glb with a node and a
"<type>|Fire" clip per tower type, gd2-props.glb). Towers turn to aim, so
every part of a model has to sit on its frame from all sides: the
catapult's arm rests inside the frame and its stop beam stands on braces
(gd2-towers.glb is the older copy, from before that fix). The earlier third-party
models and their credits are gone; no large media is embedded.

## Meadow and light

Around the board is a light-grass meadow with gentle hills that start
past the walls and the lane, then trees, rocks, bushes, flowers and a
few farm props from gd2-scenery.glb (one node per kind, each drawn as
one InstancedMesh, seeded so every player sees the same layout). Nothing
is placed on the board or the lane. One warm directional sun casts the
only shadows (PCF soft), with a hemisphere fill and a cool rim light, under
Neutral tone mapping. The shadow frustum is fitted to the board and its
near surroundings. Phones with 4 cores or fewer, or 3 GB of memory or less, start on a
1024 shadow map (2048 otherwise). Any device that keeps dropping frames during
play switches to that tier and caps the pixel ratio at 1.5.

## Coverage rules

New-game creators choose 0-25% in 1% steps; the default is 10%, close to
the previous 14-20 rocks. Percentages refer to the entire 11 by 15 map
(165 cells), rounded to the nearest whole rock: 0% = 0, 10% = 17,
25% = 41. Practice keeps the 10% default.

The 25% ceiling is deliberately conservative: at least 124 cells remain
open for routing and tower building. The first and last rows (22 cells)
are never obstacle candidates, protecting both gates. Every proposed
rock is rejected if it blocks spawn-to-goal travel or disconnects any
remaining open cell from the goal. Safety takes priority over reaching
the requested count if a layout exhausts its valid candidates.

Only the host generates rocks, using a seeded shuffle and the selected
ratio. Lobby state broadcasts the coverage, seed and exact sorted cell
list to every player. Human, bot and spectator maps consume that same
list; clients never independently randomize obstacles. Host handoff and
another round retain the selected coverage, with a new seed each round.

## Compact game bar

Menu, the four portraits and the setup/live timer share one fixed row.
At 320px the header measures 93px, freeing 76px compared with the earlier
stacked header. Maps remains inside Menu, hidden initially and rivals only.
Stats is inside Menu on phones. At widths of 1000px and above, Build/Send
is on the left and Stats starts visible on the right with Hide/Show Stats
controls. The desktop header is 77px high; the board fills the remaining
space between the sidebars, and hiding Stats releases its reserved space.
The island terrain shares vertices at its radial join and uses continuous
heights and normals, avoiding a hard lighting line across the clearing.
Portrait nodes are retained through income/snapshot updates. Exit still
requires confirmation; Cancel stays in the current game.

## Defensive balance

All sixteen existing towers/buildings now have five levels. Base costs
and base strength are unchanged. The original four towers retain their
original first/second upgrade prices, with stronger upgraded stats;
two additional high-investment tiers extend them into late-game defense.
The twelve newer buildings gain role-specific upgrade paths. No new
tower type, model, sending cost, creature HP, armor, income interval,
setup time or timed availability change is introduced.

Crossbow and Sniper specialize in powerful single targets. Siege,
Cannon, Chain Lightning and Flame improve group damage. Poison upgrades
improve its strongest non-stacking damage-over-time effect; Prism improves
sustained targeting. Executioner improves finish damage. Frost and Curse
improve control/team damage, and Earthquake improves damage/radius without
permanent stun (maximum 0.65s per 2.5s attack). Watchtower remains the cheap
starter and a weaker late-game specialist than Sniper.

The strongest nearby War Drum/Power Totem wins, never stacking copies;
their final bonuses are 50% speed and 60% damage. Mine upgrade income is
applied as a delta, not added repeatedly. Mine tiers cost 120, then
240/600/1500/3600, yielding 8/24/64/164/404 total income respectively.
Each incremental mine investment returns about 6.67% ongoing income,
less than most sends' 10%, trading pressure for safe economy. No resale.

Research actually read: AutoAttackGames' official Legion TD 2 gameplay
guide on Steam (updated 2021), and Tower Wars' official Steam store page.
https://steamcommunity.com/sharedfiles/filedetails/?id=1793195628
https://store.steampowered.com/app/214360/Tower_Wars/
Adapted defensive gold value, specialist counters, synergistic upgrades
and economy-versus-pressure choices. Did not copy art/branding, numerical
formulas, Legion's rounds/mythium/workers, or claim to playtest those games.

Reproduce with: node tests/combat-balance.cjs
The test loads the shipped Field and tower/creature definitions, uses
10% obstacles and deterministic seeds 19/37/73, builds legal mazes with
the same center-prioritized placement policy, spends leftover gold on
base towers, and steps real combat at 30Hz until every creature resolves.
Send times include the existing HP growth, so the late Ghoul Lord has
160,000 HP at 480s, not just its listed base HP.

Representative results on all three seeds:
- 200 send budget, Slime Swarm at 80s: 180 gold of base Siege leaks 1-2;
  one level-2 Siege plus a base Siege (200 total) kills all four.
- 600 send budget, Skeleton at 160s: 600 of base Crossbows leaks;
  three level-3 Crossbows plus a base Crossbow (600 total) stop it.
- 10,000 send budget, Ghoul Lord at 480s: about 9,900-9,990 in base
  Snipers plus base Frost/Drum/Totem removes only 20-24% HP and leaks;
  three level-5 Snipers, two base Snipers and the same support (9,990)
  kill it. Better towers/upgrades are required, not cheap basic spam.

The suite also demonstrates affordable counters for every other sending
creature, tests all sixteen actual upgrade paths/affordability, fixed
repeat-send prices and income, setup locking, no automatic waves, mine
accounting, non-stacking auras and deterministic full-snapshot replay.
These are reproducible representative scenarios, not a guarantee against
every possible maze or coordinated multi-player burst.

Two-player browser checks used real hosted-game selection/join and
broadcasts: host Ghoul cost 50/+5, guest Runner cost 100/+10, rival-only
arrivals, identical obstacles and tower definitions, upgraded Poison
Tower level reflected on the other player's snapshot. Setup was checked
locked first, then advanced only in the scratch preview for send testing.
320px/390px dark/1280px screenshots checked compact bar, Maps, Stats,
upgrade current/next stats, exit Cancel, and stable loaded portraits over
an actual income tick. Large models and portraits remain in Assets.

## Aiming towers, light and sea (view only)

Watch, archer and sniper turn their bow on a pivot; cannon and catapult turn
whole. The own field passes the simulation's real shot bearing to `fired`, so
the weapon snaps onto it (0.18 s) and the bolt leaves the way it points;
between shots it follows the creep the simulation would pick (re-run every
0.15 s; rivals' fields have no bearing and use only this). Idle towers face
the creep about to enter range. Nothing in the simulation, events or the vfx
tuples changed.

Light is a small lift (hemi 0.5, sun 2.75, fill 0.33, exposure 1.15). The sea
gets moving swells (normals and a faint tint in the fragment shader) and foam
rings that breathe against the cliffs, both on high quality only: low quality
keeps the static sea, and a step down to low freezes the waves.

## Combat Performance

Rigid opaque tower/creature parts sharing geometry and material now use
reusable instance buffers for the color pass. Skinned creatures and
transparent parts keep their individual draws. Original model hierarchies
and animation mixers remain intact; originals still supply shadow bakes.
Health-bar/contact-shadow transforms reuse scratch objects.

Simulation and throttled HUD updates continue every animation frame.
Model synchronization and animation run only when a GPU fence permits a
new draw, using accumulated elapsed time. Draw submissions run in a
background task, with a short input quiet window so Start and controls
can handle their events before the next expensive submission. Startup
warms the instance shader paths as well as the individual models.

Measured with 4x CPU throttling and software WebGL, one arena, 24 mixed
arrivals and a grid of legal Watchtowers (obstacles vary between runs):
- Phone simulation/HUD frame mean: about 4.1 ms before, 1.0 ms after.
  Dynamic draw calls: 105 before, 58 after. Start click: 767 ms before,
  130 ms after. First completed frame: 718 ms after.
- Desktop at an actual 1280x800 canvas: frame mean 7.2 ms before,
  1.7 ms after; draw calls 134 before, 65 after. Start click 245 ms,
  first completed frame 1351 ms. Real Menu/Maps/Exit/Cancel clicks during
  rendering measured 54-381 ms, versus 1687-2207 ms before.
- Actual completed combat submissions remain about 11/sec phone and
  6/sec desktop in software WebGL; there is no reliable draw-rate gain.
  These are not the preview's whole-session animation-frame rate.
  Two simultaneously software-rendered players compete for CPU and had
  slower clicks, up to about one second. No claim of real-device 60 fps.

Two-player preview exercised hosted-game selection, setup send locking,
real board building and mutual sends, rival-only Maps, phone Stats and
desktop hide/show Stats, and Exit cancellation retaining phase "play".
Portal entries/exits and completed death releases were observed, with no
GL errors. Scratch combat fixtures raised lives and advanced setup only
in the preview; shipped gameplay, prices, income and setup were not changed.
Workshop/campfire/title/portraits remain Asset-backed. Existing adaptive
low-quality resolution can still look softer under sustained GPU load.

Regression checks: node tests/render-performance.cjs and
node tests/combat-balance.cjs.

## Display-ready scenery cache

The remaining full-screen scenery pass sampled half-float colour and depth,
tone-mapped every pixel and wrote gl_FragDepth on every combat submission.
It now performs that conversion only when scenery, camera, buildings or
shadows invalidate the cache. A display-ready RGBA8 target retains the
converted colour and matching depth/stencil; WebGL2 blits both directly
before the unchanged actor/effects draw. Canvas stencil is enabled so the
formats match, with 24/32-bit depth selected from the actual canvas.
The extra target costs approximately eight bytes per drawing-buffer pixel.

Adaptive resolution reduction is removed: the existing starting pixel ratio
of min(devicePixelRatio, 1.25) stays fixed throughout combat. This is not
full device resolution on a 2x phone, but no longer drops to 1x under load.
Decorative water can still freeze on the existing low-quality tier.
No Asset, title sprite, model, effect, gameplay rule or control was changed.

Paired rendering isolation in Chromium software WebGL, 4x CPU throttling:
one visible arena and a bot, legal Watchtower grid and 24 mixed
Ghoul/Skeleton/Slime/Orc arrivals. Simulation/poses were frozen after
2.5 seconds solely in the scratch preview to compare the same geometry.
Both old shader-copy and new buffer-copy paths used the same 1.25 ratio,
low-quality scenery and four-second sample in the same running page:
- 390x844 phone, 487x1055 drawing buffer: old 50 draws / 4.0045s
  (12.49/s), new 58 / 4.0566s (14.30/s), about 15% more submissions.
  Fence-observed GPU cost averaged 78.64ms old, 68.70ms new.
- 1280x800 desktop, 1600x1000 buffer: old 24 / 4.0049s (5.99/s),
  new 32 / 4.0141s (7.97/s), about 33% more submissions.
  Fence-observed GPU cost averaged 157.93ms old, 134.19ms new.
- Desktop isolation without actors: 73 / 4.0271s; without the
  scenery copy: 48 / 4.0752s. Both actor shading and full-size buffer
  bandwidth remain material software-rendering costs.
These counts are actual submitted GPU draws with at most one outstanding
fence, not the preview's whole-session animation-frame rate.

Unfrozen single-phone combat measured 94 submissions / 8.0632s (11.66/s),
simulation/HUD mean 1.00ms, submission mean 8.40ms, Start click 127ms,
first fence completion 765ms and Menu/Maps/Exit/Cancel clicks 48-266ms.
The fresh before-change run was 84 / 8.0822s (10.39/s), simulation/HUD
1.24ms, submission 11.99ms, Start 152ms and first completion 778ms.
Random obstacles and active creature counts differed between those runs;
use the paired frozen comparison above for rendering improvement claims.

Final two-player check, both software-rendered and CPU-throttled on the
same machine: actual setup locked sends, identical obstacles, pointer
building, mutual sends, rival-only Maps, phone Stats, desktop hide/show,
Exit Cancel retaining play, 320px dark layout without overflow. It counted
35 portal entries, 33 exits and two completed deaths, zero incomplete
death releases, zero GL errors. Workshop/campfire and the 1600x260 title
Asset loaded; phone/desktop screenshots retained the forest island,
red/blue portal lighting, towers and creature bodies.
Two simultaneous arenas still competed for CPU: phone 44 / 10.1951s,
desktop 42 / 10.1433s. Start click was 120ms. Pointer-release to next
animation frame was 0.9-60.3ms for controls, including Start 36.8ms;
complete Playwright clicks, which include dispatch/actionability and
software contention, took 103-1049ms during combat. The two-player
first-fence timestamp probe did not produce a valid sample; the
single-player first-completion measurement above did.
No claim of real-phone 60fps. Try a busy match on two actual phones and
compare moving creatures and Menu/Cancel response after sustained combat.

Both regression suites and appfold build passed. Rendering tests now
cover display/depth copying, refresh-only conversion, framebuffer restore,
cache invalidation and the absence of adaptive resolution reduction.

## Missing Arena And Portrait Loading

The supplied cyan screenshot shows the page background where the arena
should be. The display-cache optimization previously assumed that a native
combined colour/depth copy into the browser framebuffer was always valid.
WebGL requires matching depth/stencil formats and compatible sample counts;
a rejected copy can leave the transparent canvas over that cyan background
without a JavaScript exception. The supplied device's actual framebuffer
format is not available from its screenshot, so its specific driver cannot
be identified from the absence of logged app errors.

The renderer now checks both attachments, sample count and framebuffer
completeness once per new target, and checks the first copy's GL result.
Incompatible or rejected copies use the existing colour/depth reconstruction
shader in the SAME frame, retaining full scenery and actor occlusion.
Compatible devices retain the optimized steady-state native copy.
Context restoration/replacement drops invalid targets and fences and
recreates the cache. Do not dispose old targets AFTER context restoration:
their handles no longer belong to that context. First required arena draws
use user-visible scheduler priority; steady combat remains background work.

All player portraits (lobby, top bar, results) use one Asset-backed decoded
image cache. A fixed-size, team-coloured silhouette appears while resolving
or decoding the portrait, and remains on Asset or image-decode failure.
Images are hidden until successfully decoded. Lobby updates retain existing
portrait nodes; successfully loaded Assets are not requested again.
Existing 900px fantasy portraits and the 1600x260 title Asset are unchanged,
as are workshop/campfire images, gameplay, arena/effects and control layout.

Concrete browser checks, Chromium software WebGL with 4x CPU throttling:
- Two connected players plus one bot: held blue/teal Asset responses during
  joining, then released them; injected corrupt red image bytes and rejected
  gold Asset request while adding/removing a fourth seat. All lobby boxes
  stayed 36x36, no visible broken image, successes decoded to 900px, failures
  remained placeholders. One request per source and retained blue DOM node
  across lobby rebuilds. Top-bar and results copies also passed.
- Three-player setup and combat at 390x844 and 1280x800: screenshots and
  nine canvas pixel samples showed full board, forest island, red/blue
  portals and actors. Real incompatible depth texture attachment forced the
  fallback: nine distinct pixel colours and GL error 0, no absent arena.
- Actual pointer building, setup sends locked, identical obstacles, both
  humans sending to opponents, rival-only Maps, phone Stats, desktop Stats
  hide/show, Exit cancellation retaining play, and 320px dark layout with
  no horizontal document overflow.
- Effect observations across two arenas: 48 entries, 29 exits and 11
  completed death releases, zero incomplete deaths, GL error 0. These
  counts include resets of scratch combat fields; they are not a claim
  that every injected arrival reached the exit.
- Final context-loss/restoration test after cleanup correction: rebuilt
  targets, eight distinct canvas colours, native copy true, GL error 0,
  three correctly decoded portraits. Phone/desktop board screenshots,
  sending, Maps and Exit Cancel worked. No app errors or invalid-operation
  warnings; preview-only shader-extension/readPixels warnings remain.

Single-arena timing (one host and bot, 4x CPU/software WebGL): Start complete
Playwright click 130ms; actual Start pointerdown to first render submission
135.4ms and fence-observed completion 731.9ms. During combat, pointerup to
next animation frame for Menu/Maps/Exit/Cancel was 3.8-12.6ms. Complete
Playwright clicks took 51-621ms, including browser actionability/dispatch.
Live Watchtower-grid/24 mixed-creature scratch samples:
- Phone: 75 submissions / 8.0091s = 9.36/s, simulation/HUD 1.23ms,
  submission 11.86ms, 63 actor draw calls.
- Desktop: 30 / 8.045s = 3.73/s, simulation/HUD 2.02ms,
  submission 15.25ms, 65 actor draw calls.
These active scenes differ over time and from prior random-obstacle runs;
they do not establish a regression or a speedup against those runs.

Same frozen scene/poses, low tier, ratio 1.25, paired in one running page:
- 390x844: shader fallback 34 / 4.0216s = 8.45/s; native
  39 / 4.0608s = 9.60/s, about 14% more submissions.
- 1280x800: shader fallback 21 / 4.0092s = 5.24/s; native
  27 / 4.1776s = 6.46/s, about 23% more submissions.
Two simultaneously active software-rendered arenas competed heavily:
23 / 8.0885s phone and 23 / 8.0044s desktop; full control clicks
499-1386ms. The attempted hidden-menu isolation was not reliable because
game state broadcasts can reveal the arena again; use the single-arena
measurements for isolated rendering, not those two-page samples.

Remaining limits: software combat is not 60fps. The existing fixed 1.25
canvas pixel-ratio cap is retained (and can soften arena edges relative
to a 2x screen); adaptive combat downscaling is removed, and no Asset
image sharpness was reduced. The fallback trades rendering speed for
correctness on incompatible devices. Actual hardware/device performance
is not established by this software preview.

appfold build, tests/render-performance.cjs and tests/combat-balance.cjs
passed. New rendering assertions cover incompatible sample counts, driver
rejection, same-frame fallback and actor-error restoration.

## Arena Fidelity Restoration (Latest Direction)

This section supersedes combat-quality/performance choices above. The person
clarified that the original slowdown concerned the old homepage, not combat.
Workshop homepage, campfire, title sprite and original Asset images remain
unchanged. The homepage still never submits hidden arena draws.

Arena now uses antialiasing, device pixel ratio capped at 2 (formerly 1.25),
2048 PCF-soft sun shadows (formerly 512 basic shadows), continuously updated
shadows including creatures and batched towers, original standard materials
and physical shading, animated water/foam, and original effect models.
There is no memory/core tier, automatic downgrade, fixed draw-rate cap or
artificial 100ms input quiet interval. Simulation/HUD separation, resource
reuse, instance batching and death-final-pose holds remain. One GPU fence
prevents queued stale frames but never changes image quality.

The entire scene renders directly into the browser canvas. Static colour/depth
caching, material substitution and depth blits are removed from the active
implementation. This eliminates the attachment-compatibility failure mode
suspected from the cyan-arena screenshot; its original driver remains unknown.

Portal bounce radius is 2.6 instead of 4.2, strength .35 instead of 1.15.
Ground glow diameter is 3.2 instead of 4.4, alpha .16 instead of .38, rune
emission .7 instead of 1.3. Red entry/blue exit, vortex, body clipping, ripple
and pooled passage particles remain. No lights/draws were added for this
lighting change. Full-fidelity rendering itself costs more than the removed
reduced-quality path.

Checks in Chromium SOFTWARE WebGL, no CPU throttle, DPR 2:
- Two humans plus a bot, 390x844/1280x800: selected hosted-game join,
  identical obstacles, setup send lock, actual pointer building. Final first
  phone submission 27.9ms from Start pointerdown; complete Start click 61ms.
  These are submission/input measurements, NOT GPU completion.
- Portrait Assets delayed, corrupt decoded image, rejected Asset request:
  fixed 36x36 placeholders, no visible broken images, successful 900px
  portraits, persistent failure fallback, one request per source, retained
  lobby DOM node. Top-bar copies retained matching ready/fallback state.
- One active full-quality arena plus bot: actual pointer build/send/Menu/
  Maps/Exit Cancel/Stats worked during live rendering. One ghoul sent,
  income +11; map seats [2], own seat 1; Exit closed, phase still play.
  Software rendering made these checks very slow; the 120s run cap stopped
  the combined run after controls. No hardware responsiveness or combat FPS
  improvement claim is supported by that run.
- Successful final controlled-effect preview at 390x844, 1280x800 and
  320x740 dark: full board/shoreline/scenery/shadows, nine distinct canvas
  samples and GL error 0 at every size, no horizontal overflow. Two entries,
  two exits, two completed death releases, zero incomplete deaths; exit
  visual completed movement/removal. Rendering paused ONLY in scratch
  screenshots to retain crossing poses; complete-scene draws used unchanged
  production quality. Let resize events settle before drawing a paused
  screenshot, or the resize clear falsely reproduces a cyan capture.
- Forced context loss logged Context Lost/Restored but did not resume a
  completed frame within the software preview's 30s check. Recovery performance
  is not established for this restored-quality version.
- Current diagnostics: no app/server errors. Preview warnings concern
  software readPixels stalls and unavailable parallel shader compilation.

Build and both node suites pass. Rendering tests assert full direct draws,
dynamic instance shadow casting, standard shading, antialiasing, 2048 soft
shadows, crisp resolution and no adaptive downgrade.
