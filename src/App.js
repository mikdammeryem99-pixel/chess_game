import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  createInitialBoard, getValidMoves, applyMove, isInCheck,
  isCheckmate, isStalemate, getBestMove, COLORS, PIECES,
  PIECE_UNICODE
} from './chess';
import './App.css';

const MODES = { MENU: 'menu', SOLO: 'solo', MULTI: 'multi' };

function Square({ piece, isLight, isSelected, isValidMove, isLastMove, isCheck, onClick, row, col }) {
  const baseClass = isLight ? 'square light' : 'square dark';
  const classes = [
    baseClass,
    isSelected ? 'selected' : '',
    isLastMove ? 'last-move' : '',
    isCheck ? 'in-check' : ''
  ].filter(Boolean).join(' ');

  return (
    <div className={classes} onClick={onClick} data-row={row} data-col={col}>
      {isValidMove && <div className={`move-dot ${piece ? 'capture-ring' : ''}`} />}
      {piece && (
        <span className={`piece ${piece.color}`}>
          {PIECE_UNICODE[piece.color][piece.type]}
        </span>
      )}
    </div>
  );
}

function PromotionModal({ color, onSelect }) {
  const pieces = [PIECES.QUEEN, PIECES.ROOK, PIECES.BISHOP, PIECES.KNIGHT];
  return (
    <div className="modal-overlay">
      <div className="promotion-modal">
        <h3>Choose Promotion</h3>
        <div className="promotion-pieces">
          {pieces.map(p => (
            <button key={p} className="promo-btn" onClick={() => onSelect(p)}>
              <span className={`piece ${color}`}>{PIECE_UNICODE[color][p]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function MoveHistory({ moves }) {
  const endRef = useRef(null);
  useEffect(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), [moves]);
  const cols = ['a','b','c','d','e','f','g','h'];
  const formatMove = (m) => {
    const from = cols[m.from[1]] + (8 - m.from[0]);
    const to = cols[m.to[1]] + (8 - m.to[0]);
    const sym = PIECE_UNICODE[m.color][m.piece];
    return `${sym} ${from}→${to}`;
  };
  const pairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({ n: Math.floor(i / 2) + 1, w: moves[i], b: moves[i + 1] });
  }
  return (
    <div className="move-history">
      <h4>Move History</h4>
      <div className="moves-list">
        {pairs.map(({ n, w, b }) => (
          <div key={n} className="move-pair">
            <span className="move-num">{n}.</span>
            <span className="move-white">{formatMove(w)}</span>
            <span className="move-black">{b ? formatMove(b) : ''}</span>
          </div>
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
}

function CapturedPieces({ pieces, color }) {
  return (
    <div className="captured">
      {pieces.map((p, i) => (
        <span key={i} className={`piece ${p.color} small`}>{PIECE_UNICODE[p.color][p.type]}</span>
      ))}
    </div>
  );
}

function Menu({ onSelectMode }) {
  return (
    <div className="menu-screen">
      <div className="menu-bg" />
      <div className="menu-content">
        <div className="crown-icon">♛</div>
        <h1 className="game-title">CHESS<br /><span>ROYAL</span></h1>
        <p className="game-subtitle">The Classic Game of Kings</p>
        <div className="menu-buttons">
          <button className="menu-btn solo-btn" onClick={() => onSelectMode(MODES.SOLO)}>
            <span className="btn-icon">🤖</span>
            <span className="btn-text">
              <strong>Solo Play</strong>
              <small>Random legal opponent</small>
            </span>
          </button>
          <button className="menu-btn multi-btn" onClick={() => onSelectMode(MODES.MULTI)}>
            <span className="btn-icon">⚔️</span>
            <span className="btn-text">
              <strong>Two Players</strong>
              <small>Local Multiplayer</small>
            </span>
          </button>
        </div>
        <div className="menu-pieces">
          {'♟♞♝♜♛♚♙♘♗♖♕♔'.split('').map((p, i) => (
            <span key={i} className="floating-piece" style={{ animationDelay: `${i * 0.3}s` }}>{p}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState('menu');
  const [mode, setMode] = useState(null);
  const [board, setBoard] = useState(createInitialBoard());
  const [selected, setSelected] = useState(null);
  const [validMoves, setValidMoves] = useState([]);
  const [currentTurn, setCurrentTurn] = useState(COLORS.WHITE);
  const [lastMove, setLastMove] = useState(null);
  const [castlingRights, setCastlingRights] = useState({
    white: { kingSide: true, queenSide: true },
    black: { kingSide: true, queenSide: true }
  });
  const [gameStatus, setGameStatus] = useState(null);
  const [promotion, setPromotion] = useState(null);
  const [moveHistory, setMoveHistory] = useState([]);
  const [capturedPieces, setCapturedPieces] = useState({ white: [], black: [] });
  const [aiThinking, setAiThinking] = useState(false);
  const [flipped, setFlipped] = useState(false);

  const initGame = useCallback((m) => {
    setBoard(createInitialBoard());
    setSelected(null);
    setValidMoves([]);
    setCurrentTurn(COLORS.WHITE);
    setLastMove(null);
    setCastlingRights({ white: { kingSide: true, queenSide: true }, black: { kingSide: true, queenSide: true } });
    setGameStatus(null);
    setPromotion(null);
    setMoveHistory([]);
    setCapturedPieces({ white: [], black: [] });
    setAiThinking(false);
    setMode(m);
  }, []);

  const checkGameEnd = useCallback((newBoard, nextTurn, lm, cr) => {
    if (isCheckmate(newBoard, nextTurn, lm, cr)) {
      setGameStatus({ type: 'checkmate', winner: nextTurn === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE });
    } else if (isStalemate(newBoard, nextTurn, lm, cr)) {
      setGameStatus({ type: 'stalemate' });
    }
  }, []);

  const executeMove = useCallback((fromR, fromC, toR, toC, promoType, currentBoard, currentCR) => {
    const piece = currentBoard[fromR][fromC];
    const captured = currentBoard[toR][toC];
    let newBoard = applyMove(currentBoard, fromR, fromC, toR, toC);

    // Promotion
    if (piece.type === PIECES.PAWN && (toR === 0 || toR === 7)) {
      if (!promoType && mode === MODES.SOLO && piece.color === COLORS.BLACK) {
        promoType = PIECES.QUEEN;
      }
      if (!promoType) { setPromotion({ fromR, fromC, toR, toC }); return false; }
      newBoard = newBoard.map(r => [...r]);
      newBoard[toR][toC] = { ...piece, type: promoType };
    }

    // En passant captured pawn
    if (piece.type === PIECES.PAWN && fromC !== toC && !currentBoard[toR][toC]) {
      const capturedPawn = currentBoard[fromR][toC];
      if (capturedPawn) setCapturedPieces(prev => ({ ...prev, [piece.color]: [...prev[piece.color], capturedPawn] }));
    } else if (captured) {
      setCapturedPieces(prev => ({ ...prev, [piece.color]: [...prev[piece.color], captured] }));
    }

    // Update castling rights
    const newCR = { white: { ...currentCR.white }, black: { ...currentCR.black } };
    if (piece.type === PIECES.KING) { newCR[piece.color].kingSide = false; newCR[piece.color].queenSide = false; }
    if (piece.type === PIECES.ROOK) {
      if (fromC === 7) newCR[piece.color].kingSide = false;
      if (fromC === 0) newCR[piece.color].queenSide = false;
    }
    if (captured?.type === PIECES.ROOK) {
      if (toR === 7 && toC === 7) newCR.white.kingSide = false;
      if (toR === 7 && toC === 0) newCR.white.queenSide = false;
      if (toR === 0 && toC === 7) newCR.black.kingSide = false;
      if (toR === 0 && toC === 0) newCR.black.queenSide = false;
    }

    const newLM = { piece: piece.type, color: piece.color, from: [fromR, fromC], to: [toR, toC] };
    const nextTurn = piece.color === COLORS.WHITE ? COLORS.BLACK : COLORS.WHITE;

    setBoard(newBoard);
    setLastMove({ piece, from: [fromR, fromC], to: [toR, toC] });
    setCastlingRights(newCR);
    setCurrentTurn(nextTurn);
    setSelected(null);
    setValidMoves([]);
    setMoveHistory(prev => [...prev, newLM]);
    checkGameEnd(newBoard, nextTurn, { piece, from: [fromR, fromC], to: [toR, toC] }, newCR);
    return true;
  }, [checkGameEnd, mode]);

  // Computer move
  useEffect(() => {
    if (mode !== MODES.SOLO || currentTurn !== COLORS.BLACK || gameStatus || aiThinking) return;
    const move = getBestMove(board, COLORS.BLACK, lastMove, castlingRights);
    if (move) {
      executeMove(move.from[0], move.from[1], move.to[0], move.to[1], null, board, castlingRights);
    }
  }, [mode, currentTurn, board, lastMove, castlingRights, gameStatus, aiThinking, executeMove]);

  const handleSquareClick = useCallback((row, col) => {
    if (gameStatus || aiThinking) return;
    if (mode === MODES.SOLO && currentTurn === COLORS.BLACK) return;
    const piece = board[row][col];

    if (selected) {
      const isValid = validMoves.some(([r, c]) => r === row && c === col);
      if (isValid) {
        executeMove(selected[0], selected[1], row, col, null, board, castlingRights);
        return;
      }
    }

    if (piece && piece.color === currentTurn) {
      setSelected([row, col]);
      setValidMoves(getValidMoves(board, row, col, lastMove, castlingRights));
    } else {
      setSelected(null);
      setValidMoves([]);
    }
  }, [board, selected, validMoves, currentTurn, lastMove, castlingRights, gameStatus, aiThinking, mode, executeMove]);

  const handlePromotion = useCallback((type) => {
    if (!promotion) return;
    executeMove(promotion.fromR, promotion.fromC, promotion.toR, promotion.toC, type, board, castlingRights);
    setPromotion(null);
  }, [promotion, board, castlingRights, executeMove]);

  const isKingInCheck = (r, c) => {
    const piece = board[r][c];
    return piece?.type === PIECES.KING && isInCheck(board, piece.color);
  };

  const renderBoard = () => {
    const rows = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];
    const cols = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];
    const colLabels = ['a','b','c','d','e','f','g','h'];

    return (
      <div className="board-wrapper">
        <div className="board-labels top">
          {cols.map(c => <span key={c}>{colLabels[c]}</span>)}
        </div>
        <div className="board-container">
          <div className="board-labels left">
            {rows.map(r => <span key={r}>{8 - r}</span>)}
          </div>
          <div className="board">
            {rows.map(r => cols.map(c => {
              const isLight = (r + c) % 2 === 0;
              const isSel = selected?.[0] === r && selected?.[1] === c;
              const isVM = validMoves.some(([mr, mc]) => mr === r && mc === c);
              const isLM = lastMove && ((lastMove.from[0] === r && lastMove.from[1] === c) || (lastMove.to[0] === r && lastMove.to[1] === c));
              return (
                <Square key={`${r}-${c}`} piece={board[r][c]} isLight={isLight}
                  isSelected={isSel} isValidMove={isVM} isLastMove={isLM}
                  isCheck={isKingInCheck(r, c)} onClick={() => handleSquareClick(r, c)}
                  row={r} col={c} />
              );
            }))}
          </div>
          <div className="board-labels right">
            {rows.map(r => <span key={r}>{8 - r}</span>)}
          </div>
        </div>
        <div className="board-labels bottom">
          {cols.map(c => <span key={c}>{colLabels[c]}</span>)}
        </div>
      </div>
    );
  };

  if (screen === 'menu') return <Menu onSelectMode={(m) => {
    initGame(m);
    setScreen('game');
  }} />;

  return (
    <div className="game-screen">
      <header className="game-header">
        <button className="header-btn" onClick={() => setScreen('menu')}>← Menu</button>
        <div className="header-title">
          <span className="header-crown">♛</span>
          <span>Chess Royal</span>
          {mode === MODES.SOLO && <span className="mode-badge">Random</span>}
          {mode === MODES.MULTI && <span className="mode-badge">2 Players</span>}
        </div>
        <div className="header-actions">
          <button className="header-btn" onClick={() => setFlipped(f => !f)}>↕ Flip</button>
          <button className="header-btn new-game" onClick={() => initGame(mode)}>New Game</button>
        </div>
      </header>

      <div className="game-layout">
        <div className="side-panel left-panel">
          <div className="player-card black-player">
            <div className="player-icon">♚</div>
            <div className="player-info">
              <strong>{mode === MODES.SOLO ? 'Random' : 'Player 2'}</strong>
              <small>Black</small>
            </div>
            {currentTurn === COLORS.BLACK && !gameStatus && <div className="turn-dot" />}
          </div>
          <CapturedPieces pieces={capturedPieces.black} color="black" />
          <div className="spacer" />
          <CapturedPieces pieces={capturedPieces.white} color="white" />
          <div className="player-card white-player">
            <div className="player-icon">♔</div>
            <div className="player-info">
              <strong>Player 1</strong>
              <small>White</small>
            </div>
            {currentTurn === COLORS.WHITE && !gameStatus && <div className="turn-dot white-dot" />}
          </div>
        </div>

        <div className="board-area">
          {renderBoard()}
          {gameStatus && (
            <div className="game-over-overlay">
              <div className="game-over-card">
                <div className="game-over-icon">
                  {gameStatus.type === 'checkmate' ? (gameStatus.winner === COLORS.WHITE ? '♔' : '♚') : '🤝'}
                </div>
                <h2>{gameStatus.type === 'checkmate'
                  ? `${gameStatus.winner === COLORS.WHITE ? 'White' : 'Black'} Wins!`
                  : 'Stalemate!'
                }</h2>
                <p>{gameStatus.type === 'checkmate' ? 'Checkmate!' : 'Draw by stalemate'}</p>
                <button className="play-again-btn" onClick={() => initGame(mode)}>
                  Play Again
                </button>
                <button className="menu-again-btn" onClick={() => setScreen('menu')}>Main Menu</button>
              </div>
            </div>
          )}
        </div>

        <div className="side-panel right-panel">
          <div className="status-card">
            <div className="status-label">Current Turn</div>
            <div className={`turn-display ${currentTurn}`}>
              {currentTurn === COLORS.WHITE ? '♔ White' : '♚ Black'}
            </div>
            {isInCheck(board, currentTurn) && !gameStatus && (
              <div className="check-alert">⚠️ CHECK!</div>
            )}
          </div>
          <MoveHistory moves={moveHistory} />
        </div>
      </div>

      {promotion && <PromotionModal color={currentTurn} onSelect={handlePromotion} />}
    </div>
  );
}
