import { createGameState } from '../src/gameState.js';
import { INITIAL_FEN } from '../src/recognizer.js';

const g = createGameState();
let s = g.getState();
if (!s.fen.startsWith('rnbqkbnr/pppppppp')) throw new Error('initial fen');
if (s.moves.length !== 0) throw new Error('initial moves');

g.applyMove({ from: 'e2', to: 'e4' });
s = g.getState();
if (s.moves.length !== 1 || s.fen.split(' ')[1] !== 'b') throw new Error('after e4');

g.undo();
s = g.getState();
if (s.moves.length !== 0 || !s.fen.startsWith('rnbqkbnr')) throw new Error('after undo');

console.log('gameState.test.js: all passed');
