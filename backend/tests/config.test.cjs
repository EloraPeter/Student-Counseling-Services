const test = require('node:test');
const assert = require('node:assert/strict');
const { loadConfig } = require('../config.js');

const baseEnv = {
  DB_USER: 'local_user',
  DB_HOST: '127.0.0.1',
  DB_NAME: 'student_counseling',
  DB_PASSWORD: 'local-only-password',
  JWT_SECRET: 'j'.repeat(40),
  SESSION_SECRET: 's'.repeat(40),
};

test('required database and signing settings must be supplied', () => {
  assert.throws(() => loadConfig({}), /DB_USER, DB_HOST, DB_NAME, DB_PASSWORD, JWT_SECRET, SESSION_SECRET/);
});

test('short signing secrets are rejected', () => {
  assert.throws(() => loadConfig({ ...baseEnv, JWT_SECRET: 'too-short' }), /JWT_SECRET.*32 characters/);
  assert.throws(() => loadConfig({ ...baseEnv, SESSION_SECRET: 'too-short' }), /SESSION_SECRET.*32 characters/);
  assert.throws(() => loadConfig({ ...baseEnv, SESSION_SECRET: baseEnv.JWT_SECRET }), /must be different values/);
});

test('production cannot start while the prototype uses in-memory sessions', () => {
  assert.throws(() => loadConfig({ ...baseEnv, NODE_ENV: 'production' }), /not production-ready/);
});

test('valid settings parse an allowlist and database SSL options', () => {
  const config = loadConfig({
    ...baseEnv,
    PORT: '3100',
    DB_SSL: 'true',
    CORS_ORIGIN: 'https://school.example, https://portal.example',
  });
  assert.equal(config.port, 3100);
  assert.equal(config.allowedOrigins.has('https://school.example'), true);
  assert.equal(config.allowedOrigins.has('https://portal.example'), true);
  assert.equal(config.allowedOrigins.has('https://unexpected.example'), false);
  assert.deepEqual(config.database.ssl, { rejectUnauthorized: true });
});

test('invalid ports are rejected', () => {
  assert.throws(() => loadConfig({ ...baseEnv, PORT: 'not-a-port' }), /valid TCP port/);
  assert.throws(() => loadConfig({ ...baseEnv, DB_PORT: 'not-a-port' }), /DB_PORT must be a valid TCP port/);
});
