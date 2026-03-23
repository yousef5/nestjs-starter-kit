import Joi from 'joi';

export const configValidationSchema = Joi.object({
  APP_NAME: Joi.string().default('NestJS Starter Kit'),
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test', 'staging')
    .default('development'),
  PORT: Joi.number().port().default(3000),
  API_PREFIX: Joi.string().default('api'),
  FRONTEND_URL: Joi.string().uri().default('http://localhost:3000'),
  DEBUG: Joi.boolean().default(false),

  DATABASE_URL: Joi.string().required().messages({
    'any.required': 'DATABASE_URL is required. Example: postgresql://user:pass@localhost:5432/dbname',
  }),

  JWT_SECRET: Joi.string().min(32).required().messages({
    'string.min': 'JWT_SECRET must be at least 32 characters for security',
    'any.required': 'JWT_SECRET is required',
  }),
  JWT_EXPIRES_IN: Joi.string().default('15m'),
  JWT_REFRESH_SECRET: Joi.string().allow('').default(''),
  REFRESH_TOKEN_EXPIRES_IN: Joi.string().default('7d'),
  BCRYPT_SALT_ROUNDS: Joi.number().integer().min(4).max(16).default(12),
  MAX_LOGIN_ATTEMPTS: Joi.number().integer().min(1).default(5),
  LOCK_DURATION_MINUTES: Joi.number().integer().min(1).default(30),

  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().port().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').default(''),
  REDIS_DB: Joi.number().integer().min(0).default(0),
  REDIS_KEY_PREFIX: Joi.string().default('nestjs:'),

  MAIL_HOST: Joi.string().default('localhost'),
  MAIL_PORT: Joi.number().port().default(587),
  MAIL_SECURE: Joi.boolean().default(false),
  MAIL_USER: Joi.string().allow('').default(''),
  MAIL_PASSWORD: Joi.string().allow('').default(''),
  MAIL_FROM_NAME: Joi.string().default('NestJS Starter Kit'),
  MAIL_FROM_EMAIL: Joi.string().email().default('noreply@example.com'),

  STORAGE_DRIVER: Joi.string().valid('local', 's3').default('local'),
  STORAGE_LOCAL_PATH: Joi.string().default('./uploads'),
  STORAGE_MAX_FILE_SIZE: Joi.number().integer().default(10 * 1024 * 1024),
  S3_BUCKET: Joi.string().allow('').default(''),
  S3_REGION: Joi.string().allow('').default(''),
  S3_ACCESS_KEY: Joi.string().allow('').default(''),
  S3_SECRET_KEY: Joi.string().allow('').default(''),
  S3_ENDPOINT: Joi.string().allow('').default(''),

  THROTTLE_TTL: Joi.number().integer().default(60),
  THROTTLE_LIMIT: Joi.number().integer().default(60),
});
