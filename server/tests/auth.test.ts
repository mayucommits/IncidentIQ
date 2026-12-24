import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { randomBytes } from 'crypto';
import { createApp } from '../app';
import { AppConfig } from '../config/env';
import { connectDatabase } from '../config/db';
import { User } from '../models/User';
import { register, TOKEN_AUDIENCE, TOKEN_ISSUER } from '../services/authService';

const config: AppConfig = {
  nodeEnv: 'test',
  port: 5000,
  mongoUri: '',
  jwtSecret: randomBytes(48).toString('hex'),
  jwtExpiresInSeconds: 900,
  corsOrigins: ['http://localhost:5173'],
};
let database: MongoMemoryServer;
let app: ReturnType<typeof createApp>;
const account = {
  name: 'Test Engineer',
  email: 'engineer@example.com',
  password: 'Correct horse battery!',
};

beforeAll(async () => {
  // Always create our own database: never read MONGO_URI or the developer's .env.
  database = await MongoMemoryServer.create();
  config.mongoUri = database.getUri('incidentiq_auth_test');
  await connectDatabase(config.mongoUri);
  await User.init();
});
beforeEach(async () => {
  await User.deleteMany({});
  app = createApp(config);
});
afterAll(async () => {
  await mongoose.disconnect();
  if (database) await database.stop();
});

async function signup() {
  return request(app).post('/api/auth/register').send(account).expect(201);
}

test('registration normalizes email, hashes password, strips untrusted fields, and returns an expiring token', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ ...account, email: '  ENGINEER@EXAMPLE.COM ', role: 'admin', passwordHash: 'injected' })
    .expect(201);
  expect(response.body.data.user.email).toBe(account.email);
  expect(response.body.data.user).not.toHaveProperty('role');
  expect(JSON.stringify(response.body)).not.toMatch(/password|passwordHash/);
  const user = await User.findOne({ email: account.email });
  expect(user?.passwordHash).toBeUndefined();
  const stored = await User.findOne({ email: account.email }).select('+passwordHash');
  expect(stored?.passwordHash).not.toBe(account.password);
  expect(await bcrypt.compare(account.password, stored!.passwordHash)).toBe(true);
  expect(bcrypt.getRounds(stored!.passwordHash)).toBe(12);
  expect(stored!.toJSON()).not.toHaveProperty('passwordHash');
  expect(stored!.toObject()).not.toHaveProperty('passwordHash');
  const claims = jwt.verify(response.body.data.accessToken, config.jwtSecret, {
    algorithms: ['HS256'],
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
  }) as jwt.JwtPayload;
  expect(claims.sub).toBe(response.body.data.user.id);
  expect(claims.exp! - claims.iat!).toBe(900);
  const indexes = await User.collection.indexes();
  expect(indexes.filter((index) => index.key.email === 1)).toHaveLength(1);
  expect(indexes.find((index) => index.key.email === 1)?.unique).toBe(true);
});

test('normalized duplicate emails return 409', async () => {
  await signup();
  const response = await request(app)
    .post('/api/auth/register')
    .send({ ...account, email: 'ENGINEER@example.com' })
    .expect(409);
  expect(response.body).toEqual({ success: false, message: 'Email is already registered' });
  expect(await User.countDocuments()).toBe(1);
});

test('concurrent duplicate registrations are protected by the database index', async () => {
  const responses = await Promise.all([
    request(app).post('/api/auth/register').send(account),
    request(app).post('/api/auth/register').send(account),
  ]);
  expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
});

test.each([
  { name: 'A' },
  { email: 'invalid' },
  { email: { $ne: null } },
  { password: 'short' },
  { password: 'a'.repeat(73) },
  { password: 'é'.repeat(37) },
  { password: 123456789012 },
])('rejects invalid registration data: %j', async (invalid) => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ ...account, ...invalid })
    .expect(422);
  expect(response.body.success).toBe(false);
  expect(response.body.errors.every((error: object) => !('value' in error))).toBe(true);
  expect(await User.countDocuments()).toBe(0);
});

test('service validates plaintext before hashing even without HTTP validation', async () => {
  await expect(register({ ...account, password: 'short' }, config)).rejects.toMatchObject({
    statusCode: 422,
  });
  expect(await User.countDocuments()).toBe(0);
});

test('login accepts normalized email and /me returns only the authenticated user', async () => {
  const registration = await signup();
  await request(app)
    .post('/api/auth/register')
    .send({ ...account, email: 'other@example.com' })
    .expect(201);
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: ' ENGINEER@EXAMPLE.COM ', password: account.password })
    .expect(200);
  expect(JSON.stringify(response.body)).not.toMatch(/password|passwordHash/);
  const me = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${response.body.data.accessToken}`)
    .expect(200);
  expect(me.body.data.user.id).toBe(registration.body.data.user.id);
  expect(me.body.data.user.email).toBe(account.email);
  expect(me.body.data.user).not.toHaveProperty('passwordHash');
});

test('wrong passwords and unknown accounts return the same credential error', async () => {
  await signup();
  const wrong = await request(app)
    .post('/api/auth/login')
    .send({ email: account.email, password: 'wrong-password' })
    .expect(401);
  const missing = await request(app)
    .post('/api/auth/login')
    .send({ email: 'missing@example.com', password: account.password })
    .expect(401);
  expect(wrong.body).toEqual(missing.body);
});

test.each([{}, { email: account.email, password: { $ne: null } }])(
  'validates login input: %j',
  async (body) => {
    await request(app).post('/api/auth/login').send(body).expect(422);
  },
);

test.each(['', 'Basic abc', 'Bearer invalid', 'Bearer token extra'])(
  'rejects missing or malformed authorization: %s',
  async (header) => {
    await request(app).get('/api/auth/me').set('Authorization', header).expect(401);
  },
);

test.each([
  'expired',
  'wrong-secret',
  'wrong-audience',
  'wrong-issuer',
  'no-expiry',
  'bad-subject',
] as const)('rejects tokens with invalid claims: %s', async (kind) => {
  const response = await signup();
  const options: jwt.SignOptions = {
    algorithm: 'HS256',
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
    subject: response.body.data.user.id,
    expiresIn: 900,
  };
  if (kind === 'expired') options.expiresIn = -1;
  if (kind === 'wrong-audience') options.audience = 'other-client';
  if (kind === 'wrong-issuer') options.issuer = 'other-api';
  if (kind === 'no-expiry') delete options.expiresIn;
  if (kind === 'bad-subject') options.subject = 'invalid-id';
  const token = jwt.sign(
    {},
    kind === 'wrong-secret' ? 'unrelated-test-secret' : config.jwtSecret,
    options,
  );
  const result = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`)
    .expect(401);
  if (kind === 'expired') expect(result.body.message).toBe('Token has expired');
});

test('rejects a token after its user is deleted', async () => {
  const response = await signup();
  await User.deleteMany({});
  await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${response.body.data.accessToken}`)
    .expect(401);
});

test('CORS allows the configured origin and rejects other origins', async () => {
  const allowed = await request(app)
    .get('/api/health')
    .set('Origin', config.corsOrigins[0])
    .expect(200);
  expect(allowed.headers['access-control-allow-origin']).toBe(config.corsOrigins[0]);
  const denied = await request(app)
    .get('/api/health')
    .set('Origin', 'https://untrusted.example')
    .expect(403);
  expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  await request(app)
    .options('/api/auth/login')
    .set('Origin', config.corsOrigins[0])
    .set('Access-Control-Request-Method', 'POST')
    .expect(204);
});

test('returns controlled errors for malformed JSON, oversized bodies, and unknown routes', async () => {
  await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{broken')
    .expect(400);
  await request(app)
    .post('/api/auth/login')
    .send({ data: 'x'.repeat(17000) })
    .expect(413);
  const result = await request(app).get('/api/missing').expect(404);
  expect(result.body).toEqual({ success: false, message: 'Route not found' });
});

test('registration and login share a per-IP rate limit', async () => {
  for (let i = 0; i < 20; i++)
    await request(app)
      .post(i % 2 ? '/api/auth/login' : '/api/auth/register')
      .send({})
      .expect(422);
  const result = await request(app).post('/api/auth/login').send({}).expect(429);
  expect(result.headers['retry-after']).toBeDefined();
  expect(result.body.success).toBe(false);
  await request(app).get('/api/health').expect(200);
});

test('readiness returns 503 when MongoDB disconnects', async () => {
  await mongoose.disconnect();
  try {
    const result = await request(app).get('/api/health').expect(503);
    expect(result.body.data.database).toBe('not connected');
  } finally {
    await connectDatabase(config.mongoUri);
  }
});
