function loadConfig(env = process.env) {
  const required = ['DB_USER', 'DB_HOST', 'DB_NAME', 'DB_PASSWORD', 'JWT_SECRET', 'SESSION_SECRET'];
  const missing = required.filter((key) => !env[key] || !env[key].trim());
  if (missing.length) {
    throw new Error(`Missing required environment settings: ${missing.join(', ')}. Copy .env.example and configure private values.`);
  }

  for (const key of ['JWT_SECRET', 'SESSION_SECRET']) {
    if (env[key].length < 32) throw new Error(`${key} must contain at least 32 characters.`);
  }
  if (env.JWT_SECRET === env.SESSION_SECRET) throw new Error('JWT_SECRET and SESSION_SECRET must be different values.');

  if (env.NODE_ENV === 'production') {
    throw new Error('This prototype is not production-ready; persistent sessions and a deployment security review are still required.');
  }

  const port = Number(env.PORT || 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid TCP port.');
  const databasePort = Number(env.DB_PORT || 5432);
  if (!Number.isInteger(databasePort) || databasePort < 1 || databasePort > 65535) throw new Error('DB_PORT must be a valid TCP port.');

  return {
    port,
    nodeEnv: env.NODE_ENV || 'development',
    jwtSecret: env.JWT_SECRET,
    sessionSecret: env.SESSION_SECRET,
    allowedOrigins: new Set((env.CORS_ORIGIN || 'http://localhost:3001').split(',').map((origin) => origin.trim()).filter(Boolean)),
    database: {
      user: env.DB_USER,
      host: env.DB_HOST,
      database: env.DB_NAME,
      password: env.DB_PASSWORD,
      port: databasePort,
      ssl: env.DB_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
    },
    email: {
      service: env.EMAIL_SERVICE || 'gmail',
      user: env.EMAIL_USER,
      password: env.EMAIL_PASS,
    },
  };
}

module.exports = { loadConfig };
