# Obstacle coverage

## Agreed tower roles and sending balance

Replace Classic and Attack with one primary role per tower:
Damage: Watchtower, Crossbow, Poison Tower, Sniper, Executioner, Prism.
Splash: Siege Tower, Chain Lightning, Cannon, Flame, Earthquake.
Control: Frost Keep, Curse. Support: War Drum, Power Totem.
Economy: Gold Mine. These are browsing categories, not changes to tower
models, effects, upgrade levels or combat.

The send menu holds four units (see Units and the Training Ground): Goblin 30
for three, Orc 40, Troll 80, Shaman 40, fixed on every send. They are all the
creatures there are. Eleven older ones (Imp, Ghoul, Skeleton, Wraith,
Necromancer, Death Knight, Golem, Ghoul Lord, Colossus, Revenant, Sovereign)
were deleted; commit 71f596a is the last with their models, stats and sounds. A
snapshot from before that still names one plays on: the creature walks with its
saved health and is drawn as a goblin, and those still waiting in a wave are left
out (tests/retired-units.cjs).
Every creature, every tower, the scenery, the cave, the village and the
projectiles are built in three.js code when the game loads: src/models/kit.js has the shapes,
the bones and the Walk/Idle/Death motion, creatures.js the list of units (a file
each), towers-*.js the towers, scenery.js, portals.js, village.js and props.js the rest.
All of them share one material; what a surface is (matte, metal, glossy,
glowing) is carried in the vertex colour's alpha, and unit-shader.js reads it. A
tower is 2-4 meshes: what stands still is one, what aims, fires or idles are its
own. Parts that idle cast no shadow, or the cached shadow map would be redrawn
every frame.
- `stride` is the ground speed a walk was made for; arena.js plays the walk
  faster or slower so the feet match the unit's real speed.
- `kit.fine = true` gives a model smooth shading and finer shapes: segments by
  size, curved lofts and tubes (`edgy` keeps the corners), `paint` per point.
  Its points are shared between triangles, so a finer model costs the GPU about
  what a faceted one does. The gates use it.
- The creatures are bold shapes, shaded smooth, in plain colours without
  textures. `Cut` (src/models/cut.js) is a Kit for this: `skin()` draws a
  surface through rings of corners and gives every point its bones, so a body
  part is one piece that bends (`on()` names the bones it lies over). Facets
  that meet at less than `edge` degrees share their light, `soft` lays more
  rings between the given ones, and colours chosen per facet run into each other
  unless the part is `crisp`. figure.js has what they share: hands, feet, ears,
  eyes, straps; outfit.js a rib cage.
  A body is 6,400-7,700 triangles, with everything
  trained 8,000-10,000 (the troll 8,600 and 11,600; the orc 9,500 and 14,900; the shaman, dressed anew for
  each spell, 11,200-12,000 and up to 13,600, 1,800 of it for the paint on its skin). Rings along a path have to
  go forward all the time, or the part turns inside out.
- How big a creature is in a match is its `scale` in rules/catalog.js, not its model:
  goblin, then the shaman a little bigger, the orc, and the troll by far the biggest.
  Lanes are one cell wide and the troll already reaches over the towers beside it, so
  make the others smaller rather than the troll bigger. A smaller scale means quicker
  steps; lengthen `step` in the model if the feet start to whirr. The camp behind the
  menus has sizes of its own.
- The troll walks on all fours (troll.js). Its fists and feet are set on the ground
  by `rig.plant` after the hips and chest have moved, so the rump can swing without
  anything sliding; a change to `step` or `duty` needs no other number changed.
- The orc has a walk of its own as well (orc.js, `march`): heel first, the
  weight falling on every step, off over the ball of the foot. `tread` (figure.js) gives the path of
  the ankle; what touches the ground goes back at the pace the orc goes forward.
- The shaman (shaman.js) is drawn on a straight back; `hunch` then bends it, with all it
  wears and its joints, so new clothes need no thought of the hump. Its tattoos are
  painted by `Cut.ink`: a field in the shape of the sign cuts the facets along its edge and
  colours what is inside. Its walk (`gait`) goes round once in four steps, and the staff stands
  still on the ground for one of them. `STRIDE.step` and `STAFF` set how far they reach.
  It has a second clip, `Run`, with the staff carried in the hand. A creature with a `Run` runs
  at its full pace (or hasted) and walks when slowed: `stepOut` (arena.js) follows how fast it
  really goes over the ground and mixes the two, which must count the same number of steps.
  The goblin, the orc and the troll have one too: the goblin creeps when slowed, the orc jogs, and
  the troll gallops (`gallop`: hind legs, then fists, its back stretching so the limbs reach).
  The goblin's (`pace` in goblin.js) take four steps a round, so its head does not do the same on
  every stride; its arms swing against its legs, and in the run it is lowest while it stands.
  `RUN.duty` is how much of the time a foot stands; under .5 both leave the ground.
  A limb that follows its hand or foot through a wide swing uses `rig.grasp`; `rig.plant` looks for
  the joints by trial and jumps when the hand comes near the shoulder, or the foot the hip.
- Deaths are in src/models/fall.js. A style (`DEATHS`: back, crumple, front, staff;
  the troll has its own) is only a few poses with their times, the last one
  roughly lying. `fall()` does the rest from the creature's own shape: it lets the
  joints give way until arms, head, wings and weapon lie on the ground, bakes the
  fall at 30 Hz and at every moment lets the ground carry whatever is lowest. The
  ground gives a little and ears, wings and cloth don't bear weight, or one ear tip
  would hold the whole body in the air. So never set the height of a dying body
  by hand; `hop` lifts it off the ground on purpose. `clip.lies` says where the body
  ends up; arena.js moves the contact shadow there, and after a moment sinks the
  body into the ground (sooner with more than 24 of them down).
- A bone called `staff` (shaman.js) is dropped when its owner dies: `Dropped` in fall.js
  tips it over beside the body from wherever the hand held it, whatever its shape. What
  is built on that bone goes with it, so a staff's glow and ribbons belong there too.
- After changing a model: redraw its shop picture in
  src/render/thumbnail-data.json.
- Behind the menus (camp.js, in the same drawing worker) sits the goblin clan, round
  a fire in the old woods of the north. The plants and stones are the arena's own
  (`PLANTS` in models/scenery.js); the tall trees and stumps are `giant()` and `stump()`
  in camp-props.js, as the camera there stands among the trunks. `scenery()` keeps
  the fire, the table, the patrol's path and the view of each camera clear. The clan:
  goblin, orc, shaman and troll, one of each. The goblin sits on its log (`perch`), the
  orc warms its hands (`warm`), the shaman stirs its pot (`brew`; the clip's own `reach`
  says how far from the pot it stands) and the troll sits and plays with its club (`play`).
  The look `camp: 1` puts away the axe and the sickle there and gives the shaman its flask. On a lost connection one goblin searches the dead camp
  for the others and never finds them (`seek()`: a list of walks, hops and moves).
  A won match ends in a feast (`feast()`: the hoard, torches and a tall fire) and a lost
  one in a wreck (`wreck()`: broken gear, embers, smoke and low mist), both in the same
  woods. What the clan does there is in camp-moves.js: poses made for this scene only,
  each creature with its own order and start so that no two move together. At the feast
  the shaman dances round the fire (`circle`), after the toe-heel step of powwow and
  circle dances: ball down, heel on the beat, the other knee up. Its footprints lie on a
  circle of `round` and the legs are bent to reach them, so the feet hold only if camp.js
  moves the dancer by the clip's own `round` and `turn`. Keep it a dance: no war whoops, no
  tomahawks and no war bonnet (no War Chant feathers on the dancer). The fallen
  play the "Death" clip of the matches; `fallen` is the wait in seconds before it. The table on the New game screen
  holds an example map (camp-map.js): one fixed seed, laid out by the rules' own
  rocks, checkpoints and route. It follows the settings; matches draw their own.
- v1.43 (commit 2d0f503) is the last version with the Blender creatures and
  towers; the Ghoul stayed one for longer (gd2-ghoul-2.glb). Their gd2-*.glb Assets are kept in
  AppFold (of them, only the towers' is still here), so going back is a release of that
  commit.
Towers turn to aim, so every part of a model has to sit on its frame from all
sides. The earlier third-party models and their credits are gone.

## The cave and the village

src/models/portals.js builds the cave the creatures come out of, 1.1 to each side
and 2.5 high, so that the biggest troll fits. It is the mouth of a tunnel into the
foot of a mountain (src/models/cliff.js): a face of huge blocks in rows, each well
behind and above the one below, with a spur coming forward on both sides. It runs off
the top of the screen: no summits, no snow and nothing growing on it. The camera looks
almost straight down, so an upright wall hardly shows and the blocks lean back. A
desktop shows some three cells above the board, a phone five. Nothing of it may reach
the ground within 1.75 of the middle, or it stands in the cave. It is seen from
high above, so the brow over the mouth sits back from its sides and the dark
between them shows. Behind the mouth is only a glow. Creatures are cut off by one
clip plane a little inside it (CAVE in world.js), and dust comes off the floor as
one steps out. Keep the mouth and the first row clear.

Below the board stands a village (src/models/village.js, src/render/village.js):
five huts, a well, hay and a fence. A creature that gets through runs in, attacks
a hut and is gone (src/render/raid.js). Goblins throw a bomb or a torch, orcs a torch
or a pot of fire, shamans a spell from the staff, and the troll rears up and bangs the
roof twice with its club. Their feet stay put: the arms and a little of the chest do
it, without a lunge. What flies, burns and bursts there is one mesh with room for ten at a time
(src/render/missiles.js), not drawn while nobody attacks. It is only for show: the lives,
the clock and what goes over the network know nothing of it. How far the village
has fallen follows from the lives of the arena on screen, twenty steps from whole
to all in ruins (TOLL), so every player who looks at an arena sees the same. A step
falls due with a creature's last blow, or when what it threw comes down, and after 1.2 seconds without one all the
same, for lives lost out of sight. Another arena or a new match stands at once
as its lives say. Each hut has five states, swapped whole: standing, scorched, roof
alight, fallen in, burnt out. All the fire and smoke is one mesh of quads, 26 to
a hut on computers and 20 on phones, whether it burns or not.

## Forest and light

The board is a clearing in a dark northern wood that goes on into blue-green mist on
every side: pines, ferns, bushes, stumps, fallen logs and mossy stone. One muted green, darker the deeper in, so the pale board stays the brightest
thing on screen; the ground beside the kerb is kept quiet. Only what belongs to
the cave or the village stands there once. Do not add lone props or bright flowers: they read as clutter. The
shapes are in src/models/scenery.js, the layout in src/render/surroundings.js
(seeded, so every player sees the same). What grows comes in numbers, one
InstancedMesh per kind; everything that stands there once is merged into one mesh, and so is the kerb. Phones get fewer low
plants. The camera looks almost straight down, so a prop is judged by its top. Nothing
is placed on the board or the lane. One warm directional sun casts the
only shadows (PCF soft). It stands on the camera's side of the board, up to
the right, so the faces a player sees are lit and shadows fall away from
them; keep it there. A hemisphere light fills, and a cool light from behind
gives edges, under Neutral tone mapping. The menu pictures
(src/render/portraits.js) have lights of their own. Rocks and towers also
stand on one instanced soft dark decal (shadeGround in arena.js), which
costs one draw call and works on every tier. The shadow frustum is fitted
to the board and its near surroundings. Shadow maps are 2048 on computers;
phones start on 1024 with a pixel ratio of at most 1.5, and weak or slow
ones drop to 512 and 1. On phones towers cast shadows but creatures do not,
so the map is redrawn only when towers change (towerVersion), not each time
a creature arrives. src/render/thread-bundle.txt is the built drawing
worker (thread-worker.js and what it imports). It is not in git: npm run
build, npm run dev and npm test build it first, and npm run build:worker
builds it alone, which a single test run by hand may need. Only AppFold's own
repo holds a copy, as AppFold compiles the game from there:
npm run to-appfold -- <its clone> builds the worker and copies the game over.
It also writes the date of the last commit into src/version.js. A host tells a
joining player with an older one, or none, to reload the page.

What moves out there moves on the GPU. A material asks for it with
`userData.sway` ("plant") and src/render/wind.js adds it to the
vertex shader, here and again in the drawing worker, where hooks get lost.
Sparks, smoke and fireflies are one mesh of quads. The high tier's scenery cache draws swaying things
every frame but keeps their shadows in the stationary picture. With reduced
motion on, all of it stands still.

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

Rock removal is off unless the creator turns it on (50 gold a rock, five a
player). Players block with barricades instead: 4 gold, no attack, half back.
A tower can go straight onto a barricade for its price less that refund.

## Checkpoints

New-game creators choose 0-4 checkpoints, 2 by default. `matchCheckpoints`
deals them from the match seed, so every player has the same ones, and the
lobby state carries them like the rocks. Creatures visit them in order on the
way to the exit; `Field.next(c, r, leg)` steers by one distance field per leg.
Passing the exit on an early leg does no harm. Only standing on a checkpoint
counts: a goblin thrown over one still has to go there.

Nothing can be built on a checkpoint, and a build that cuts one off is
refused. The map is undirected, so the exit reaching the start, every
checkpoint and every creature is enough to know that each leg exists.

A checkpoint is a deck of dark planks with its number in pale paint
(`checkpoint()` in src/models/props.js, about 450 triangles). The number is
flat geometry cut at the gaps between planks, not a texture, so it shares the
one unit material; `setCheckpoints` in arena.js merges a board's decks into one
mesh, one draw.

## Look of the interface

`src/ui/theme.js` holds the shared look: wood frames, hanging signs, rope,
vines, paper cards with torn edges and tape, potions, switches and the red
cross that closes a window. All of it is SVG written in code and handed out as
CSS variables, so a new panel is a few class names (`wood-frame`, `sign`,
`slab`, `paper`, `cross`, `vine`, `potion`, `switch`) and no image files. Titles use
Lilita One, bundled unmodified; body text stays in the system font.

## Rounds and gold

A match runs in rounds (`src/rules/rounds.js`). It opens with 60 seconds of building
time (`SETUP_SECONDS`), which ends early when everyone has pressed Ready.

With several players the waves then follow each other. Every queue walks out together,
which pays everyone for the next wave, and that one sets out once every board of a
player still in the game is clear, each creature killed or through the exit. There is
no time limit and nothing to press. Two details:

- A round lasts at least 30 seconds (`ROUND_SECONDS`) from its wave setting out, also when
  nobody sent anything. If the boards are clear sooner, the next wave waits until then.
- In a longer round the next wave leaves `WAVE_PAUSE` (2 seconds) after the last creature
  is gone, so that what a guest picks at the last moment still reaches the host.

All boards share one round. If each had its own, whoever clears faster would be paid
faster too, and could pile waves on a rival who is still fighting.

Units can be queued at any time, also with creatures on the own board. Bots queue as soon
as they are paid. The board of a player who lost their connection has to be clear like
any other. The screen names a round after the wave fought in it, so it shows
`Field.round` less one.

Alone there is a sending phase of 30 seconds between a clear board and the next wave, which
Ready cuts short; it is there to build for the wave the screen announces.

Each round pays every player the same two sums, both growing round by round:

- Build gold pays for towers, barricades, research and training. What is left carries over, and
  selling a tower pays back into it.
- Send gold pays for units and nothing else. Prices and pay are multiples of 40
  (`SEND_STEP`), so a round's gold can be spent to the last coin. Up to 80 left over
  (`SEND_KEPT`, one Troll) is kept for the next round, the rest is lost: units grow 18%
  tougher every round, so with more kept the best plan would be to save up for one huge wave.

There is no other gold: sending does not raise income, and a killed creature
pays nothing.

Units bought during a round wait in the sender's queue (`Field.outbox`), can
be taken back until the wave sets out, and then walk out together to every living
rival, in the order the sender gave them (see "Plans and counters"). A creature gets `WAVE_GAP` tiles ahead
before the next one comes out; a big wave closes up to fit `WAVE_SPREAD`.
The wave just sent is queued again for the next round as far as the gold goes. A wave holds
at most `WAVE_LIMIT` creatures and is through the gate within `WAVE_SPREAD`
seconds.

Creatures grow 18% a round (`unitGrowth`), and from round 9 on 42%, counted in rounds and not by the clock,
so a slow fight does not make the next wave stronger.

Building, upgrading, selling, research and training are open at all times, also
while creatures walk; a build that would cut a creature off from its checkpoints or
the exit is refused.

The host steps the rounds (`Match.stepRounds`) once all fields have reached the same
moment, and then hands the waves over. Queue, round, both purses and the creatures
left travel in the snapshots, when the next wave sets out and who is ready in the
lobby message and the checkpoint, so a guest sees them at once and a new host
carries on with them.

Both sums, and all other numbers, were set by playing whole matches without a
screen; see "How it is balanced".

## Plans and counters

A wave is a plan the rival has to guess, and every part of it has an answer. The rules
of a wave are in `src/rules/orders.js`, those of the traps in `Field.tread`.

- The queue is a list of groups `[unit, count, {job, wait}]`. A group can be moved, and can
  wait up to 20 seconds before it sets out (`WAVE_WAIT`, for a whole wave together): waits
  are counted by the clock, never for something to happen, so no round can hang on one.
  Whatever comes to wait for an event later needs a time limit of its own.
- An orc walks by itself, guards one unit of the wave (Shaman, Troll or one unit of goblins;
  the damage meant for it goes to the orc within `GUARD_REACH`), or carries a plank. A pair sets out
  together and walks at the pace of the slower one. A guard that is held or stunned is left behind,
  and its unit walks on unguarded.
- Snare, Mud, Net and Spell Breaker are bought with build gold, two of each at most. They block
  nothing, sell for what they cost, and are set again for every wave. One laid while
  creatures walk works from the next wave on. The mud patch spills over its tile, as its reach
  does, and whoever is in it (`DUTY.wading`) throws up clods (`src/render/afflictions.js`).

- A Troll can throw goblins over the towers (`src/rules/throws.js`). It finds the best throw
  itself, or its player picks both ends on the rival's board (`src/ui/throw-picker.js`): any tile
  of the way to throw from, and any later one within `THROW_REACH` to land on. Every Troll of a
  wave has a pair of its own, drawn with its number. A throw only moves the goblins, and they
  keep the checkpoint they are on their way to: they never land past it (on it at most), so nobody
  has to walk back. The Troll walks there, stands still, throws the first four goblins that reach
  it and walks on. It walks on after `THROW_WAIT` = 30 seconds in any case, and at once when no
  goblin is left that could come. Goblins are twice as fast, so aiming also sets the wait they need
  to meet every Troll in front of them.
- A picked throw may save as little as it likes, and the hint says how many tiles. What the
  automatic pick, bots and solo waves choose from lands as far as it can and saves `LEAST_GAIN`
  tiles or more. When the way has changed since, or another rival's board looks different, a Troll throws
  from the nearest place ahead of it, and lands its goblins on the tile nearest to the picked one.
- A Net stops every throw from its tile or onto it, for the whole wave. Like the other traps it
  is bought with build gold, two at most, laid again for every wave, and hidden until it catches.
- A player's Shamans can cast in up to three circles (`src/rules/marks.js`) laid out on the rival's
  way, each for one spell, the same for every rival. Inside a circle a Shaman casts its spell on
  every beat, half as strong again (`MARK_POWER`); outside them it casts nothing, so a circle is a
  promise the rival can answer. Circles stay until they are changed; without any the Shaman casts
  by itself. The Shamans of later solo waves take the places that suit the board (`bestMarks`).
- A Spell Breaker keeps spells from working within two tiles of it, those cast before included.
  It is a trap like the others: two at most, hidden until it breaks one, and again in the next wave.

| Plan | Answer |
| --- | --- |
| Troll that throws goblins | Net where it stands or where they land, or strike it while it stands still |
| Net | Another spot: the net is seen once it has caught, and stays where it is |
| Spells in circles | Spell Breaker near the circle, or strike the Shaman, which walks there anyway |
| Spell Breaker | Circles somewhere else: it is seen once it has broken a spell |
| Guard at the side of a Troll or Shaman | Snare to part them, splash damage to hurt both |
| Snare | A goblin at the head of the wave |
| Mud under the strongest towers | An orc with a plank ahead of the others |
| Plank | It is one orc's only job: that orc guards nobody |

The wave that has set out is the plan for the next round (`fillFromLastWave`): order, waits
and jobs stay. What the send gold does not cover, or a unit that cannot be sent any more, is
kept in `Field.leftOut` and shown behind the queue as left out, so nothing vanishes unsaid; a
tap adds it. "Clear" empties the queue, "Same again" fills it. Traps stay where they are.

Rivals get `publicSnapshot`: no purses, queue, lessons or research, and a trap only once it
has acted in this wave. The host's own screen shows its rivals the same way. The recovery copies a
guest keeps for losing the host hold everything, as a new host needs it; the game never
shows them, but someone reading the traffic could. `tests/hidden-plans.cjs` checks the updates.


## Large buildings

A tower entry with `size: 2` stands on 2 by 2 cells and is kept in `towers` under
its top left one; `footprint()` lists its cells and `Field.towerAt` finds it from
any of them. `single` allows one per player, and `grows` means its level is not
bought but follows what was researched (each level adds a `stageN` joint of the
model). It may be built over barricades, which are paid back. Their models live in
`src/models/buildings.js` and share a yard and a hall, so they look like a family.

## Research in the Engineering Hub

A match starts with the barricade, the watchtower, the crossbow and tower levels
1 and 2. Everything else is opened in the Engineering Hub, a
large building each player places first, from the build pot
(`src/rules/research.js` holds costs and what needs what):

- Levels: Stonework (3), Steelwork (4), Masterwork (5), one after the other.
  The Hub itself grows a stage with each.
- Towers, each needing the one before: Frost Keep, Chain Lightning, Prism; Poison
  Tower, Flame, Curse; Siege Tower, Cannon, Earthquake; Sniper, Executioner;
  War Drum, Power Totem.

Research is known the moment it is paid for, at any time of the match, the building time
included; only gold and what comes before it hold it back. What was found out outlives
a sale of the Hub. The host decides, as it does for building, and a guest sees its own at once;
the snapshot carries `rs` (what is researched). Research used to take 15 to 60 seconds, one thing at a time:
a field saved then may hold `rn` (what was under way), which `restore` counts as found out.

The panel opens from the Hub, the sign on it, or a locked tower's card. Without a
Hub its button picks the Hub's card, and the Base tab glows. What still waits for
earlier research says which, and its button goes to the first one missing.
Bots place a Hub first, then follow one of three research orders, picked by their seed.

## Units and the Training Ground

Each unit asks for its own answer: Goblins come four at a time, quick and frail,
too many for towers that shoot one at a time; splash stops them, and slows bite
them half again as hard (`slowed`). The Orc takes half from splash (`resist`) and
falls to strong single shots. The Troll is huge, slow and dear, and heals
1% of its health a second, under fire too (`regrowth`); poison halves that for as
long as it lasts (`POISONED_REGROWTH`). The
Shaman casts one spell on its own side.

The Training Ground is a large building like the Hub: 30 build gold, one each,
and a tap on it opens its panel. It grows with the lessons taught (stages at 4,
12 and 24), and what was taught outlives a sale. Lessons are paid from the build
gold (`src/rules/training.js`), so they compete with towers and research and can be saved for.
They count for every wave that sets out afterwards,
the one in the queue included, and travel with it (`receiveWave(…, trained)`).

A Shaman casts one of four spells (haste, shield, heal, freedom from
slows) by itself every 6 s on creatures of the same sender within 2.6
tiles. Each spell is learned once for `SPELL_COST` and stays; choosing which one it casts by
itself is free after that, and circles can use all that were learned (see "Plans and
counters"). Shamans already walking keep what they left with. Each level of Quick casting also reaches 0.4 tiles further: War Chant and
a strong Free Step outlast the wait before the next cast, so sooner alone did nothing for them.

Training shows on the unit. `lookOf` packs the levels of its three subjects and
the spell into one number that travels with every creature; the models dress by it
(`gear` in `models/creatures-*.js`, `dressUnit` in `render/looks.js`): plates,
shields, spikes, mushrooms, a different costume for each spell, and 2%
more size per level of health. Only the goblin's count does not show. The pictures in the menus are drawn from the same
models in software (`render/unit-portrait.js`), as they change during a match
when no spare WebGL context is around.

The faces on the cards, in the wave, in the tips and on the training ground are alive:
`<unit-face>` (`render/face-thread.js`) shows what one worker draws of the creature's own
model (`face-worker.js`, a third start of the drawing worker's bundle). `face-rig.js`
finds eyes, teeth, lips and brows in the finished geometry and makes morph targets of
them (no model has bones for these), frames the head and gives each creature its temper:
a loop of glances, blinks and snarls, for the shaman also of its glowing tattoos. A new
head must keep `eye()` of figure.js, or tests/faces.cjs says its eyes are not found.
All faces in sight come in one picture, asked for one at a time, 18 times a second (15
and 10 on phones), and none when nobody looks: hidden tab, closed panel, reduced motion.
After 20 seconds of that the worker goes as well. Where it cannot run, or fails, the
software picture of the same face stays. The training ground's "now and next" pair is
still the whole body, where the gear shows.

Players have those faces too, on their own color: by seat goblin, orc, shaman and troll
(`playerPortrait`), at the top of the match, in the lobby and in the results.

Whoever a spell works on shows it for as long as it lasts (`render/buffs.js`), each
in its own shape and colour: orange streaks behind the hasted, a blue bubble round
the shielded, green crosses rising from the healed, a white band round the freed.

Every round all creatures come 18% tougher (`ROUND_GROWTH`), and from round 9 on 42% (`LATE_GROWTH` on top), for everyone alike.
Together with training this outgrows any defence, so a match always ends.

## The solo game

"Play solo" on the title starts a one-seat match at once (`solo` in
`match.js`, over the local room of `rooms.js`, so it works without AppFold).
Gold, rounds, research and building are those of a normal match. When round n
ends, wave n of `src/rules/waves.js` walks in, until the lives are gone.

A wave is what one opponent could have sent in that round: it spends that
round's send allowance and no more, a share of it on training that stays for
later waves. Eight kinds of wave take turns, so no single defence answers all of
them. The waves are the same in every game; only the map differs.

The Send tab becomes "Next wave" and shows what is coming, with its health at the
moment it sets out. There is no Training Ground, as there is nobody to send to.
The score is the rounds survived; the best is kept on the device
(`src/ui/best.js`). The game waits while the page is hidden.

## In AppFold Games

Opened from appfold.ai/games, the game is one match: `AppFold.rooms.match()`
gives the room, already seated by the Games lobby, and `gamesRoom` in
`src/net/rooms.js` adapts it. Anywhere else `match()` is null and the menu and
rooms work as before.

- The host sees the setup card first (rocks, checkpoints, rock removal, bots) and
  starts the game; the others see the picks as they change. Alone, the host
  plays solo waves or adds bots.
- The host's page runs the game, as in rooms. The role never moves: when the
  host leaves, the match ends for everyone. A dropped line has a minute to
  come back.
- A host in another tab keeps the game going: a small worker in `index.jsx`
  beats while the page is hidden, whose own timers slow to one a second.
- The host tells Games who won, once. A solo run ends without a winner, and a
  bot is never named as one.
- The frame has no localStorage, so the best solo score is in `AppFold.kv`.
- Games draws its menu dots at the top right and "Back to the lobby" at the
  bottom, so the game bar and the result card leave room for them. The Exit
  button is hidden: leaving is in the dots menu.
- No database, no game functions, no `claimHost` and no `handoff`.

## Compact game bar

Menu, the four portraits and the setup/live timer share one fixed row.
At 320px the header measures 93px, freeing 76px compared with the earlier
stacked header. Maps remains inside Menu, hidden initially and rivals only.
Stats is inside Menu on phones. At widths of 1000px and above, Build/Send
is on the left and Stats starts visible on the right with Hide/Show Stats
controls. The desktop header is 77px high; the board fills the remaining
space between the sidebars, and hiding Stats releases its reserved space.
The terrain shares vertices at its radial join and uses continuous
heights and normals, avoiding a hard lighting line across the clearing.
Portrait nodes are retained through snapshot updates. Exit still
requires confirmation; Cancel stays in the current game.

## Towers and combinations
`src/rules/towers.js` holds every number of every tower and nothing else does:
fighting, bots and the tooltips read the same table. Damage is about a third
lower than before at the same prices, so where creatures walk decides more.

- Poison takes one creature at a time (those without poison first): damage
  over time and a 55-70% slow. Frost slows a whole group by 25-40%. The
  stronger slow counts; they do not add up.
- Chain Lightning fires every 4 s and hits hard. After each hit it jumps on
  with a 70-80% chance to a random creature within reach, which may be one it
  hit before. Only `CHAIN_MAX_JUMPS` (200) ends a lucky run for certain. The
  dice are seeded per field and saved, so a restored field throws the same.
- The Cannon's ball rolls to the end of its range through everyone on the
  line, once each. It aims where that line is fullest.

| Combination | Towers | What happens |
| --- | --- | --- |
| Shatter | Cannon + Frost Keep | +50% damage to chilled creatures |
| Conduction | Chain Lightning + Frost Keep | +25% damage, and a 15 points better chance to jump on |
| Combustion | Flame + Poison Tower | blows up: the poison left, half as much again, to everyone within 1.2 tiles |
| Steady Aim | Sniper + Poison Tower | +60% damage to poisoned creatures |
| Aftershock | Siege Tower + Earthquake | +40% damage to stunned creatures |
| Cull | Executioner + Curse | finishes cursed creatures from 50% health |

A hit comes from one tower, so it never collects two of these. Combustion goes off
whichever of the two comes second, also on creatures hit at the side. It uses the poison up;
slow and burn stay. The host sends a `blast` for each, the word only now and then.
Frost and flame do not cancel each other: Shatter and Conduction reward frost already, and
building both should not be punished.

What is on a creature shows on its body, its own colours always showing through: ice as a
faint blue, flames, yellow-green goo that drips, mud up to the knees. The shared unit shader paints the coat (`COATS` in
`models/unit-shader.js`), one material per base and combination, which `arena.js` swaps in;
the drawing worker gets the swap as a change of the scene. `render/afflictions.js` adds the
flames, drops and blast, one draw call per shape. Dots over a creature are left for
what has no coat: held, stun, curse. A blast shakes the canvas element by a CSS animation,
which draws nothing extra, at most every 2.5 s and not with reduced motion.

## How it is balanced

`npm run balance` (`tools/balance.cjs`) plays whole matches on the game's own rules,
without a screen: strategies built on the bot (`tools/strategies.cjs`), each with a set
of towers, a maze, units to send, a spell and a share of its build gold for training.
Every pairing plays the same maps from both sides. Add part names and a number of games
to run less (`npm run balance mazes 24`). `tests/ends.cjs` plays a few such matches in
the normal test run.

Since waves wait for every board to be clear, matches take longer than in the run below.
A short run (4 games a pairing, 1188 matches, nobody pressing Ready) had a median of
22.5 minutes, half between 18 and 29, the longest 72. Prices and strengths were left as
they are.

Training was paid from send gold until lessons moved to build gold. With that, later rounds
pay more build gold (from 70, was 60) and send gold grows slower (16 a round, was 20);
lesson prices stayed. A short run after it (12 games a pairing, 300 matches): median 24
minutes, half between 19 and 31, two still going after 90. Share of build gold put
into training: none 52%, a tenth 67%, a fifth 65%, three tenths 42%, two fifths 17%. Bots:
Easy 10%, Normal 38%, Hard 70%. Solo games ended around rounds 21 to 26.

Then send gold came to be paid in multiples of 40 (80, 80, 120, ...; before, 16 more each
round from 70), with change kept. That gave most to who sends only Trolls, 59% before and 86%
after, as an odd 40 used to be lost; at 540 health (was 590) it is 63%.

Then waves came to follow each other without a sending phase. Bot against bot (16 maps,
Normal and Hard) a round went from about 57 seconds to 30, the least it can last, and a
match from about 20 minutes to 10, in nearly as many rounds (19; 21 and 22 before). The first
leak came in round 14 and 16 (17 before), so prices and pay stayed.

With jobs, traps and hidden plans the first round pays 400 build gold (was 240) and 120 send gold
(was 80), so that there is a plan to make from the first wave. Bots over 240 matches:
median 14.8 minutes (15.1 before), first leak in rounds 17 to 20 as before, Easy 8%, Normal 46%,
Hard 74%; every match ended.

With spell circles and the Spell Breaker, Hard against Hard (80 games each): circles win 51
against none, two Spell Breakers 42 against none. Hard had stopped beating Normal clearly
(41 of 80, 47 before the circles), because it shifted its waves to what seemed to suit the
rival's towers. Now that it keeps to its favourite units it wins 75 of 80. Sending
only trolls or only orcs wins just as often (115 and 114 of 120), only goblins far less (50).

Then matches were made shorter, and mixed waves worth sending. Units grow 18% a round instead of 15%,
and from round 9 on 42%, which mostly cuts the longest matches; send gold grows by one more unit
every round (40, was about 16); a Goblin has 105 health (was 63) and a Troll 590 (was 540). Bot against bot,
90 matches over all levels: median 6.1 minutes, three quarters under 7, nine in ten under 9.2, the longest 17
(before: median 12 to 13.6). The first leak comes in round 6 or 7 (was 17). Long matches are two players
who both hold: late rounds take some 80 seconds, as creatures walk the whole maze.

What to send, 24 games a pairing, wins against the other mixes: only goblins 39% (8 before), only
orcs 43% (68), only trolls 54% (70); goblins and orcs 54%, goblins and trolls 48%, orcs and trolls 57%,
all three 55%. Within a pair the abilities count: goblins and trolls that throw won 57 of 80
against the same units that do not (tried with nearly these numbers). Towers still counter units: ten packs of
goblins cost no life against six level 2 Siege towers and 11 against as many Archers; ten packs of orcs
cost 21 and none. Hard beats Normal in 68 of 80, Normal beats Easy in 48 of 60.
Solo games end around round 10, after 9 to 10 minutes (was round 21, 19 minutes).

Then research came to be known at once (it took 15 to 60 seconds). The same maps before and after, 600
matches of the bots and 840 of the rest: Easy won 12% before and 8% after, Normal 39% and 41%, Hard 72% and
70%; no tower mix, unit mix or share of training moved by more than 7 points, about what chance does
in so many games. The median match stayed at 6.8 minutes, the first leak around round 7, solo games ended around
round 10. Research prices stayed as they are.

Then throws stopped at the next checkpoint (before, they could skip it). Between two Hard bots the
best throw saves 14 tiles in the middle (was 26), and every board they aimed at still had one. The same
maps before and after, 600 matches of the bots: Easy won 10% before and 9% after, Normal 44% and 43%, Hard 72%
and 73%. `npm run balance throws` plays goblins and trolls against the same without the throw: with it
they won 37% of 200 matches before and 34% after, both within chance of each other. So as bots use it a throw
does not pay, and did not before either.
What to send stayed as it was, as those plans never throw: only goblins 72%, only trolls 70%, only
orcs 8%, goblins and orcs 56%, all three 43%.

Then a balance pass: only orcs hardly ever won, not training won most, and throwing lost. The same
maps before and after, 48 games a pairing and 1680 matches each for bots, sends and training; throws 400
matches each:

| Wins | before | after |
| --- | --- | --- |
| Easy / Normal / Hard | 7 / 40 / 70% | 5 / 38 / 73% |
| only goblins / only orcs / only trolls | 78 / 9 / 67% | 63 / 43 / 59% |
| goblins and orcs / all three | 57 / 39% | 55 / 30% |
| training: none / a tenth / a fifth | 81 / 60 / 48% | 55 / 61 / 48% |
| training: three tenths / two fifths | 32 / 17% | 41 / 17% |
| trolls that throw / that do not | 34 / 64% | 46 / 51% |

- Orcs: the numbers. They had too little health for their gold: 350 now (was 290). A Troll has 570 (was 590).
- Training: both. Lesson prices came from matches of 25 rounds, and matches now end around round 9, so a
  tenth of the gold bought little more than the spell. First lessons in health now give two to three
  times as much, and most lessons cost about half. Bots took the cheapest lesson, which was the spell, and
  put a shaman into every small wave in place of an Orc or half a Troll. Now they buy what gives
  most for its price, and learn a spell and send a shaman only once a wave is worth 320 gold.
- Throws: the bots. They held one pack of goblins back, which came last and alone, with every tower
  free for it. Now all goblins wait and meet the Troll in one crowd. That makes throwing about even.
  Waiting like that without the throw does at least as well, so the throw itself is still no advantage as bots use it.

A tenth into training wins more than none. Head to head they are level in the run above (50 to 48), and with
one kind of unit sent a tenth won 63% of 180. A fifth is about even or a little worse (46% of 180). A tenth paid for goblins (49 of 60) and orcs (42);
who sends only trolls does better without (22). Cheaper health lessons (15 to 380) were tried: a fifth then
drew level with none, but all three units together fell to 19%, so prices stayed. The median match
takes 6.5 minutes, tower mixes won 38 to 56%, every match ended.

The last full run, from when a wave left every 30 seconds, 24 games a pairing, 7128
matches:

- Every match ended. The longest took 30 minutes; half took 9.5 to 13.5, the
  median 11. Between even, careful players it is 13 to 14.
- With the same gold and towers, a tight maze won 96% against an open path, and
  a wide one did too. Tight against wide was 63%. An open path lost 19.6 lives a
  game and leaked first in round 18, a maze 7 to 9 lives and round 22.
- The six tower mixes won 38 to 63% against each other. One kind of tower alone won 3 to
  24% against them.
- Sending only goblins, orcs or trolls won 51, 53 and 52%; goblins and orcs 64%. All
  three won 30%: training spread that thin does not keep up.
- Spells: Bone Shield 63%, Mending 60%, Free Step 40%, War Chant 32%.
- Share of send gold put into training, as it was then: none 57%, a fifth 61%, two fifths 32%, three
  fifths 40%, four fifths 58%. All in on either beats the middle.
- Bots: Easy 3%, Normal 38%, Hard 65%, about level with the mixes. Hard beat
  Normal in 75% of their games.
- Solo games ended between rounds 17 and 42, in the middle around 23 to 28, after 11 to
  13 minutes. The first leak came around round 23, or 19 without a maze.

A pairing's 24 games leave some 10 points to chance either way; a row's total about 5.
The strategies place towers without slips, so people leak earlier than they do.

## Defensive balance
Earlier rounds of tuning; the current numbers are in `src/rules/towers.js`.


All sixteen existing towers/buildings now have five levels. Base costs
and base strength are unchanged. The original four towers retain their
original first/second upgrade prices, with stronger upgraded stats;
two additional high-investment tiers extend them into late-game defense.
The twelve newer buildings gain role-specific upgrade paths. No new
tower type, model, sending cost, creature HP, armor,
setup time or timed availability change is introduced.

Crossbow and Sniper specialize in powerful single targets. Siege,
Cannon, Chain Lightning and Flame improve group damage. Poison upgrades
improve its strongest non-stacking damage-over-time effect; Prism improves
sustained targeting. Executioner improves finish damage. Frost and Curse
improve control/team damage, and Earthquake improves damage/radius without
permanent stun (maximum 0.65s per 2.5s attack). Watchtower remains the cheap
starter and a weaker late-game specialist than Sniper.

The strongest nearby War Drum/Power Totem wins, never stacking copies;
their final bonuses are 50% speed and 60% damage.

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
A send grows with the round it is made in (a round is 30s here): an Orc at 540s
has 3,600 HP and a Troll at 900s 39,000, not just the listed base HP.

Results on all three seeds, gold spent on defence:
- Goblins at 80s: 240 gold of base Siege towers leaks up to one; one level-2
  Siege for the same gold stops all four.
- Orc at 540s: 1,590 of base Crossbows leaks it; level-3 Crossbows for the same
  gold stop it.
- Troll at 900s: about 10,000 in base Snipers (all that fit) plus base
  Frost/Drum/Totem takes off about a quarter of its HP and leaks it; six level-5
  Snipers and the same support (29,970) stop it. Better towers/upgrades are
  required, not cheap basic spam.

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

## Aiming towers and light (view only)

Watch, archer and sniper turn their bow on a pivot; cannon and catapult turn
whole. The own field passes the simulation's real shot bearing to `fired`, so
the weapon snaps onto it (0.18 s) and the bolt leaves the way it points;
between shots it follows the creep the simulation would pick (re-run every
0.15 s; rivals' fields have no bearing and use only this). Idle towers face
the creep about to enter range. Nothing in the simulation, events or the vfx
tuples changed.

Light is a small lift (hemi 0.5, sun 2.75, fill 0.33, exposure 1.15).

## Sound

Every take of every cue is in one file, `assets/gd-sfx.mp3`, built by
`sounds/build.mjs` with the same measured loudness. How loud a cue is in the
game, how often it may be heard and what gives way in a big fight is decided
only in the `MIX` table in `src/sound.js`. Sources and licences:
`sounds/LICENSES.md`.

- At most 14 arena takes sound at once; a more important one takes the place of
  a lesser one. Bosses, leaks and horns also duck the shots and the music.
- MP3 decoders start with different amounts of silence. The file opens with a
  click, and all times count from that click.
- Sound loads after the models, the music last. iOS lets audio start only from
  a tap, so every tap tries again until it runs, also after a phone call or a
  visit to another app.
- Settings start at volume 80%, effects 100%, music 35%.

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

(The player portraits this section was about are live faces now; see `<unit-face>`.)
The 1600x260 title Asset is unchanged,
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

## Host Authority And Reconnect (Work In Progress)

The host now owns and advances every human and bot Field. Guests send validated
build/upgrade/sell/send intents and render read-only authoritative mirrors and
interpolated rival snapshots. Complete sequenced checkpoints support existing
host handoff/loss; compact display snapshots never replace migration state.

A seat goes by its player's AppFold account ID, which the SDK vouches for, and
by nothing else: the same account gets it back after a reload, from the game
list, in another tab or on another device. One account has one seat, and the
newest tab plays. The browser stores the room ID for the Reconnect button, never
gameplay; the random token beside it is only for hosts on v1.59 and older.
Returning players receive current host-owned state and stop bot control.
Intentional exit removes the menu entry and lets a bot play on; joining from the
list takes the seat back from it. Completed and
explicitly closed games clear it too; exhausted transport retries retain it
and show Connection lost rather than incorrectly declaring the game ended.
Thumbnail PNGs are session-cached to avoid repeated reload GPU readbacks.

### What travels, and what keeps it small

The host steps at 30 Hz and sends each guest one update about 15 times a
second (match.js `updatePeer`). A guest says it can read the packed form with
`p: 1` in `R` and `V`; it then gets `P` messages: for each arena the change
against exactly what was last sent to that guest (net/compact.js, a walking
creature is about five bytes). Rooms deliver everything in order, so there is
no per-update baseline; a gap shows as a wrong base number and the guest asks
again with `R`. Guests from before this get F/D/K as before.

- Never put a growing list in a snapshot. The 256-event log in every update
  (v1.29 to v1.40) made 700 kB/s and the lag people saw. `eventLifetime` and
  `SHOWN_EVENTS` keep events short and only for the arena being watched.
- The guest answers every update (`S`). The host sends less often when even
  the best of the last ten answers was late, and never has more than a round
  trip and .6 s outstanding: queueing more only makes everything later.
- Rival arenas nobody watches go four times a second, without shots.
- The recovery copy for losing the host goes along in parts within one packet,
  about every two seconds. Losing the host can rewind a few seconds.
- Creatures are drawn from recent positions a little behind the newest
  (net/snapshot.js `ArenaTrack`), further behind on an uneven connection.
- Build, upgrade, sell, rock removal and sends show at once on the guest
  (`Match.predict`). `A` carries `n`: updates numbered above it hold the
  result, and then the prediction goes. A refusal takes it back.
- A lost packet holds up everything behind it on the rooms' WebSocket. On
  300 ms and 5% loss creatures are drawn about .6 s late for that reason;
  less would need an unreliable channel in the platform.

tests/packed-updates.cjs and tests/arena-track.cjs cover this; `createPeers`
in host-authority.cjs plays an older guest unless `packed` is set.

Latest build and all eleven node test files pass. Full-quality browser checks
confirmed guest build/upgrade/sell/send acknowledgements, mutual combat, 32
identical common snapshot sequences, desktop Stats, phone Exit cancellation,
guest reload restoring seat 2/current economy and subsequent actions,
automatic transport reconnect plus sale, and a late spectator receiving three
arenas (including a bot) and watching the guest through Maps.

NOT READY: full-quality software preview still has multi-second stalls.
Initial guest build acknowledgement was 4478ms; lobby relay ping was 2-5ms,
but gameplay guest ping was 4608ms and its largest RAF gap was 4600ms.
Graphics, resolution, antialiasing, models and 2048 soft shadows remain intact.
Intentional three-player handoff preserved a guest tower and both claims but
took 11187ms. Abrupt two-player loss elected a replacement in 8989ms with a
7445ms-old checkpoint. Rollback semantics were deliberately left unchanged;
an earlier browser loss check removed one recent tower and restored 8 gold.
The original host's reload eventually showed Reconnect, but both final
continuity runs timed out before reclaim/post-reconnect action assertions.
The stale-ended-room reconnect error and final dark-theme checks were not
reached. Explicit closure itself showed Game ended and removed the saved entry.
Eight previews were used; do not treat their partial flows as completed.

## Ordered Performance Changes And Final Recovery Checks

This section supersedes the historical full-quality-only renderer and
unfinished recovery findings above. SceneStream observes topology mutations,
builds the worker scene from spawn descriptions, and sends changed transforms
in recycled transferable storage. No steady-state scene.toJSON or recursive
topology discovery remains; registered nodes/materials are still scanned.
The persistent worker retires nodes/resources and supports pooled respawns.
Application GPU readPixels and fence waits have been removed.

Device-selected phone tiers cap DPR at 1-1.5, reduce shadow maps to 512/1024,
use static-only shadows, simpler materials/water, and downgrade after sustained
long frames. The 50ms interval is the sole simulation driver; HUD stays 10Hz.
Acknowledged per-recipient baselines support deltas and resync. Exact UTF-8
payload bytes count per recipient, with 7000-byte packets and 768KiB/s host,
48KiB/s guest budgets. SDK rate-limit errors trigger retry/resync.
Simulation-worker migration is deferred: authority, input/UI callbacks and
checkpoint recovery need a separate boundary change.

Current browser evidence (Chromium software WebGL, not phone FPS evidence):
- Late spectator joined during play, watched seat 2, and drew its acknowledged
  tower; screenshot showed the complete arena, scenery and soft shadows.
- Killed ghoul retained its completed death pose before visual/registry removal;
  worker removal packet was acknowledged. A pooled ghoul then escaped,
  reduced lives from 20 to 19, and left the visual/stream registry.
- Abrupt host loss used navigation with voluntary handoff suppressed. The
  successor preserved the acknowledged tower and 242 gold, rejected repeated
  setup grants, and the original host reconnected to seat 1 during play.
- Controlled render-worker failure replaced the transferred canvas. A real
  pointer click built a second tower on the low-tier fallback; the other
  client received both towers. Screenshot showed both towers and full scenery.
- Explicit host closure displayed Game ended and the closed-game explanation.
  The final two-player run completed without uncaught application errors.

An earlier combined run exhausted 120s during high-tier fallback work; a later
test used the wrong snapshot property. These are not successful checks; the
corrected final run above supersedes them. No quality tuning used preview FPS.
All 24 node regression files pass after obsolete new-mine expectations were
updated, and appfold build passes.

Gold Mine remains a legacy definition for reconnect/render/sell compatibility
but is unavailable and authoritative new construction is rejected. Rock and
Rock Remover are under Rocks; prices 4/50, five-remover cap and route rules
are unchanged. Approved +50% upgrade prices, area damage reductions, 200
starting gold and the once-only 50 setup-completion grant remain.

Diagnostics inspected this turn contained only older published-version
desktop reports. The SDK samples draft animation frames and sends app.frames
on background/pagehide and during long sessions; persistence of real-phone
draft samples into diagnostics has not been established. A useful collection
step is one busy minute in phone Preview, then background the app; inspect
appfold diagnostics for that phone and the current version before treating
any report as evidence. No real-device performance improvement is claimed.
