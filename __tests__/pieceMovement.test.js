/**
 * Legal-move generation tests. These render the real piece components
 * against a real Redux store, so the app's actual calculation pipeline
 * runs (king rays, pins, protection, castling bookkeeping).
 *
 * All tests assert *standard chess behavior* — a failing test here
 * indicates a bug in the game logic, not in the test.
 */
import {
  KING,
  PAWN,
  ROOK,
  BISHOP,
  KNIGHT,
  QUEEN,
  piece,
  playPosition,
  movesAn,
} from "../test-utils/chess";

const whiteKingH1 = () => piece(KING, "h1", true, { hasMoved: true });
const blackKingA8 = () => piece(KING, "a8", false, { hasMoved: true });
const blackKingH8 = () => piece(KING, "h8", false, { hasMoved: true });

describe("pawn moves", () => {
  test("unmoved white pawn on e2 can advance one or two squares", () => {
    const store = playPosition([
      whiteKingH1(),
      blackKingA8(),
      piece(PAWN, "e2", true),
    ]);
    expect(movesAn(store, "e2")).toEqual(["e3", "e4"]);
  });

  test("unmoved black pawn on e7 can advance one or two squares", () => {
    const store = playPosition([
      whiteKingH1(),
      blackKingA8(),
      piece(PAWN, "e7", false),
    ]);
    expect(movesAn(store, "e7")).toEqual(["e5", "e6"]);
  });

  test("a pawn that has moved advances a single square", () => {
    const store = playPosition([
      whiteKingH1(),
      blackKingA8(),
      piece(PAWN, "e4", true, { hasMoved: true }),
    ]);
    expect(movesAn(store, "e4")).toEqual(["e5"]);
  });

  test("a blocked pawn has no forward moves", () => {
    const store = playPosition([
      whiteKingH1(),
      blackKingA8(),
      piece(PAWN, "e2", true),
      piece(PAWN, "e3", false, { hasMoved: true }),
    ]);
    expect(movesAn(store, "e2")).toEqual([]);
    expect(movesAn(store, "e3")).toEqual([]);
  });

  test("a pawn whose double-step square is occupied advances only one", () => {
    const store = playPosition([
      whiteKingH1(),
      blackKingA8(),
      piece(PAWN, "e2", true),
      piece(PAWN, "e4", false, { hasMoved: true }),
    ]);
    expect(movesAn(store, "e2")).toEqual(["e3"]);
  });

  test("a pawn captures diagonally", () => {
    const store = playPosition([
      whiteKingH1(),
      blackKingA8(),
      piece(PAWN, "e4", true, { hasMoved: true }),
      piece(PAWN, "e5", false, { hasMoved: true }),
      piece(PAWN, "d5", false, { hasMoved: true }),
      piece(PAWN, "f5", false, { hasMoved: true }),
    ]);
    expect(movesAn(store, "e4")).toEqual(["d5", "f5"]);
  });

  test("edge pawns never get moves outside the board", () => {
    const store = playPosition([
      whiteKingH1(),
      blackKingA8(),
      piece(PAWN, "a2", true),
      piece(PAWN, "h2", true),
    ]);
    expect(movesAn(store, "a2")).toEqual(["a3", "a4"]);
    expect(movesAn(store, "h2")).toEqual(["h3", "h4"]);
  });

  test("a pawn can capture en passant", () => {
    const store = playPosition(
      [
        whiteKingH1(),
        blackKingA8(),
        piece(PAWN, "e5", true, { hasMoved: true }),
        piece(PAWN, "d5", false, { hasMoved: true }),
      ],
      {
        enPassant: {
          possible: true,
          white: false,
          pawnLocation: [3, 3], // d5
          attackSquare: [2, 3], // d6
        },
      }
    );
    expect(movesAn(store, "e5")).toEqual(["d6", "e6"]);
  });

  test("a pawn pinned on a diagonal cannot advance", () => {
    const store = playPosition([
      piece(KING, "e1", true, { hasMoved: true }),
      blackKingH8(),
      piece(PAWN, "d2", true),
      piece(BISHOP, "b4", false, { hasMoved: true }),
    ]);
    expect(movesAn(store, "d2")).toEqual([]);
  });
});

describe("knight moves", () => {
  test("a knight in the center has eight moves", () => {
    const store = playPosition([
      whiteKingH1(),
      blackKingA8(),
      piece(KNIGHT, "d4", true, { hasMoved: true }),
    ]);
    expect(movesAn(store, "d4")).toEqual([
      "b3",
      "b5",
      "c2",
      "c6",
      "e2",
      "e6",
      "f3",
      "f5",
    ]);
  });

  test("a knight in the corner has two moves", () => {
    const store = playPosition([
      whiteKingH1(),
      blackKingA8(),
      piece(KNIGHT, "a1", true, { hasMoved: true }),
    ]);
    expect(movesAn(store, "a1")).toEqual(["b3", "c2"]);
  });

  test("a knight cannot land on a friendly piece", () => {
    const store = playPosition([
      whiteKingH1(),
      blackKingA8(),
      piece(KNIGHT, "g1", true),
      piece(PAWN, "e2", true),
    ]);
    expect(movesAn(store, "g1")).toEqual(["f3", "h3"]);
  });

  test("a pinned knight cannot move at all", () => {
    const store = playPosition([
      piece(KING, "e1", true, { hasMoved: true }),
      blackKingA8(),
      piece(KNIGHT, "e2", true, { hasMoved: true }),
      piece(ROOK, "e8", false, { hasMoved: true }),
    ]);
    expect(movesAn(store, "e2")).toEqual([]);
  });
});

describe("rook moves", () => {
  test("a rook on an open board has fourteen moves", () => {
    const store = playPosition([
      whiteKingH1(),
      blackKingH8(),
      piece(ROOK, "d4", true, { hasMoved: true }),
    ]);
    expect(movesAn(store, "d4")).toEqual([
      "a4",
      "b4",
      "c4",
      "d1",
      "d2",
      "d3",
      "d5",
      "d6",
      "d7",
      "d8",
      "e4",
      "f4",
      "g4",
      "h4",
    ]);
  });

  test("a rook is blocked by friendly pieces and captures enemies", () => {
    const store = playPosition([
      whiteKingH1(),
      blackKingH8(),
      piece(ROOK, "d4", true, { hasMoved: true }),
      piece(PAWN, "d6", true, { hasMoved: true }),
      piece(PAWN, "g4", false, { hasMoved: true }),
    ]);
    expect(movesAn(store, "d4")).toEqual([
      "a4",
      "b4",
      "c4",
      "d1",
      "d2",
      "d3",
      "d5",
      "e4",
      "f4",
      "g4",
    ]);
  });

  test("a rook pinned along a file can still move on that file", () => {
    const store = playPosition([
      piece(KING, "e1", true, { hasMoved: true }),
      blackKingA8(),
      piece(ROOK, "e4", true, { hasMoved: true }),
      piece(ROOK, "e8", false, { hasMoved: true }),
    ]);
    expect(movesAn(store, "e4")).toEqual(["e2", "e3", "e5", "e6", "e7", "e8"]);
  });

  test("a rook pinned on a diagonal cannot move", () => {
    const store = playPosition([
      piece(KING, "e1", true, { hasMoved: true }),
      blackKingH8(),
      piece(ROOK, "d2", true, { hasMoved: true }),
      piece(BISHOP, "c3", false, { hasMoved: true }),
    ]);
    expect(movesAn(store, "d2")).toEqual([]);
  });
});

describe("bishop moves", () => {
  test("a bishop on an open board has thirteen moves", () => {
    const store = playPosition([
      whiteKingH1(),
      piece(KING, "b8", false, { hasMoved: true }),
      piece(BISHOP, "d4", true, { hasMoved: true }),
    ]);
    expect(movesAn(store, "d4")).toEqual([
      "a1",
      "a7",
      "b2",
      "b6",
      "c3",
      "c5",
      "e3",
      "e5",
      "f2",
      "f6",
      "g1",
      "g7",
      "h8",
    ]);
  });

  test("a bishop pinned along a file cannot move", () => {
    const store = playPosition([
      piece(KING, "e1", true, { hasMoved: true }),
      blackKingH8(),
      piece(BISHOP, "e3", true, { hasMoved: true }),
      piece(ROOK, "e8", false, { hasMoved: true }),
    ]);
    expect(movesAn(store, "e3")).toEqual([]);
  });
});

describe("queen moves", () => {
  test("a queen on an open board has twenty-seven moves", () => {
    const store = playPosition([
      whiteKingH1(),
      piece(KING, "b8", false, { hasMoved: true }),
      piece(QUEEN, "d4", true, { hasMoved: true }),
    ]);
    const moves = movesAn(store, "d4");
    expect(moves).toHaveLength(27);
    expect(moves).toEqual(
      expect.arrayContaining(["a4", "h4", "d1", "d8", "a1", "h8", "a7", "g1"])
    );
  });

  test("a queen pinned on a diagonal may only move along the pin line", () => {
    const store = playPosition([
      piece(KING, "e1", true, { hasMoved: true }),
      blackKingH8(),
      piece(QUEEN, "d2", true, { hasMoved: true }),
      piece(BISHOP, "b4", false, { hasMoved: true }),
    ]);
    expect(movesAn(store, "d2")).toEqual(["b4", "c3"]);
  });
});

describe("king moves", () => {
  test("a lone king in the center has eight moves", () => {
    const store = playPosition([
      piece(KING, "d4", true, { hasMoved: true }),
      blackKingH8(),
    ]);
    expect(movesAn(store, "d4")).toEqual([
      "c3",
      "c4",
      "c5",
      "d3",
      "d5",
      "e3",
      "e4",
      "e5",
    ]);
  });

  test("a king cannot step into a rook's line", () => {
    const store = playPosition([
      piece(KING, "e4", true, { hasMoved: true }),
      blackKingH8(),
      piece(ROOK, "a5", false, { hasMoved: true }),
    ]);
    expect(movesAn(store, "e4")).toEqual(["d3", "d4", "e3", "f3", "f4"]);
  });

  test("a king cannot step onto a square attacked by a pawn", () => {
    const store = playPosition([
      piece(KING, "e4", true, { hasMoved: true }),
      blackKingH8(),
      piece(PAWN, "d6", false, { hasMoved: true }),
    ]);
    // d6 pawn attacks c5 and e5; d5 (in front of the pawn) is safe.
    expect(movesAn(store, "e4")).toEqual([
      "d3",
      "d4",
      "d5",
      "e3",
      "f3",
      "f4",
      "f5",
    ]);
  });

  test("a king cannot capture a defended piece", () => {
    const store = playPosition([
      piece(KING, "e4", true, { hasMoved: true }),
      blackKingH8(),
      piece(PAWN, "e5", false, { hasMoved: true }),
      piece(KNIGHT, "d7", false, { hasMoved: true }),
    ]);
    expect(movesAn(store, "e4")).not.toContain("e5");
  });
});
