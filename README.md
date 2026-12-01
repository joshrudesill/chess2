# Chess 2
A portfolio project built for playing chess online vs anyone in the world, or for playing against a [Chess Engine](https://github.com/nmrugg/stockfish.js). The name comes from a common joke in the online chess world where players will often criticize chess as if it were a modern game with updates.
##
<image src= "assets/Frame2.svg" width=250></image>
##
- *"When is chess 2 coming out"* 

## Features
#### Live Online Chess 
- Play online against anyone in the world with <100ms move delay.
- Matchmaking for finding other players looking to play
- Your session and games are saved when leaving and returning to the site
#### Play Against a Chess engine
- Play against [Stockfish 11](https://github.com/nmrugg/stockfish.js), one of the best Chess engines in the world
#### Coming soon
- Play chess variants such as Chess960 and Chess 2, a variant created by me for this project.

## Technical Details
### Front-End
- Built using [React](https://reactjs.org/) and [Next.js](nextjs.org)
- Styled using [Tailwind](https://tailwindcss.com/)
- Chess Engine is [Stockfish.js](https://github.com/nmrugg/stockfish.js) which is a WASM implementation of the [Stockfish](https://github.com/official-stockfish/Stockfish) engine.
- State is managed by [Redux-Toolkit](https://redux-toolkit.js.org/) and [react-redux](https://react-redux.js.org/)
- Websocket connecting uses [Socket.io](socket.io)
- Sound managed with [use-sound](https://github.com/joshwcomeau/use-sound)
### Server-Side
- Server is built using [Expressjs](https://expressjs.com/) and Node.js
- Database is [MongoDB](https://www.mongodb.com/) which is used for game state persistence and session management
- [Socket.io](socket.io) is used to create and manage Websocket connections
- [Redis](https://redis.com/) is used as an adapter for the websocket connections.
- [Mongoose](https://mongoosejs.com/) used as an ORM

## Local development with Docker

Install and start Docker Desktop (including Docker Compose). Keep the two
repositories next to each other:

```text
chess2/
  chess2/          # this frontend repository
  chess2server/    # backend repository and docker-compose.yml
```

From the parent directory containing both repositories:

```sh
docker compose -f chess2server/docker-compose.yml up --build --wait --wait-timeout 300
```

Open http://localhost:3000. The backend is available at http://localhost:8080
(its `/` route returns `Hello`). No hosted services, credentials, or host Node.js
installation are needed. For a human match, use two separate browser profiles
or a normal window and an incognito window so each player has a separate session.

The Compose file starts Next.js in development mode, the Express/Socket.IO
server, MongoDB, and Redis. Source files are bind-mounted: Next.js hot reloads,
and Node's watch mode restarts the backend after changes. Dependencies and Next.js
build output stay in container-only volumes. MongoDB and Redis use persistent
named volumes. Only the two application ports are published, bound to localhost;
the databases are reachable only inside the Compose network.

```sh
# Follow logs
docker compose -f chess2server/docker-compose.yml logs -f

# Stop containers without removing saved data
docker compose -f chess2server/docker-compose.yml down

# After changing package.json/package-lock.json, rebuild and refresh dependency volumes
docker compose -f chess2server/docker-compose.yml up --build --renew-anon-volumes -d

# Delete ALL local database data as well as container-only dependency/build volumes
docker compose -f chess2server/docker-compose.yml down --volumes
```

The browser uses `NEXT_PUBLIC_SERVER_URL=http://localhost:8080`; do not replace
this with the Docker service name, which the browser cannot resolve. Outside
Compose the existing hosted frontend default is unchanged; set this variable
to use a different backend and restart Next.js. The backend reads `MONGODB_URI`
and `REDIS_URL`, defaulting to localhost when not set.

This is a local-only, unauthenticated setup, not a production deployment.
The frontend uses Node 26 LTS, Next.js 16 (Pages Router), React 19, Tailwind CSS 4,
and Flowbite React 0.12. The backend also uses Node 26 LTS, with Express 5,
Mongoose 9, the MongoDB 7 driver, Redis 6 client, and Socket.IO 4.
Do not expose these services to the internet.

The MongoDB 6.0 and Redis 7.2 server images and existing data volumes are unchanged;
upgrading the database servers is a separate migration. The Redis client explicitly
uses RESP2 to retain the previous Socket.IO adapter protocol behavior.

### Frontend checks and styling

Run the chess tests with `npm test` from this directory. The suite currently
includes failing tests for existing chess bugs.

The incremental chess-logic extraction starts in
[`features/chess/position.js`](./features/chess/position.js). It uses the
existing 8x8 `[row][column]` position representation; server-created squares
also have an `an` algebraic name. A square is `{ id, x, y, piece, an? }`:
`x` is the row (0 is rank 8), `y` is the column (0 is file a), and `piece`
is null or an object containing `type`, `x`, `y`, `white`, `id`, `hasMoved`,
`captured`, `legalMoves`, `legalMovesUpdated`, `pinned` and `pinDirection`.
Piece types are 0 king, 1 pawn, 2 rook, 3 bishop, 4 knight, 5 queen and 6
pending promotion. Moves in `legalMoves` are `{ x, y }` coordinates.

The position alone is not the full game state. The board slice separately
stores `whiteKingCanCastle` and `blackKingCanCastle` arrays (long, short),
`enPassant`, `kingLocations`, `kingData`, `lastMove` and promotion state.
`white` and `myTurn` represent the local player's perspective, rather than a
standalone side-to-move field. These existing fields and the server's position
format remain unchanged in this first step.

The current module API is `createEmptyPosition()`, which creates the same
empty placeholder board as before, and `resetPieceCalculations(position)`,
which mutates the existing calculation flags. This mutating helper is a
transitional API for the existing reducers, not the eventual pure rules API.
Later steps can add `getLegalMoves(game, square)`, `applyMove(game, move)` and
`getGameStatus(game)` after a complete game-state representation is introduced.
Those functions do not exist yet; move generation and application remain in
the components and board slice.

Run lint and the production build in an isolated container without interrupting
the development server:

```sh
docker compose -f chess2server/docker-compose.yml run --rm --no-deps \
  -e NODE_ENV=production frontend sh -c 'npm run lint && npm run build'
```

Lint uses ESLint 9 because the current Next.js lint plugins do not support
ESLint 10. It retains the previous pages/components scope and exhaustive-deps
setting. The new React Compiler ref-access and state-in-effect rules are disabled
in [eslint.config.mjs](./eslint.config.mjs); enabling them would require a separate
refactor of the existing rendering and effects. React Compiler is not enabled.

Tailwind 4 configuration and Flowbite integration live in
[styles/globals.css](./styles/globals.css), using `@tailwindcss/postcss`.
Flowbite React's packaged theme files are scanned directly for utility classes,
so no generated Flowbite class-list files or extra build watcher are required.

## Notes
This project was built to serve as a portfolio project showing off my fullstack capabilities. I am currently looking for a job in web development so I wanted this project to be as close as I can get to a real production level application. As of writing this, I am still finishing up development of this project.
### For any inquiries please email **joshrudesill@gmail.com**
