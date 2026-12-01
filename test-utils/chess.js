import React from "react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider, useSelector } from "react-redux";
import { render } from "@testing-library/react";
import boardReducer, { setActivePiece } from "../features/board/boardSlice";
import King from "../components/pieces/king";
import Pawn from "../components/pieces/pawn";
import Rook from "../components/pieces/rook";
import Bishop from "../components/pieces/bishop";
import Knight from "../components/pieces/knight";
import Queen from "../components/pieces/queen";

export const KING = 0;
export const PAWN = 1;
export const ROOK = 2;
export const BISHOP = 3;
export const KNIGHT = 4;
export const QUEEN = 5;

const FILES = "abcdefgh";

// Board coordinates: x = row (0 = rank 8, 7 = rank 1), y = column (0 = file a).
export const sq = (name) => ({
  x: 8 - Number(name[1]),
  y: FILES.indexOf(name[0]),
});

export const an = (x, y) => `${FILES[y] ?? `[y=${y}]`}${8 - x}`;

let nextId = 1000;

export function piece(type, square, white, overrides = {}) {
  const { x, y } = typeof square === "string" ? sq(square) : square;
  return {
    type,
    x,
    y,
    white,
    hasMoved: false,
    id: nextId++,
    legalMoves: [],
    captured: false,
    legalMovesUpdated: false,
    pinned: false,
    pinDirection: null,
    ...overrides,
  };
}

export function emptyPosition() {
  const position = [];
  for (let i = 0; i < 8; i++) {
    const row = [];
    for (let j = 0; j < 8; j++) {
      row.push({ id: i + j, x: i, y: j, an: an(i, j), piece: null });
    }
    position.push(row);
  }
  return position;
}

export function buildPosition(pieces) {
  const position = emptyPosition();
  pieces.forEach((p) => {
    position[p.x][p.y].piece = p;
  });
  return position;
}

export function baseState(pieces, overrides = {}) {
  const init = JSON.parse(
    JSON.stringify(boardReducer(undefined, { type: "@@INIT" }))
  );
  const kingLocations = init.kingLocations;
  for (const p of pieces) {
    if (p.type === KING) kingLocations[p.white ? 0 : 1] = { x: p.x, y: p.y };
  }
  return {
    ...init,
    position: buildPosition(pieces),
    kingLocations,
    moveInTime: new Date().toISOString(),
    startTime: new Date().toISOString(),
    myTurn: true,
    white: true,
    firstMove: false,
    whiteKingCanCastle: [false, false],
    blackKingCanCastle: [false, false],
    ...overrides,
  };
}

export function makeStore(pieces, overrides = {}) {
  return configureStore({
    reducer: { board: boardReducer },
    preloadedState: { board: baseState(pieces, overrides) },
    middleware: (getDefault) =>
      getDefault({ serializableCheck: false, immutableCheck: false }),
  });
}

const COMPONENTS = {
  [KING]: King,
  [PAWN]: Pawn,
  [ROOK]: Rook,
  [BISHOP]: Bishop,
  [KNIGHT]: Knight,
  [QUEEN]: Queen,
};

function AllPieces() {
  const position = useSelector((s) => s.board.position);
  const els = [];
  position.forEach((row) =>
    row.forEach((square) => {
      const p = square.piece;
      if (p && COMPONENTS[p.type]) {
        const Component = COMPONENTS[p.type];
        els.push(
          <Component
            key={p.id}
            piece={p}
            activePiece={null}
            x={0}
            y={0}
            mouseDragging={false}
            onMouseDown={() => {}}
            onMouseUp={() => {}}
          />
        );
      }
    })
  );
  return <>{els}</>;
}

// Renders every piece with the real components so the app's actual
// legal-move calculation (incl. pins, checks, castling rights) runs.
export function playPosition(pieces, overrides = {}) {
  const store = makeStore(pieces, overrides);
  render(
    <Provider store={store} stabilityCheck="never">
      <AllPieces />
    </Provider>
  );
  return store;
}

export function pieceAt(store, name) {
  const { x, y } = sq(name);
  return store.getState().board.position[x][y].piece;
}

export function movesAn(store, name) {
  return pieceAt(store, name)
    .legalMoves.map((m) => an(m.x, m.y))
    .sort();
}

export function offBoardMoves(store) {
  const bad = [];
  store.getState().board.position.forEach((row) =>
    row.forEach((square) => {
      const p = square.piece;
      if (!p) return;
      p.legalMoves.forEach((m) => {
        if (m.x < 0 || m.x > 7 || m.y < 0 || m.y > 7) {
          bad.push({ piece: an(p.x, p.y), move: m });
        }
      });
    })
  );
  return bad;
}

export function selectPiece(store, name) {
  store.dispatch(setActivePiece(pieceAt(store, name)));
}

// Standard starting position, with the piece ids the server assigns
// (the rook ids 1/8/11/18 matter for castling bookkeeping).
export function standardGame() {
  const back = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];
  const blackIds = [11, 12, 13, 15, 14, 16, 17, 18];
  const whiteIds = [1, 2, 3, 5, 4, 6, 7, 8];
  const pieces = [];
  back.forEach((t, y) =>
    pieces.push(piece(t, { x: 0, y }, false, { id: blackIds[y] }))
  );
  for (let y = 0; y < 8; y++) {
    pieces.push(piece(PAWN, { x: 1, y }, false, { id: 30 + y }));
    pieces.push(piece(PAWN, { x: 6, y }, true, { id: 20 + y }));
  }
  back.forEach((t, y) =>
    pieces.push(piece(t, { x: 7, y }, true, { id: whiteIds[y] }))
  );
  return pieces;
}
