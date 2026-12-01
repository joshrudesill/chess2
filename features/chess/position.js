/**
 * The existing position is an 8x8 array indexed by [x][y]: x is the row
 * (0 = rank 8) and y is the column (0 = file a). Squares contain x, y,
 * id and piece, and server positions also contain an algebraic name `an`.
 * A piece contains its type, coordinates, color, move history and cached
 * move-calculation fields. Type 6 is used while promotion is pending.
 *
 * This module describes the current representation, not a complete game:
 * castling, en passant, turn and other state remain in the board slice.
 */

export function createEmptyPosition() {
  const position = [];
  for (let x = 0; x < 8; x++) {
    const row = [];
    for (let y = 0; y < 8; y++) {
      row.push({ id: x + y, x, y, piece: null });
    }
    position.push(row);
  }
  return position;
}

// Mutates the position, matching the existing reducer behavior.
export function resetPieceCalculations(position) {
  position.forEach((row) => {
    row.forEach((square) => {
      if (square.piece !== null) {
        square.piece.legalMovesUpdated = false;
        square.piece.pinned = false;
        square.piece.pinDirection = null;
      }
    });
  });
}
