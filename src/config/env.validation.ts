import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(3999),
  LOG_LEVEL: Joi.string().valid('fatal', 'error', 'warn', 'info', 'debug', 'trace').default('info'),

  DATABASE_URL: Joi.string()
    .uri({ scheme: ['postgres', 'postgresql'] })
    .required(),
  DATABASE_SSL: Joi.boolean().default(false),
  DATABASE_POOL_MAX: Joi.number().default(10),
  DATABASE_STATEMENT_TIMEOUT_MS: Joi.number().default(30000),

  JWT_ACCESS_SECRET: Joi.string().min(16).required(),
  JWT_ACCESS_TTL: Joi.string().default('15m'),
  JWT_REFRESH_SECRET: Joi.string().min(16).required(),
  JWT_REFRESH_TTL_DAYS: Joi.number().default(14),

  CORS_ORIGINS: Joi.string().default(''),

  THROTTLE_TTL_SECONDS: Joi.number().default(60),
  THROTTLE_LIMIT: Joi.number().default(100),
  THROTTLE_LOGIN_LIMIT: Joi.number().default(5),

  CHROMIUM_PATH: Joi.string().allow('').optional(),

  ETL_SOURCE_B1_URL: Joi.string().allow('').optional(),
  ETL_SOURCE_B2_URL: Joi.string().allow('').optional(),

  // Respaldo opcional de los PDF de afiliación en Supabase Storage.
  REPORTS_STORAGE_ENABLED: Joi.boolean().default(false),
  SUPABASE_URL: Joi.string().when('REPORTS_STORAGE_ENABLED', {
    is: true,
    then: Joi.string().uri().required(),
    otherwise: Joi.string().allow('').optional(),
  }),
  SUPABASE_SERVICE_ROLE_KEY: Joi.string().when('REPORTS_STORAGE_ENABLED', {
    is: true,
    then: Joi.string().required(),
    otherwise: Joi.string().allow('').optional(),
  }),
  SUPABASE_STORAGE_BUCKET: Joi.string().default('affiliation-reports'),
});
