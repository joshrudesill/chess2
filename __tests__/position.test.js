import { createEmptyPosition } from "../features/chess/position";
import { resetPieceState, setPosition } from "../features/board/boardSlice";
import { buildPosition, makeStore, piece, PAWN, sq } from "../test-utils/chess";

test("the initial placeholder position retains its existing square format", () => {
  const position = createEmptyPosition();
  const another = createEmptyPosition();

  expect(position).toHaveLength(8);
  position.forEach((row, x) => {
    expect(row).toHaveLength(8);
    row.forEach((square, y) => {
      expect(square).toEqual({ id: x + y, x, y, piece: null });
    });
  });
  expect(another[0][0]).not.toBe(position[0][0]);
});

const calculatedPawn = () =>
  piece(PAWN, "e4", true, {
    hasMoved: true,
    legalMoves: [sq("e5")],
    legalMovesUpdated: true,
    pinned: true,
    pinDirection: 1,
  });

test("setting a position clears calculation flags without resetting castling rights", () => {
  const pawn = calculatedPawn();
  const store = makeStore([], {
    whiteKingCalculated: true,
    blackKingCalculated: true,
    whiteKingCanCastle: [false, true],
    blackKingCanCastle: [true, false],
  });

  store.dispatch(setPosition(buildPosition([pawn])));

  const state = store.getState().board;
  expect(state.whiteKingCalculated).toBe(false);
  expect(state.blackKingCalculated).toBe(false);
  expect(state.whiteKingCanCastle).toEqual([false, true]);
  expect(state.blackKingCanCastle).toEqual([true, false]);
  expect(state.position[4][4].piece).toMatchObject({
    hasMoved: true,
    legalMoves: [sq("e5")],
    legalMovesUpdated: false,
    pinned: false,
    pinDirection: null,
  });
});

test("resetting piece state also resets castling flags", () => {
  const store = makeStore([calculatedPawn()], {
    whiteKingCalculated: true,
    blackKingCalculated: true,
    whiteKingCanCastle: [false, false],
    blackKingCanCastle: [false, false],
  });

  store.dispatch(resetPieceState());

  const state = store.getState().board;
  expect(state.whiteKingCalculated).toBe(false);
  expect(state.blackKingCalculated).toBe(false);
  expect(state.whiteKingCanCastle).toEqual([true, true]);
  expect(state.blackKingCanCastle).toEqual([true, true]);
  expect(state.position[4][4].piece).toMatchObject({
    hasMoved: true,
    legalMoves: [sq("e5")],
    legalMovesUpdated: false,
    pinned: false,
    pinDirection: null,
  });
});
