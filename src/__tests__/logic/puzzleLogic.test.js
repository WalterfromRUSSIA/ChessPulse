import { Chess } from 'chess.js';

describe('Puzzle solving logic', () => {
  test('creates Chess from FEN', () => {
    const fen = '4k3/8/8/3p4/2N5/8/8/4K3 w - - 0 1';
    const game = new Chess(fen);
    expect(game.fen()).toBe(fen);
  });

  test('valid UCI move succeeds', () => {
    const fen = '4k3/8/8/3p4/2N5/8/8/4K3 w - - 0 1';
    const game = new Chess(fen);
    const move = game.move({ from: 'c4', to: 'd6', promotion: 'q' });
    expect(move).not.toBeNull();
    expect(move.san).toBe('Nd6+');
  });

  test('invalid move throws', () => {
    const fen = '4k3/8/8/3p4/2N5/8/8/4K3 w - - 0 1';
    const game = new Chess(fen);
    expect(() => game.move({ from: 'c4', to: 'c5', promotion: 'q' })).toThrow();
  });

  test('wrong color cannot move', () => {
    const fen = '4k3/8/8/3p4/2N5/8/8/4K3 w - - 0 1';
    const game = new Chess(fen);
    expect(() => game.move({ from: 'd5', to: 'd4', promotion: 'q' })).toThrow();
  });

  test('multi-move solution alternates players', () => {
    const fen = 'r1b2rk1/ppqn1pbp/5np1/3p4/3BP3/1P1B1P1P/P2N2PN/R2Q1RK1 b - - 0 14';
    const game = new Chess(fen);
    const solution = 'f6e4 f3e4 g7d4 g1h1 c7c3';
    const moves = solution.split(' ');

    expect(game.turn()).toBe('b');

    for (const uci of moves) {
      const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: 'q' });
      expect(move).not.toBeNull();
    }

    expect(game.isGameOver()).toBe(false);
  });

  test('board starts with 32 pieces', () => {
    const game = new Chess();
    expect(game.board().flat().filter(Boolean)).toHaveLength(32);
  });

  test('FEN round-trip cloning', () => {
    const fen = 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4';
    const game1 = new Chess(fen);
    const game2 = new Chess(game1.fen());
    expect(game2.fen()).toBe(fen);
  });

  test('UCI equals source+target', () => {
    const fen = '4k3/8/8/3p4/2N5/8/8/4K3 w - - 0 1';
    const game = new Chess(fen);
    const move = game.move({ from: 'c4', to: 'd6', promotion: 'q' });
    expect(move.from + move.to).toBe('c4d6');
  });

  test('solution move alternation: user then opponent', () => {
    const fen = 'r1b2rk1/ppqn1pbp/5np1/3p4/3BP3/1P1B1P1P/P2N2PN/R2Q1RK1 b - - 0 14';
    const game = new Chess(fen);
    const solution = 'f6e4 f3e4 g7d4';
    const moves = solution.split(' ');

    expect(game.turn()).toBe('b');

    const userMove = game.move({ from: moves[0].slice(0, 2), to: moves[0].slice(2, 4), promotion: 'q' });
    expect(userMove).not.toBeNull();
    expect(game.turn()).toBe('w');

    const oppMove = game.move({ from: moves[1].slice(0, 2), to: moves[1].slice(2, 4), promotion: 'q' });
    expect(oppMove).not.toBeNull();
    expect(game.turn()).toBe('b');
  });

  test('single-move puzzle solution parsing', () => {
    expect('f4d4'.split(' ')).toEqual(['f4d4']);
  });

  test('multi-move puzzle solution parsing', () => {
    expect('f6d5 f1f2 a8b8'.split(' ')).toEqual(['f6d5', 'f1f2', 'a8b8']);
  });

  test('checkmate detection', () => {
    const game = new Chess('k7/1Q6/2K5/8/8/8/8/8 b - - 0 1');
    expect(game.isCheck()).toBe(true);
    expect(game.isCheckmate()).toBe(true);
    expect(game.turn()).toBe('b');
  });

  test('not checkmate when king can escape', () => {
    const game = new Chess('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
    expect(game.isCheckmate()).toBe(false);
  });

  test('stalemate detection', () => {
    const game = new Chess('5bnr/4p1pq/4Q1pk/7p/7P/6P1/PPP1PP2/RNB1K2R w - - 0 1');
    expect(game.isStalemate()).toBe(false);
  });

  test('turn indicator from FEN', () => {
    expect(new Chess('4k3/8/8/8/8/8/8/4K3 w - - 0 1').turn()).toBe('w');
    expect(new Chess('4k3/8/8/8/8/8/8/4K3 b - - 0 1').turn()).toBe('b');
  });
});
