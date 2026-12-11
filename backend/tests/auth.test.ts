process.env.DATABASE_URL = 'file:./auth-test.db';
process.env.JWT_SECRET = 'test-auth-secret-with-at-least-32-characters';

import express from 'express';
import request from 'supertest';
import type { SignOptions } from 'jsonwebtoken';

const { default: app } = require('../src/app') as typeof import('../src/app');
const { prisma } = require('../src/config/prisma') as typeof import('../src/config/prisma');
const {
  authenticateToken,
  requireAdmin,
} = require('../src/middleware/auth.middleware') as typeof import('../src/middleware/auth.middleware');
const jwt = require('jsonwebtoken') as typeof import('jsonwebtoken');
const bcrypt = require('bcryptjs') as typeof import('bcryptjs');

const middlewareApp = express();
middlewareApp.use(express.json());
middlewareApp.get('/protected', authenticateToken, (req, res) => {
  res.status(200).json({
    userId: req.auth?.userId,
    role: req.auth?.role,
  });
});
middlewareApp.post('/admin-only', authenticateToken, requireAdmin, (_req, res) => {
  res.status(200).json({ status: 'success' });
});

const createToken = (
  userId: string,
  role: 'USER' | 'ADMIN',
  expiresIn: SignOptions['expiresIn'] = '1h',
) =>
  jwt.sign({ role }, process.env.JWT_SECRET as string, {
    subject: userId,
    expiresIn,
    algorithm: 'HS256',
  });

describe('Authentication API', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('registers a user with a bcrypt hash, safe response, and USER role', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: '  Test.User@example.com ',
        password: 'valid-password-123',
        role: 'ADMIN',
      });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: 'Test User',
      email: 'test.user@example.com',
      role: 'USER',
    });
    expect(Object.keys(response.body.user).sort()).toEqual([
      'createdAt',
      'email',
      'id',
      'name',
      'role',
      'updatedAt',
    ]);
    expect(response.body.token).toEqual(expect.any(String));

    const storedUser = await prisma.user.findUniqueOrThrow({
      where: { email: 'test.user@example.com' },
    });
    expect(storedUser.password).not.toBe('valid-password-123');
    await expect(bcrypt.compare('valid-password-123', storedUser.password)).resolves.toBe(true);
  });

  it('validates required registration fields', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: '', email: 'not-an-email', password: 'short' });

    expect(response.status).toBe(400);
    expect(response.body.status).toBe('error');
    expect(await prisma.user.count()).toBe(0);
  });

  it('rejects duplicate email addresses', async () => {
    const details = {
      name: 'Test User',
      email: 'duplicate@example.com',
      password: 'valid-password-123',
    };

    expect((await request(app).post('/api/auth/register').send(details)).status).toBe(201);
    const duplicate = await request(app).post('/api/auth/register').send(details);

    expect(duplicate.status).toBe(409);
  });

  it('logs in with valid credentials and returns only safe user information', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Login User',
      email: 'login@example.com',
      password: 'valid-password-123',
    });

    const response = await request(app).post('/api/auth/login').send({
      email: 'LOGIN@example.com',
      password: 'valid-password-123',
    });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      name: 'Login User',
      email: 'login@example.com',
      role: 'USER',
    });
    expect(response.body.user).not.toHaveProperty('password');
  });

  it('returns the same unauthorized response for unknown users and wrong passwords', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Login User',
      email: 'known@example.com',
      password: 'valid-password-123',
    });

    const wrongPassword = await request(app).post('/api/auth/login').send({
      email: 'known@example.com',
      password: 'incorrect-password',
    });
    const unknownUser = await request(app).post('/api/auth/login').send({
      email: 'unknown@example.com',
      password: 'incorrect-password',
    });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownUser.body);
    expect(wrongPassword.body.message).toBe('Invalid email or password');
  }, 30000);
});

describe('Authentication and authorization middleware', () => {
  it.each([
    ['missing', undefined],
    ['invalid', 'Bearer not-a-valid-token'],
    ['expired', `Bearer ${createToken('user-123', 'USER', '-1s')}`],
  ])('rejects a %s token', async (_kind, authorization) => {
    const response = await request(middlewareApp)
      .get('/protected')
      .set(authorization ? 'Authorization' : 'X-Test', authorization ?? 'missing');

    expect(response.status).toBe(401);
  });

  it('extracts the signed user ID and role, and does not trust a body role', async () => {
    const userToken = createToken('user-123', 'USER');
    const profile = await request(middlewareApp)
      .get('/protected')
      .set('Authorization', `Bearer ${userToken}`);
    const deniedAdminAccess = await request(middlewareApp)
      .post('/admin-only')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ role: 'ADMIN' });
    const adminAccess = await request(middlewareApp)
      .post('/admin-only')
      .set('Authorization', `Bearer ${createToken('admin-123', 'ADMIN')}`);

    expect(profile.status).toBe(200);
    expect(profile.body).toEqual({ userId: 'user-123', role: 'USER' });
    expect(deniedAdminAccess.status).toBe(403);
    expect(adminAccess.status).toBe(200);
  });
});
