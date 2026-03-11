import 'dotenv/config';

function require(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function optional(name: string, fallback: string): string {
  return process.env[name] ?? fallback;
}

export const config = {
  port: parseInt(optional('PORT', '3001'), 10),
  evolutionApiUrl: require('EVOLUTION_API_URL'),
  evolutionApiKey: require('EVOLUTION_API_KEY'),
  defaultInstanceName: optional('INSTANCE_NAME', 'default'),
  redisUrl: optional('REDIS_URL', 'redis://localhost:6379'),
  queueConcurrency: parseInt(optional('QUEUE_CONCURRENCY', '10'), 10),
  queueRateLimit: parseInt(optional('QUEUE_RATE_LIMIT', '15'), 10),
};
