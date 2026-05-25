// server/index.js
const path = require('path');
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const { Chess } = require('chess.js');

// .env лежит в корне ChessPulse, а не в папке server
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = express();
app.use(cors());
app.use(express.json());

// ─── Подключение к PostgreSQL ─────────────────────────────────
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

pool.query('SELECT NOW()', (err) => {
  if (err) console.error('❌ Ошибка подключения к БД:', err.message);
  else console.log('✅ PostgreSQL подключен');
});

const JWT_SECRET = process.env.JWT_SECRET || 'diploma_secret_key_2026';

// ─── 1. РЕГИСТРАЦИЯ ─────────────────────────────────────────
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Заполните все поля' });
    }

    const checkUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (checkUser.rows.length > 0) {
      return res.status(400).json({ error: 'Email уже зарегистрирован' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await pool.query(
      'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email',
      [username, email, passwordHash]
    );

    const token = jwt.sign({ id: newUser.rows[0].id }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: newUser.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── 2. ВХОД (LOGIN) ────────────────────────────────────────
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (user.rows.length === 0) {
      return res.status(400).json({ error: 'Неверный email или пароль' });
    }

    const validPassword = await bcrypt.compare(password, user.rows[0].password_hash);
    if (!validPassword) {
      return res.status(400).json({ error: 'Неверный email или пароль' });
    }

    const token = jwt.sign({ id: user.rows[0].id }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ 
      token, 
      user: { 
        id: user.rows[0].id, 
        username: user.rows[0].username, 
        email: user.rows[0].email 
      } 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── 3. ПРОГРЕСС ОБУЧЕНИЯ (для LearnPage) ───────────────────
app.get('/api/progress/:userId', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT lesson_id, status FROM user_progress WHERE user_id = $1', 
      [req.params.userId]
    );
    const progress = {};
    result.rows.forEach(r => { progress[r.lesson_id] = r.status; });
    res.json(progress);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/progress', async (req, res) => {
  try {
    const { userId, lessonId, status } = req.body;
    await pool.query(
      `INSERT INTO user_progress (user_id, lesson_id, status, completed_at) 
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP) 
       ON CONFLICT (user_id, lesson_id) 
       DO UPDATE SET status = $3, completed_at = CURRENT_TIMESTAMP`,
      [userId, lessonId, status]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── 4. PUZZLES (ЗАДАЧИ) ─────────────────────────────────────

// GET /api/puzzles?themes=mateIn1,mateIn2&limit=10&count=10&minRating=800&maxRating=1400&excludeSolved=1
app.get('/api/puzzles', async (req, res) => {
  try {
    const { themes, limit: _limit, count: _count, minRating = 0, maxRating = 3000, excludeSolved, userId, opening } = req.query;
    const limit = parseInt(_limit || _count || 10) || 10;
    const params = [parseInt(minRating) || 0, parseInt(maxRating) || 3000];
    let paramIdx = 3;

    let query = 'SELECT id, puzzle_id, fen, solution, rating, themes, opening FROM puzzles WHERE rating >= $1 AND rating <= $2';

    if (themes) {
      const themeList = themes.split(',').map(t => t.trim());
      const conditions = themeList.map(() => `$${paramIdx++} = ANY(themes)`);
      query += ` AND (${conditions.join(' OR ')})`;
      params.push(...themeList);
    }

    if (excludeSolved && userId) {
      query += ` AND id NOT IN (SELECT puzzle_id FROM user_puzzle_progress WHERE user_id = $${paramIdx++} AND solved = TRUE)`;
      params.push(parseInt(userId) || 0);
    }

    if (opening) {
      query += ` AND opening ILIKE $${paramIdx++}`;
      params.push(`%${opening}%`);
    }

    query += ' ORDER BY RANDOM() LIMIT ' + limit;
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/puzzles/validate — проверить ход пользователя
app.post('/api/puzzles/validate', async (req, res) => {
  try {
    const { puzzleId, moveUci, stepIndex = 0 } = req.body;
    const result = await pool.query('SELECT solution FROM puzzles WHERE id = $1', [puzzleId]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Задача не найдена' });

    const solution = result.rows[0].solution; // "d1d8 e8d8 e1e8"
    const moves = solution.split(' ');
    const currentMove = moves[stepIndex];

    if (!currentMove) {
      return res.json({ correct: false, done: true, message: 'Задача уже решена' });
    }

    if (moveUci === currentMove) {
      const nextStep = stepIndex + 1;
      if (nextStep >= moves.length) {
        return res.json({ correct: true, done: true, message: 'Задача решена!' });
      }
      // Ответ соперника (следующий ход в решении)
      const opponentMove = moves[nextStep];
      return res.json({ correct: true, done: false, nextStep: nextStep + 1, opponentMove });
    }

    return res.json({ correct: false, done: false, message: 'Неверный ход' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/puzzles/progress — сохранить прогресс
app.post('/api/puzzles/progress', async (req, res) => {
  try {
    const { userId, puzzleId, solved } = req.body;
    if (!userId || !puzzleId) return res.status(400).json({ error: 'userId и puzzleId обязательны' });

    await pool.query(
      `INSERT INTO user_puzzle_progress (user_id, puzzle_id, solved, mistakes)
       VALUES ($1, $2, $3, 0)
       ON CONFLICT (user_id, puzzle_id)
       DO UPDATE SET solved = $3, solved_at = CURRENT_TIMESTAMP`,
      [userId, puzzleId, solved]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/puzzles/progress/:userId — получить прогресс пользователя
app.get('/api/puzzles/progress/:userId', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT puzzle_id, solved FROM user_puzzle_progress WHERE user_id = $1',
      [req.params.userId]
    );
    const progress = {};
    result.rows.forEach(r => { progress[r.puzzle_id] = r.solved; });
    res.json(progress);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── 5. OPENINGS (ДЕБЮТЫ) ─────────────────────────────────────

// GET /api/openings?search=&minPuzzles=10&limit=50
app.get('/api/openings', async (req, res) => {
  try {
    const { search, minPuzzles = 5, limit = 50 } = req.query;
    const minCount = parseInt(minPuzzles) || 5;
    const maxRows = parseInt(limit) || 50;

    let query = `
      SELECT trim(opening_name) as opening_name, COUNT(*) as puzzle_count
      FROM (
        SELECT unnest(string_to_array(opening, ' ')) as opening_name
        FROM puzzles
        WHERE opening != ''
      ) sub
    `;
    const params = [];
    let paramIdx = 1;

    if (search) {
      query += ` WHERE opening_name ILIKE $${paramIdx++}`;
      params.push(`%${search}%`);
    }

    query += ` GROUP BY opening_name HAVING COUNT(*) >= $${paramIdx++} ORDER BY puzzle_count DESC LIMIT $${paramIdx++}`;
    params.push(minCount, maxRows);

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── SOCKET.IO ────────────────────────────────────────────────

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Хранилище игр
const games = {};

function generateId() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// JWT-аутентификация сокетов
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Требуется авторизация'));
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    socket.userId = decoded.id;
    next();
  } catch {
    next(new Error('Неверный токен'));
  }
});

io.on('connection', (socket) => {

  // Получить username из БД
  const getUsername = async () => {
    try {
      const result = await pool.query('SELECT username FROM users WHERE id = $1', [socket.userId]);
      return result.rows[0]?.username || 'Anonymous';
    } catch {
      return 'Anonymous';
    }
  };

  // ─── СОЗДАТЬ ИГРУ ──────────────────────────────────────
  socket.on('create_game', async ({ timeControl }) => {
    const username = await getUsername();
    const roomId = generateId();
    const [base, inc] = timeControl.split('+').map(Number);
    const baseSeconds = base * 60;

    games[roomId] = {
      id: roomId,
      game: new Chess(),
      players: { white: { id: socket.userId, username, socketId: socket.id }, black: null },
      timeControl,
      baseTime: baseSeconds,
      increment: inc,
      whiteTime: baseSeconds,
      blackTime: baseSeconds,
      isRunning: false,
      moveHistory: [],
      status: 'waiting',
      result: null,
      timerInterval: null,
      disconnectTimer: null,
    };

    socket.join(roomId);
    socket.emit('game_created', { roomId, timeControl });
  });

  // ─── ПРИСОЕДИНИТЬСЯ К ИГРЕ ───────────────────────────────
  socket.on('join_game', async ({ roomId }) => {
    const game = games[roomId.toUpperCase()];
    if (!game) return socket.emit('error', 'Игра не найдена');
    if (game.status !== 'waiting') return socket.emit('error', 'Игра уже началась');
    if (game.players.white.id === socket.userId) return socket.emit('error', 'Вы уже в этой игре');

    const username = await getUsername();
    game.players.black = { id: socket.userId, username, socketId: socket.id };
    game.status = 'playing';
    socket.join(roomId.toUpperCase());

    io.to(roomId.toUpperCase()).emit('game_start', {
      roomId: roomId.toUpperCase(),
      whitePlayer: game.players.white,
      blackPlayer: game.players.black,
      timeControl: game.timeControl,
      fen: game.game.fen(),
    });
  });

  // ─── СДЕЛАТЬ ХОД ──────────────────────────────────────────
  socket.on('make_move', ({ roomId, move }) => {
    const game = games[roomId];
    if (!game || game.status !== 'playing') return;

    const turnColor = game.game.turn() === 'w' ? 'white' : 'black';
    const playerColor = game.players.white?.socketId === socket.id ? 'white'
      : game.players.black?.socketId === socket.id ? 'black' : null;
    if (playerColor !== turnColor) return socket.emit('error', 'Сейчас не ваш ход');

    const chessMove = game.game.move(move);
    if (!chessMove) return socket.emit('error', 'Невозможный ход');

    // Инкремент: добавляем время тому, кто только что походил
    const justMoved = game.game.turn() === 'w' ? 'black' : 'white';
    if (justMoved === 'white') game.whiteTime += game.increment;
    else game.blackTime += game.increment;

    game.moveHistory.push(chessMove.san);
    game.isRunning = true;

    // Автостарт таймера при первом ходе
    if (!game.timerInterval) {
      game.timerInterval = setInterval(() => {
        if (game.status !== 'playing') {
          clearInterval(game.timerInterval);
          game.timerInterval = null;
          return;
        }
        const turn = game.game.turn();
        if (turn === 'w') game.whiteTime = Math.max(game.whiteTime - 1, 0);
        else game.blackTime = Math.max(game.blackTime - 1, 0);

        io.to(roomId).emit('timer_sync', {
          whiteTime: game.whiteTime,
          blackTime: game.blackTime,
        });

        if (game.whiteTime <= 0 || game.blackTime <= 0) {
          game.status = 'over';
          clearInterval(game.timerInterval);
          game.timerInterval = null;
          io.to(roomId).emit('game_over', {
            reason: 'timeout',
            winner: game.whiteTime <= 0 ? 'black' : 'white',
          });
        }
      }, 1000);
    }

    let gameOver = null;
    if (game.game.isGameOver()) {
      game.status = 'over';
      if (game.timerInterval) {
        clearInterval(game.timerInterval);
        game.timerInterval = null;
      }
      if (game.game.isCheckmate()) {
        gameOver = { reason: 'checkmate', winner: game.game.turn() === 'w' ? 'black' : 'white' };
      } else if (game.game.isStalemate()) {
        gameOver = { reason: 'stalemate' };
      } else if (game.game.isDraw()) {
        gameOver = { reason: 'draw' };
      }
    }

    io.to(roomId).emit('move_made', {
      move: chessMove.san,
      fen: game.game.fen(),
      whiteTime: game.whiteTime,
      blackTime: game.blackTime,
      moveHistory: game.moveHistory,
      isCheck: game.game.isCheck(),
      gameOver,
    });
  });

  // ─── СДАТЬСЯ ──────────────────────────────────────────────
  socket.on('resign', ({ roomId }) => {
    const game = games[roomId];
    if (!game || game.status !== 'playing') return;
    game.status = 'over';
    const resigningColor = game.players.white?.socketId === socket.id ? 'white' : 'black';
    const winner = resigningColor === 'white' ? 'black' : 'white';
    io.to(roomId).emit('game_over', { reason: 'resign', winner, by: resigningColor });
  });

  // ─── ПРЕДЛОЖИТЬ / ПРИНЯТЬ НИЧЬЮ ──────────────────────────
  socket.on('draw_offer', ({ roomId }) => {
    socket.to(roomId).emit('draw_offered', { by: socket.userId });
  });

  socket.on('draw_respond', ({ roomId, accept }) => {
    if (accept) {
      const game = games[roomId];
      if (game) game.status = 'over';
      io.to(roomId).emit('game_over', { reason: 'draw_agreed' });
    } else {
      socket.to(roomId).emit('draw_declined');
    }
  });

  // ─── ПЕРЕЗАПУСК ИГРЫ ──────────────────────────────────────
  socket.on('rematch', ({ roomId }) => {
    const game = games[roomId];
    if (!game) return;
    if (game.timerInterval) {
      clearInterval(game.timerInterval);
      game.timerInterval = null;
    }
    game.game = new Chess();
    game.whiteTime = game.baseTime;
    game.blackTime = game.baseTime;
    game.isRunning = false;
    game.moveHistory = [];
    game.status = 'playing';
    game.result = null;
    io.to(roomId).emit('game_restarted', {
      fen: game.game.fen(),
      whiteTime: game.baseTime,
      blackTime: game.baseTime,
    });
  });

  // ─── ТАЙМЕР АВТОМАТИЧЕСКИ ЗАПУСКАЕТСЯ В make_move ─────────

  // ─── ОТКЛЮЧЕНИЕ ────────────────────────────────────────────
  socket.on('disconnect', () => {
    for (const roomId in games) {
      const game = games[roomId];
      if (!game) continue;

      const isWhite = game.players.white?.socketId === socket.id;
      const isBlack = game.players.black?.socketId === socket.id;
      if (!isWhite && !isBlack) continue;

      if (game.status === 'waiting') {
        if (game.timerInterval) {
          clearInterval(game.timerInterval);
        }
        delete games[roomId];
        continue;
      }

      if (game.status === 'playing' && !game.disconnectTimer) {
        game.disconnectTimer = setTimeout(() => {
          if (game.status === 'playing') {
            game.status = 'over';
            const winner = isWhite ? 'black' : 'white';
            io.to(roomId).emit('game_over', { reason: 'disconnect', winner });
          }
        }, 60000);
        io.to(roomId).emit('opponent_disconnected');
      }
    }
  });

  // ─── ПЕРЕПОДКЛЮЧЕНИЕ ──────────────────────────────────────
  socket.on('reconnect_game', async ({ roomId }) => {
    const game = games[roomId];
    if (!game) return;

    if (game.disconnectTimer) {
      clearTimeout(game.disconnectTimer);
      game.disconnectTimer = null;
    }

    const isWhite = game.players.white?.id === socket.userId;
    const isBlack = game.players.black?.id === socket.userId;
    const color = isWhite ? 'white' : isBlack ? 'black' : null;
    if (!color) return;

    if (color === 'white') game.players.white.socketId = socket.id;
    else game.players.black.socketId = socket.id;

    socket.join(roomId);
    io.to(roomId).emit('opponent_reconnected');
    socket.emit('game_state', {
      fen: game.game.fen(),
      whiteTime: game.whiteTime,
      blackTime: game.blackTime,
      moveHistory: game.moveHistory,
      status: game.status,
      color,
      whitePlayer: game.players.white,
      blackPlayer: game.players.black,
      timeControl: game.timeControl,
      isCheck: game.game.isCheck(),
      isGameOver: game.game.isGameOver(),
      gameOver: game.status === 'over' ? {} : null,
    });
  });
});

// ─── Запуск сервера ─────────────────────────────────────────
if (require.main === module) {
  const PORT = process.env.PORT || 3001;
  httpServer.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
  });
}

module.exports = { app, httpServer, pool };