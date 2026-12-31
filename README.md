# Goblin Defend

A real-time multiplayer tower defence for 2–4 players, built on
[AppFold](https://appfold.ai) with no game server.

![Two players side by side: the lobby, building towers, then each one's wave walking through the other's maze](docs/multiplayer.gif)

| Host or join a game | Research new towers | Train your creatures |
| :---: | :---: | :---: |
| ![The main menu, with creatures around a camp fire](docs/menu.webp) | ![The Engineering Hub, where towers are researched](docs/research.webp) | ![The Training Ground, where goblins, orcs, trolls and shamans are trained](docs/training.webp) |

## How a match goes

| Build a maze | Hold off the wave | Towers follow their targets |
| :---: | :---: | :---: |
| ![A wall of Watchtowers and three Crossbows going up on the board](docs/build.gif) | ![Goblins and an orc walking round the wall and past the Crossbows](docs/defend.gif) | ![The Crossbows up close, turning after the goblins as they pass](docs/aim.gif) |

Everyone builds and picks creatures to send, then all waves set out at once. The
next ones follow when every board is clear:

![Two players side by side: picking a first wave, round 1, and the start of round 2](docs/phases.gif)

## Multiplayer with AppFold rooms

One player's copy of the game hosts the match, and AppFold relays messages
between the players:

```js
// Host a game, listed for others to find
const hosted = await AppFold.rooms.create({ maxPlayers: 4, open: true });

// Or join one from the list
const games = await AppFold.rooms.list();
const room = await AppFold.rooms.join({ id: games[0].id });

// Players send to the host, and the host broadcasts to everyone
room.send({ t: "u", k: creature });
hosted.host.broadcast({ t: "U", from: seat, k: creature, T: matchTime });
room.on("message", (data, from) => { /* from = sender's player number */ });
```

AppFold sign-in identifies the players (`room.players` is
`[{ id, userId, username }]`), so the game has no login or auth code.

Claude, ChatGPT (through the `https://appfold.ai/mcp` connector) or Bean,
AppFold's own agent, can build a multiplayer game like this through AppFold.
This one was built with Bean.

## Running it

```sh
npm install && npm run dev
```

Open `http://localhost:8080/?name=Grub` and `http://localhost:8080/?name=Snag`
in two tabs, host in one and join from the other. `dev/` stands in for
AppFold's rooms locally.

`http://localhost:8080/?match=2&name=User+1` and `?match=2&name=User+2` open
the match of two that AppFold Games would, without the title screen; `?match=1`
is a player alone.

## Licenses

Goblin Defend is released under the [MIT License](LICENSE). That covers the
code, the Blender scripts, the models in `assets/` and the portraits and
menu art in `_assets/`. The sounds are not ours: they are made from CC0 (public
domain) recordings, listed in [sounds/LICENSES.md](sounds/LICENSES.md).

Third-party code, copied into `src/vendor/three/` and bundled into `index.js`:

- **three.js** r181, MIT License, Copyright © 2010–2025 three.js authors.
  https://github.com/mrdoob/three.js

The title font, in `src/vendor/lilita-one/` with its license, is **Lilita One**,
SIL Open Font License 1.1, Copyright © 2011 Juan Montoreano, with Reserved Font
Name Lilita.

Tools used, not redistributed: Blender (GPL; files made with Blender are not
covered by its license) and gltfpack (part of meshoptimizer, MIT).

Every 3D model here is original. The ones in the game are built in code
(`src/models/`); the tower `.glb` in `assets/` was made in Blender for earlier versions.
No third-party models or textures are included.
