import { inferMove } from '../src/moveInference.js';

const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const afterE4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';

const m1 = inferMove(start, afterE4);
if (!m1 || m1.from !== 'e2' || m1.to !== 'e4') throw new Error('e2-e4');

const m2 = inferMove(start, start);
if (m2 !== null) throw new Error('same fen');

const m3 = inferMove(afterE4, start);
if (m3 !== null) throw new Error('illegal reverse');

console.log('moveInference.test.js: all passed');
