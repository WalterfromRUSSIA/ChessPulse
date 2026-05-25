import { vi, describe, it, expect, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';

const queryQueue = [];
let app;

beforeAll(async () => {
  const mod = await import('../index.js');
  app = mod.default.app;
  const pool = mod.default.pool;
  // Replace pool.query with our controlled mock
  pool.query = vi.fn().mockImplementation((query, ...args) => {
    const cb = args.find(a => typeof a === 'function');
    if (cb) {
      cb(null, { rows: [{ now: new Date() }] });
      return;
    }
    const result = queryQueue.length > 0 ? queryQueue.shift() : { rows: [] };
    return Promise.resolve(result);
  });
});

describe('Auth API', () => {
  beforeEach(() => {
    queryQueue.length = 0;
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns token', async () => {
      queryQueue.push({ rows: [] });
      queryQueue.push({ rows: [{ id: 1, username: 'newuser', email: 'new@test.com' }] });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: 'newuser', email: 'new@test.com', password: 'secure123' });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.username).toBe('newuser');
      expect(res.body.user.email).toBe('new@test.com');
    });

    it('rejects duplicate email', async () => {
      queryQueue.push({ rows: [{ id: 5 }] });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: 'dupuser', email: 'dup@test.com', password: 'secure123' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Email уже зарегистрирован');
    });

    it('rejects missing fields', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: 'test' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Заполните все поля');
    });

    it('rejects empty request body', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Заполните все поля');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with valid credentials', async () => {
      const hash = await bcrypt.hash('correctpw', 10);
      queryQueue.push({
        rows: [{ id: 2, username: 'loginuser', email: 'login@test.com', password_hash: hash }],
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'login@test.com', password: 'correctpw' });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.id).toBe(2);
      expect(res.body.user.username).toBe('loginuser');
    });

    it('rejects wrong password', async () => {
      const hash = await bcrypt.hash('correctpw', 10);
      queryQueue.push({
        rows: [{ id: 2, username: 'loginuser', email: 'login@test.com', password_hash: hash }],
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'login@test.com', password: 'wrongpw' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Неверный email или пароль');
    });

    it('rejects non-existent email', async () => {
      queryQueue.push({ rows: [] });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'noone@test.com', password: 'anypw' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Неверный email или пароль');
    });
  });
});
