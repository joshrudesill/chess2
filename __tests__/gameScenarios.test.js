/**
 * Full game scenario tests: the opening position, check resolution,
 * checkmate detection and castling rights — all run through the real
 * piece components and the real store.
 *
 * All tests assert *standard chess behavior* — a failing test here
 * indicates a bug in the game logic, not in the test.
 */
import socket from "../socket";
import {
  KING,
  PAWN,
  ROOK,
  piece,
  playPosition,
  movesAn,
  offBoardMoves,
  standardGame,
} from "../test-utils/chess";

beforeEach(() => {
  socket.emit.mockClear();
  socket.emits.length = 0;
});

describe("the opening position", () => {
  const castleRights = {
    whiteKingCanCastle: [true, true],
    blackKingCanCastle: [true, true],
  };

  test("no piece is given a move outside the board", () => {
    const store = playPosition(standardGame(), castleRights);
    expect(offBoardMoves(store)).toEqual([]);
  });

  test("pawns, knights and back-rank pieces have the standard opening moves", () => {
    const store = playPosition(standardGame(), castleRights);

    expect(movesAn(store, "e2")).toEqual(["e3", "e4"]);
    expect(movesAn(store, "d7")).toEqual(["d5", "d6"]);
    expect(movesAn(store, "b1")).toEqual(["a3", "c3"]);
    expect(movesAn(store, "g8")).toEqual(["f6", "h6"]);
    expect(movesAn(store, "a1")).toEqual([]);
    expect(movesAn(store, "c8")).toEqual([]);
    expect(movesAn(store, "d1")).toEqual([]);
    expect(movesAn(store, "e1")).toEqual([]);
    expect(movesAn(store, "e8")).toEqual([]);
  });
});

describe("check", () => {
  test("when the king is checked, other pieces may only block or capture", () => {
    const store = playPosition([
      piece(KING, "e1", true, { hasMoved: true }),
      piece(KING, "h8", false, { hasMoved: true }),
      piece(ROOK, "a2", true, { hasMoved: true }),
      piece(ROOK, "e8", false, { hasMoved: true }),
    ]);

    // Only Re2 blocks the check from e8.
    expect(movesAn(store, "a2")).toEqual(["e2"]);
    // The king may not stay on the e-file.
    expect(movesAn(store, "e1")).toEqual(["d1", "d2", "f1", "f2"]);
    expect(store.getState().board.kingData.inCheck).toBe(true);
  });

  test("a back-rank mate is detected and reported", () => {
    playPosition([
      piece(KING, "g1", true, { hasMoved: true }),
      piece(PAWN, "f2", true),
      piece(PAWN, "g2", true),
      piece(PAWN, "h2", true),
      piece(KING, "h8", false, { hasMoved: true }),
      piece(ROOK, "e1", false, { hasMoved: true }),
    ]);

    expect(socket.emits).toContainEqual(["endGame", "checkmate"]);
  });
});

describe("castling rights during play", () => {
  test("castling on both sides is offered when both rights are available", () => {
    const store = playPosition(
      [
        piece(KING, "e1", true),
        piece(ROOK, "a1", true, { id: 1 }),
        piece(ROOK, "h1", true, { id: 8 }),
        piece(KING, "e8", false),
        piece(ROOK, "a8", false, { id: 11 }),
        piece(ROOK, "h8", false, { id: 18 }),
      ],
      {
        whiteKingCanCastle: [true, true],
        blackKingCanCastle: [true, true],
      }
    );

    const whiteKingMoves = movesAn(store, "e1");
    expect(whiteKingMoves).toContain("g1");
    expect(whiteKingMoves).toContain("c1");
  });

  test("long castling is not offered while the b1 knight is in the way", () => {
    const store = playPosition(
      [
        piece(KING, "e1", true),
        piece(ROOK, "a1", true, { id: 1 }),
        piece(4, "b1", true), // knight
        piece(KING, "e8", false, { hasMoved: true }),
      ],
      { whiteKingCanCastle: [true, false] }
    );

    expect(movesAn(store, "e1")).not.toContain("c1");
  });

  test("the king may not castle through an attacked square", () => {
    const store = playPosition(
      [
        piece(KING, "e1", true),
        piece(ROOK, "h1", true, { id: 8 }),
        piece(KING, "h8", false, { hasMoved: true }),
        piece(ROOK, "f8", false, { hasMoved: true }),
      ],
      { whiteKingCanCastle: [false, true] }
    );

    const kingMoves = movesAn(store, "e1");
    // f1 is attacked by the f8 rook, so neither f1 nor castling to g1 is legal.
    expect(kingMoves).not.toContain("f1");
    expect(kingMoves).not.toContain("g1");
  });

  test("a kingside rook that has moved disables only short castling", () => {
    const store = playPosition(
      [
        piece(KING, "e8", false),
        piece(ROOK, "a8", false, { id: 11 }),
        piece(ROOK, "h8", false, { id: 18, hasMoved: true }),
        piece(KING, "e1", true, { hasMoved: true }),
      ],
      { blackKingCanCastle: [true, true] }
    );

    const kingMoves = movesAn(store, "e8");
    expect(kingMoves).toContain("c8"); // queenside rook never moved
    expect(kingMoves).not.toContain("g8"); // kingside rook has moved
  });
});
