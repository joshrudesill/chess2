/**
 * Tests for the boardSlice reducers that apply moves during a game:
 * plain moves, captures, castling, promotion, en passant, notation,
 * and check bookkeeping.
 *
 * All tests assert *standard chess behavior* — a failing test here
 * indicates a bug in the game logic, not in the test.
 */
import {
  changePieceAtSquare,
  capturePiece,
  castleKing,
  transformPieceOnPromotion,
  setLegalMoves,
  setKingCanCastle,
  checkKing,
  recheckLegalMoves,
} from "../features/board/boardSlice";
import socket from "../socket";
import {
  KING,
  PAWN,
  ROOK,
  KNIGHT,
  piece,
  sq,
  makeStore,
  pieceAt,
  selectPiece,
} from "../test-utils/chess";

const board = (store) => store.getState().board;

beforeEach(() => {
  socket.emit.mockClear();
  socket.emits.length = 0;
});

const emitsOf = (event) => socket.emits.filter((c) => c[0] === event);

describe("changePieceAtSquare (quiet moves)", () => {
  test("moves a knight g1 -> f3 and records notation Nf3", () => {
    const store = makeStore([piece(KNIGHT, "g1", true)]);
    selectPiece(store, "g1");
    store.dispatch(changePieceAtSquare(sq("f3")));

    const b = board(store);
    expect(pieceAt(store, "g1")).toBeNull();
    expect(pieceAt(store, "f3")).toMatchObject({
      type: KNIGHT,
      x: 5,
      y: 5,
      hasMoved: true,
    });
    expect(b.notation).toEqual(["Nf3"]);
    expect(b.lastMove).toEqual([7, 6, 5, 5]);
    expect(b.myTurn).toBe(false);
    const [move] = emitsOf("pieceMove");
    expect(move).toBeDefined();
    expect(move[4]).toBe("Nf3");
    expect(move[5]).toEqual([7, 6, 5, 5]);
    expect(move[6]).toBeNull();
  });

  test("pawn move e2 -> e4 records notation e4 and enables en passant on e3", () => {
    const store = makeStore([piece(PAWN, "e2", true)]);
    selectPiece(store, "e2");
    store.dispatch(changePieceAtSquare(sq("e4")));

    const b = board(store);
    expect(b.notation).toEqual(["e4"]);
    expect(b.enPassant).toEqual({
      possible: true,
      white: true,
      pawnLocation: [4, 4],
      attackSquare: [5, 4], // e3
    });
  });

  test("black pawn move d7 -> d5 enables en passant on d6", () => {
    const store = makeStore([piece(PAWN, "d7", false)]);
    selectPiece(store, "d7");
    store.dispatch(changePieceAtSquare(sq("d5")));

    expect(board(store).enPassant).toEqual({
      possible: true,
      white: false,
      pawnLocation: [3, 3],
      attackSquare: [2, 3], // d6
    });
  });

  test("single pawn step does not enable en passant", () => {
    const store = makeStore([piece(PAWN, "e2", true)]);
    selectPiece(store, "e2");
    store.dispatch(changePieceAtSquare(sq("e3")));

    expect(board(store).enPassant.possible).toBe(false);
  });

  test("two rooks on the same file are disambiguated by rank (R1a3)", () => {
    const shared = sq("a3");
    const store = makeStore([
      piece(ROOK, "a1", true, { legalMoves: [shared, sq("a2")] }),
      piece(ROOK, "a5", true, { legalMoves: [shared, sq("a4")] }),
    ]);
    selectPiece(store, "a1");
    store.dispatch(changePieceAtSquare(shared));

    expect(board(store).notation).toEqual(["R1a3"]);
  });

  test("two rooks on the same rank are disambiguated by file (Rad4)", () => {
    const shared = sq("d4");
    const store = makeStore([
      piece(ROOK, "a4", true, { legalMoves: [shared, sq("b4")] }),
      piece(ROOK, "h4", true, { legalMoves: [shared, sq("g4")] }),
    ]);
    selectPiece(store, "a4");
    store.dispatch(changePieceAtSquare(shared));

    expect(board(store).notation).toEqual(["Rad4"]);
  });
});

describe("capturePiece", () => {
  test("knight captures a pawn: board, notation and taken pieces update", () => {
    const store = makeStore([
      piece(KNIGHT, "f3", true),
      piece(PAWN, "e5", false),
    ]);
    selectPiece(store, "f3");
    store.dispatch(
      capturePiece({ toBeCaptured: pieceAt(store, "e5"), enPassant: false })
    );

    const b = board(store);
    expect(pieceAt(store, "f3")).toBeNull();
    expect(pieceAt(store, "e5")).toMatchObject({ type: KNIGHT, white: true });
    expect(b.notation).toEqual(["Nxe5"]);
    expect(b.takenPieces).toEqual([{ white: false, type: PAWN }]);
    const [move] = emitsOf("pieceMove");
    expect(move).toBeDefined();
    expect(move[4]).toBe("Nxe5");
    expect(move[5]).toEqual([5, 5, 3, 4]);
    expect(move[6]).toEqual({ white: false, type: PAWN });
  });

  test("pawn capture uses file prefix (exd5)", () => {
    const store = makeStore([
      piece(PAWN, "e4", true, { hasMoved: true }),
      piece(PAWN, "d5", false, { hasMoved: true }),
    ]);
    selectPiece(store, "e4");
    store.dispatch(
      capturePiece({ toBeCaptured: pieceAt(store, "d5"), enPassant: false })
    );

    expect(board(store).notation).toEqual(["exd5"]);
    expect(pieceAt(store, "d5")).toMatchObject({ type: PAWN, white: true });
  });

  test("en passant capture: capturing pawn lands on d6 and captured pawn is removed", () => {
    const store = makeStore([
      piece(PAWN, "e5", true, { hasMoved: true }),
      piece(PAWN, "d5", false, { hasMoved: true }),
    ]);
    selectPiece(store, "e5");
    store.dispatch(
      capturePiece({ toBeCaptured: pieceAt(store, "d5"), enPassant: true })
    );

    expect(pieceAt(store, "d6")).toMatchObject({
      type: PAWN,
      white: true,
      x: 2,
      y: 3,
    });
    expect(pieceAt(store, "d5")).toBeNull();
    expect(pieceAt(store, "e5")).toBeNull();
    expect(board(store).takenPieces).toEqual([{ white: false, type: PAWN }]);
  });

  test("en passant capture is written as exd6 (destination square, not pawn square)", () => {
    const store = makeStore([
      piece(PAWN, "e5", true, { hasMoved: true }),
      piece(PAWN, "d5", false, { hasMoved: true }),
    ]);
    selectPiece(store, "e5");
    store.dispatch(
      capturePiece({ toBeCaptured: pieceAt(store, "d5"), enPassant: true })
    );

    expect(board(store).notation).toEqual(["exd6"]);
  });

  test("capturing into the last rank starts a promotion", () => {
    const store = makeStore([
      piece(PAWN, "b7", true, { hasMoved: true }),
      piece(ROOK, "a8", false),
    ]);
    selectPiece(store, "b7");
    store.dispatch(
      capturePiece({ toBeCaptured: pieceAt(store, "a8"), enPassant: false })
    );

    const b = board(store);
    expect(b.promotionOpen).toBe(true);
    expect(b.promotionCapture).toMatchObject({ type: ROOK, white: false });
    expect(pieceAt(store, "a8")).toMatchObject({ type: 6, white: true });
    expect(pieceAt(store, "b7")).toBeNull();
    expect(b.takenPieces).toEqual([{ white: false, type: ROOK }]);
    // The move is not sent until the promotion piece is chosen.
    expect(socket.emit).not.toHaveBeenCalled();
  });
});

describe("castleKing", () => {
  test("white castles short: king to g1, rook to f1, notation O-O", () => {
    const store = makeStore([
      piece(KING, "e1", true),
      piece(ROOK, "h1", true, { id: 8 }),
    ]);
    store.dispatch(castleKing({ white: true, short: true }));

    expect(pieceAt(store, "g1")).toMatchObject({ type: KING, hasMoved: true });
    expect(pieceAt(store, "f1")).toMatchObject({ type: ROOK, hasMoved: true });
    expect(pieceAt(store, "e1")).toBeNull();
    expect(pieceAt(store, "h1")).toBeNull();
    const b = board(store);
    expect(b.notation).toEqual(["O-O"]);
    expect(b.lastMove).toEqual([7, 4, 7, 6]);
  });

  test("black castles long: king to c8, rook to d8, notation O-O-O", () => {
    const store = makeStore([
      piece(KING, "e8", false),
      piece(ROOK, "a8", false, { id: 11 }),
    ]);
    store.dispatch(castleKing({ white: false, short: false }));

    expect(pieceAt(store, "c8")).toMatchObject({ type: KING, white: false });
    expect(pieceAt(store, "d8")).toMatchObject({ type: ROOK, white: false });
    expect(pieceAt(store, "e8")).toBeNull();
    expect(pieceAt(store, "a8")).toBeNull();
    expect(board(store).notation).toEqual(["O-O-O"]);
  });
});

describe("promotion", () => {
  test("pawn reaching the last rank opens the promotion dialog without sending the move", () => {
    const store = makeStore([piece(PAWN, "a7", true, { hasMoved: true })]);
    selectPiece(store, "a7");
    store.dispatch(changePieceAtSquare(sq("a8")));

    const b = board(store);
    expect(b.promotionOpen).toBe(true);
    expect(pieceAt(store, "a8")).toMatchObject({ type: 6 });
    expect(socket.emit).not.toHaveBeenCalled();
  });

  test("choosing a queen finishes the promotion and sends the move", () => {
    const store = makeStore([piece(PAWN, "a7", true, { hasMoved: true })]);
    selectPiece(store, "a7");
    store.dispatch(changePieceAtSquare(sq("a8")));
    store.dispatch(
      transformPieceOnPromotion({ ...sq("a8"), pieceType: 5 })
    );

    const b = board(store);
    expect(pieceAt(store, "a8")).toMatchObject({ type: 5 });
    expect(b.promotionOpen).toBe(false);
    expect(b.notation[b.notation.length - 1]).toMatch(/^a8=?Q$/);
    const [move] = emitsOf("pieceMove");
    expect(move).toBeDefined();
    expect(move[4]).toMatch(/^a8=?Q$/);
  });

  test("promotion also works in engine mode", () => {
    const store = makeStore([piece(PAWN, "a7", true, { hasMoved: true })], {
      engine: { active: true, moveHistory: [], engineTurn: false },
    });
    selectPiece(store, "a7");
    store.dispatch(changePieceAtSquare(sq("a8")));

    expect(() =>
      store.dispatch(transformPieceOnPromotion({ ...sq("a8"), pieceType: 5 }))
    ).not.toThrow();
    expect(pieceAt(store, "a8")).toMatchObject({ type: 5 });
  });
});

describe("castling rights bookkeeping", () => {
  test("setLegalMoves offers both castle squares when both rights are available", () => {
    const king = piece(KING, "e1", true);
    const store = makeStore([king], {
      whiteKingCanCastle: [true, true],
    });
    store.dispatch(setLegalMoves({ piece: king, moves: [sq("e2")] }));

    const moves = pieceAt(store, "e1").legalMoves;
    expect(moves).toContainEqual(sq("g1")); // short
    expect(moves).toContainEqual(sq("c1")); // long
    expect(moves).toContainEqual(sq("e2"));
  });

  test("setLegalMoves offers only the long castle when short is unavailable", () => {
    const king = piece(KING, "e1", true);
    const store = makeStore([king], {
      whiteKingCanCastle: [true, false],
    });
    store.dispatch(setLegalMoves({ piece: king, moves: [sq("e2")] }));

    const moves = pieceAt(store, "e1").legalMoves;
    expect(moves).toContainEqual(sq("c1"));
    expect(moves).not.toContainEqual(sq("g1"));
  });

  test("revoking the short castle right removes g1 from the king's moves", () => {
    const king = piece(KING, "e1", true, {
      legalMoves: [sq("e2"), sq("g1")],
    });
    const store = makeStore([king], { whiteKingCanCastle: [false, true] });
    store.dispatch(
      setKingCanCastle({ white: true, canCastle: false, short: true })
    );

    const moves = pieceAt(store, "e1").legalMoves;
    expect(moves).toContainEqual(sq("e2"));
    expect(moves).not.toContainEqual(sq("g1"));
  });
});

describe("checkKing", () => {
  test("white king in check loses castle moves and the x-ray escape square", () => {
    const king = piece(KING, "e1", true, {
      legalMoves: [sq("c1"), sq("g1"), sq("d1"), sq("d2")],
    });
    // Black rook on h1 checks along the first rank (direction 7 = towards d1).
    const checker = piece(ROOK, "h1", false, { hasMoved: true });
    const store = makeStore([king, checker], {
      whiteKingCanCastle: [true, true],
    });
    store.dispatch(
      checkKing({
        piece: pieceAt(store, "h1"),
        squares: [sq("f1"), sq("g1"), sq("h1")],
        direction: 7,
      })
    );

    const b = board(store);
    expect(b.kingData).toMatchObject({ inCheck: true, white: true });
    expect(b.whiteKingCanCastle).toEqual([false, false]);
    const moves = pieceAt(store, "e1").legalMoves;
    expect(moves).not.toContainEqual(sq("c1"));
    expect(moves).not.toContainEqual(sq("g1"));
    // d1 is still attacked through the king (x-ray) so it must be removed.
    expect(moves).not.toContainEqual(sq("d1"));
    expect(moves).toContainEqual(sq("d2"));
  });

  test("black king in check loses castle moves and the x-ray escape square", () => {
    const king = piece(KING, "e8", false, {
      legalMoves: [sq("c8"), sq("g8"), sq("f8"), sq("d7")],
    });
    // White rook on a8 checks along the eighth rank (direction 3 = towards f8).
    const checker = piece(ROOK, "a8", true, { hasMoved: true });
    const store = makeStore([king, checker], {
      blackKingCanCastle: [true, true],
    });
    store.dispatch(
      checkKing({
        piece: pieceAt(store, "a8"),
        squares: [sq("b8"), sq("c8"), sq("d8"), sq("a8")],
        direction: 3,
      })
    );

    const b = board(store);
    expect(b.blackKingCanCastle).toEqual([false, false]);
    const moves = pieceAt(store, "e8").legalMoves;
    // f8 is attacked through the king (x-ray).
    expect(moves).not.toContainEqual(sq("f8"));
    expect(moves).not.toContainEqual(sq("c8"));
    expect(moves).not.toContainEqual(sq("g8"));
    expect(moves).toContainEqual(sq("d7"));
  });
});

describe("recheckLegalMoves", () => {
  test("restricts the checked side's pieces to blocking squares", () => {
    const king = piece(KING, "e1", true, {
      hasMoved: true,
      legalMoves: [sq("d1")],
    });
    const knight = piece(KNIGHT, "g1", true, {
      legalMoves: [sq("e2"), sq("h3")],
    });
    const store = makeStore([king, knight], {
      kingData: {
        inCheck: true,
        checkingPiece: null,
        squaresToBeBlocked: [sq("e2")],
        white: true,
      },
    });
    store.dispatch(recheckLegalMoves());

    expect(pieceAt(store, "g1").legalMoves).toEqual([sq("e2")]);
    expect(pieceAt(store, "e1").legalMoves).toEqual([sq("d1")]);
    expect(emitsOf("endGame")).toEqual([]);
  });

  test("declares checkmate when no block, capture or king move exists", () => {
    const king = piece(KING, "e1", true, { hasMoved: true, legalMoves: [] });
    const knight = piece(KNIGHT, "g1", true, { legalMoves: [sq("h3")] });
    const store = makeStore([king, knight], {
      kingData: {
        inCheck: true,
        checkingPiece: null,
        squaresToBeBlocked: [sq("e2")],
        white: true,
      },
    });
    store.dispatch(recheckLegalMoves());

    expect(socket.emits).toContainEqual(["endGame", "checkmate"]);
  });
});
