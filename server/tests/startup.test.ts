import { execFile } from 'child_process';
import { createServer } from 'net';
import { randomBytes } from 'crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';

async function unusedPort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No test port');
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  return address.port;
}

function run(script: string, overrides: NodeJS.ProcessEnv) {
  return new Promise<{ code: string | number; stdout: string; stderr: string }>((resolve) => {
    execFile(
      process.execPath,
      ['-e', script],
      {
        cwd: process.cwd(),
        timeout: 20000,
        env: {
          ...process.env,
          NODE_ENV: 'test',
          JWT_SECRET: randomBytes(48).toString('hex'),
          JWT_EXPIRES_IN_SECONDS: '900',
          CORS_ORIGINS: 'http://localhost:5173',
          ...overrides,
        },
      },
      (error, stdout, stderr) => resolve({ code: error?.code || (error ? 1 : 0), stdout, stderr }),
    );
  });
}

test('compiled server rejects missing required configuration before listening', async () => {
  const result = await run("require('./dist/server.js')", { MONGO_URI: '', JWT_SECRET: '' });
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('Invalid environment configuration');
  expect(result.stdout).not.toContain('listening');
});

test('compiled server refuses to listen when MongoDB is unavailable', async () => {
  const port = await unusedPort();
  const result = await run("require('./dist/server.js')", {
    MONGO_URI: `mongodb://127.0.0.1:${port}/unavailable`,
  });
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('Database startup failed');
  expect(result.stdout).not.toContain('listening');
});

test.each(['SIGTERM', 'SIGINT'])(
  'compiled server becomes ready and drains connections on %s',
  async (signal) => {
    const database = await MongoMemoryServer.create();
    const port = await unusedPort();
    try {
      const result = await run(
        `
      require('./dist/server.js');
      const poll = setInterval(async () => {
        try {
          const response = await fetch('http://127.0.0.1:${port}/api/health');
          if (response.status === 200) {
            clearInterval(poll);
            console.log('READINESS_VERIFIED');
            process.emit('${signal}');
          }
        } catch {}
      }, 200);
    `,
        { MONGO_URI: database.getUri('incidentiq_startup_test'), PORT: String(port) },
      );
      expect(result.code).toBe(0);
      expect(result.stdout).toContain('READINESS_VERIFIED');
      expect(result.stderr).toBe('');
      await expect(fetch(`http://127.0.0.1:${port}/api/health`)).rejects.toThrow();
    } finally {
      await database.stop();
    }
  },
);
