// Chess piece types
export const PIECES = {
  KING: 'king', QUEEN: 'queen', ROOK: 'rook',
  BISHOP: 'bishop', KNIGHT: 'knight', PAWN: 'pawn'
};
export const COLORS = { WHITE: 'white', BLACK: 'black' };

export function createInitialBoard() {
  const board = Array(8).fill(null).map(() => Array(8).fill(null));
  const backRow = [PIECES.ROOK, PIECES.KNIGHT, PIECES.BISHOP, PIECES.QUEEN,
                   PIECES.KING, PIECES.BISHOP, PIECES.KNIGHT, PIECES.ROOK];
  backRow.forEach((type, col) => {
    board[0][col] = { type, color: COLORS.BLACK, id: `b-${type}-${col}` };
    board[7][col] = { type, color: COLORS.WHITE, id: `w-${type}-${col}` };
  });
  for (let col = 0; col < 8; col++) {
    board[1][col] = { type: PIECES.PAWN, color: COLORS.BLACK, id: `b-pawn-${col}` };
    board[6][col] = { type: PIECES.PAWN, color: COLORS.WHITE, id: `w-pawn-${col}` };
  }
  return board;
}

function inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

export function getValidMoves(board, row, col, lastMove, castlingRights) {
  const piece = board[row][col];
  if (!piece) return [];
  const moves = [];
  const color = piece.color;
  const opp = color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE;

  const addIfValid = (r, c) => {
    if (!inBounds(r, c)) return false;
    if (board[r][c]?.color === color) return false;
    moves.push([r, c]);
    return !board[r][c];
  };

  const slide = (dr, dc) => {
    let r = row + dr, c = col + dc;
    while (inBounds(r, c)) {
      if (board[r][c]) {
        if (board[r][c].color !== color) moves.push([r, c]);
        break;
      }
      moves.push([r, c]);
      r += dr; c += dc;
    }
  };

  switch (piece.type) {
    case PIECES.PAWN: {
      const dir = color === COLORS.WHITE ? -1 : 1;
      const startRow = color === COLORS.WHITE ? 6 : 1;
      if (inBounds(row + dir, col) && !board[row + dir][col]) {
        moves.push([row + dir, col]);
        if (row === startRow && !board[row + 2 * dir][col])
          moves.push([row + 2 * dir, col]);
      }
      [-1, 1].forEach(dc => {
        if (inBounds(row + dir, col + dc) && board[row + dir][col + dc]?.color === opp)
          moves.push([row + dir, col + dc]);
      });
      // En passant
      if (lastMove && lastMove.piece.type === PIECES.PAWN &&
          Math.abs(lastMove.from[0] - lastMove.to[0]) === 2 &&
          lastMove.to[0] === row && Math.abs(lastMove.to[1] - col) === 1) {
        moves.push([row + dir, lastMove.to[1]]);
      }
      break;
    }
    case PIECES.KNIGHT:
      [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr,dc]) => addIfValid(row+dr, col+dc));
      break;
    case PIECES.BISHOP:
      [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([dr,dc]) => slide(dr,dc));
      break;
    case PIECES.ROOK:
      [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc]) => slide(dr,dc));
      break;
    case PIECES.QUEEN:
      [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,dc]) => slide(dr,dc));
      break;
    case PIECES.KING:
      [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,dc]) => addIfValid(row+dr, col+dc));
      // Castling
      if (castlingRights) {
        const rank = color === COLORS.WHITE ? 7 : 0;
        if (row === rank && col === 4) {
          if (castlingRights[color].kingSide &&
              !board[rank][5] && !board[rank][6] &&
              !isSquareAttacked(board, rank, 4, opp) &&
              !isSquareAttacked(board, rank, 5, opp) &&
              !isSquareAttacked(board, rank, 6, opp))
            moves.push([rank, 6]);
          if (castlingRights[color].queenSide &&
              !board[rank][3] && !board[rank][2] && !board[rank][1] &&
              !isSquareAttacked(board, rank, 4, opp) &&
              !isSquareAttacked(board, rank, 3, opp) &&
              !isSquareAttacked(board, rank, 2, opp))
            moves.push([rank, 2]);
        }
      }
      break;
    default: break;
  }

  // Filter moves that leave king in check
  return moves.filter(([tr, tc]) => {
    const newBoard = applyMove(board, row, col, tr, tc);
    return !isInCheck(newBoard, color);
  });
}

export function isSquareAttacked(board, row, col, byColor) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== byColor) continue;
      const rawMoves = getRawMoves(board, r, c);
      if (rawMoves.some(([mr, mc]) => mr === row && mc === col)) return true;
    }
  }
  return false;
}

function getRawMoves(board, row, col) {
  const piece = board[row][col];
  if (!piece) return [];
  const moves = [];
  const color = piece.color;
  const opp = color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE;

  const addIfValid = (r, c) => {
    if (!inBounds(r, c)) return false;
    if (board[r][c]?.color === color) return false;
    moves.push([r, c]);
    return !board[r][c];
  };
  const slide = (dr, dc) => {
    let r = row + dr, c = col + dc;
    while (inBounds(r, c)) {
      if (board[r][c]) { if (board[r][c].color !== color) moves.push([r, c]); break; }
      moves.push([r, c]); r += dr; c += dc;
    }
  };

  switch (piece.type) {
    case PIECES.PAWN: {
      const dir = color === COLORS.WHITE ? -1 : 1;
      [-1, 1].forEach(dc => {
        if (inBounds(row + dir, col + dc)) moves.push([row + dir, col + dc]);
      });
      break;
    }
    case PIECES.KNIGHT:
      [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr,dc]) => addIfValid(row+dr, col+dc));
      break;
    case PIECES.BISHOP: [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([dr,dc]) => slide(dr,dc)); break;
    case PIECES.ROOK: [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc]) => slide(dr,dc)); break;
    case PIECES.QUEEN: [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,dc]) => slide(dr,dc)); break;
    case PIECES.KING: [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,dc]) => addIfValid(row+dr, col+dc)); break;
    default: break;
  }
  return moves;
}

export function applyMove(board, fromR, fromC, toR, toC) {
  const newBoard = board.map(r => [...r]);
  const piece = newBoard[fromR][fromC];
  newBoard[toR][toC] = piece;
  newBoard[fromR][fromC] = null;

  // En passant capture
  if (piece?.type === PIECES.PAWN && fromC !== toC && !board[toR][toC]) {
    newBoard[fromR][toC] = null;
  }
  // Castling rook move
  if (piece?.type === PIECES.KING && Math.abs(toC - fromC) === 2) {
    if (toC === 6) { newBoard[fromR][5] = newBoard[fromR][7]; newBoard[fromR][7] = null; }
    if (toC === 2) { newBoard[fromR][3] = newBoard[fromR][0]; newBoard[fromR][0] = null; }
  }
  return newBoard;
}

export function isInCheck(board, color) {
  const opp = color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE;
  let kingRow = -1, kingCol = -1;
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++)
      if (board[r][c]?.type === PIECES.KING && board[r][c]?.color === color) {
        kingRow = r; kingCol = c;
      }
  return isSquareAttacked(board, kingRow, kingCol, opp);
}

export function isCheckmate(board, color, lastMove, castlingRights) {
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++)
      if (board[r][c]?.color === color)
        if (getValidMoves(board, r, c, lastMove, castlingRights).length > 0) return false;
  return true;
}

export function isStalemate(board, color, lastMove, castlingRights) {
  if (isInCheck(board, color)) return false;
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++)
      if (board[r][c]?.color === color)
        if (getValidMoves(board, r, c, lastMove, castlingRights).length > 0) return false;
  return true;
}

function getAllLegalMoves(board, color, lastMove, castlingRights) {
  const legalMoves = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color !== color) continue;
      const moves = getValidMoves(board, r, c, lastMove, castlingRights);
      for (const [tr, tc] of moves) {
        legalMoves.push({ from: [r, c], to: [tr, tc] });
      }
    }
  }

  return legalMoves;
}

// Computer player: choose one legal move at random.
export function getBestMove(board, color, lastMove, castlingRights) {
  const moves = getAllLegalMoves(board, color, lastMove, castlingRights);
  if (moves.length === 0) return null;
  return moves[Math.floor(Math.random() * moves.length)];
}

export const PIECE_UNICODE = {
  white: { king: '♔', queen: '♕', rook: '♖', bishop: '♗', knight: '♘', pawn: '♙' },
  black: { king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟' }
};
