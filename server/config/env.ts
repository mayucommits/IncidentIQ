export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  mongoUri: string;
  jwtSecret: string;
  jwtExpiresInSeconds: number;
  corsOrigins: string[];
}

export function validateEnvironment(env: NodeJS.ProcessEnv): AppConfig {
  const errors: string[] = [];
  const nodeEnv = env.NODE_ENV || 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv))
    errors.push('NODE_ENV must be development, test, or production');
  const port = env.PORT || '5000';
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535)
    errors.push('PORT must be an integer from 1 to 65535');
  const mongoUri = env.MONGO_URI?.trim() || '';
  if (!/^mongodb(?:\+srv)?:\/\/\S+$/.test(mongoUri) || /[<>]/.test(mongoUri))
    errors.push('MONGO_URI must be a MongoDB connection string without placeholders');
  const jwtSecret = env.JWT_SECRET || '';
  if (Buffer.byteLength(jwtSecret) < 32 || /replace|change.?me|your.?secret/i.test(jwtSecret))
    errors.push('JWT_SECRET must contain at least 32 bytes and must not be a placeholder');
  const expires = env.JWT_EXPIRES_IN_SECONDS || '900';
  if (!/^\d+$/.test(expires) || Number(expires) < 60 || Number(expires) > 86400)
    errors.push('JWT_EXPIRES_IN_SECONDS must be an integer from 60 to 86400');
  const corsOrigins = (env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (
    !corsOrigins.length ||
    corsOrigins.some((origin) => {
      try {
        const url = new URL(origin);
        return !['http:', 'https:'].includes(url.protocol) || url.origin !== origin;
      } catch {
        return true;
      }
    })
  )
    errors.push(
      'CORS_ORIGINS must contain comma-separated HTTP(S) origins without paths or wildcards',
    );
  if (errors.length) throw new Error(`Invalid environment configuration: ${errors.join('; ')}`);
  return {
    nodeEnv: nodeEnv as AppConfig['nodeEnv'],
    port: Number(port),
    mongoUri,
    jwtSecret,
    jwtExpiresInSeconds: Number(expires),
    corsOrigins,
  };
}
