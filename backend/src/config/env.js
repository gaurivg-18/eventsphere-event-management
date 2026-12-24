import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// Always load backend/.env, even when a script runs from the project root.
const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
dotenv.config({ path: path.join(backendRoot, '.env'), quiet: true });

export const env = {
  // API_PORT avoids collisions with a PORT variable that other tools may set
  port: Number(process.env.API_PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  databaseSsl: process.env.DATABASE_SSL === 'true',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 12,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5173',
};

// Fail fast when the server cannot work safely.
export function assertServerConfig() {
  const problems = [];

  if (!env.databaseUrl) {
    problems.push('DATABASE_URL is missing');
  }
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    problems.push('JWT_SECRET is missing or shorter than 32 characters');
  }
  if (!Number.isInteger(env.bcryptRounds) || env.bcryptRounds < 10 || env.bcryptRounds > 14) {
    problems.push('BCRYPT_ROUNDS must be a whole number between 10 and 14');
  }

  if (problems.length > 0) {
    throw new Error(
      `Invalid environment configuration: ${problems.join('; ')}. ` +
        'Copy backend/.env.example to backend/.env and fill in real values.'
    );
  }
}
