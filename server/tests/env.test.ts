import { validateEnvironment } from '../config/env';

const valid = {
  NODE_ENV: 'test',
  PORT: '5000',
  MONGO_URI: 'mongodb://127.0.0.1:27017/test',
  JWT_SECRET: 'test-only-secret-with-at-least-32-bytes',
  CORS_ORIGINS: 'http://localhost:5173',
};

test('parses valid configuration with a default 15-minute token lifetime', () => {
  expect(validateEnvironment(valid)).toMatchObject({
    port: 5000,
    jwtExpiresInSeconds: 900,
    corsOrigins: ['http://localhost:5173'],
  });
});
test.each([
  { MONGO_URI: '' },
  { MONGO_URI: 'https://example.com' },
  { MONGO_URI: 'mongodb://<placeholder>' },
  { JWT_SECRET: '' },
  { JWT_SECRET: 'short' },
  { JWT_SECRET: 'replace-with-a-random-secret-of-at-least-32-bytes' },
  { CORS_ORIGINS: '*' },
  { CORS_ORIGINS: '' },
  { CORS_ORIGINS: 'https://example.com/path' },
  { PORT: 'NaN' },
  { PORT: '0' },
  { PORT: '65536' },
  { NODE_ENV: 'unknown' },
  { JWT_EXPIRES_IN_SECONDS: '0' },
  { JWT_EXPIRES_IN_SECONDS: '900seconds' },
])('rejects invalid configuration: %j', (overrides) => {
  expect(() => validateEnvironment({ ...valid, ...overrides })).toThrow(
    'Invalid environment configuration',
  );
});
test('configuration errors never include supplied secrets or connection strings', () => {
  const secret = 'short-secret';
  const uri = 'bad://user:sensitive-password@host';
  try {
    validateEnvironment({ ...valid, JWT_SECRET: secret, MONGO_URI: uri });
    throw new Error('expected rejection');
  } catch (error) {
    expect((error as Error).message).not.toContain(secret);
    expect((error as Error).message).not.toContain(uri);
  }
});
