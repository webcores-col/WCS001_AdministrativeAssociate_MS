export interface AppConfig {
  nodeEnv: string;
  port: number;
  logLevel: string;
  database: {
    url: string;
    ssl: boolean;
    poolMax: number;
    statementTimeoutMs: number;
  };
  jwt: {
    accessSecret: string;
    accessTtl: string;
    refreshSecret: string;
    refreshTtlDays: number;
  };
  corsOrigins: string[];
  throttle: {
    ttlSeconds: number;
    limit: number;
    loginLimit: number;
  };
  chromiumPath?: string;
  reportsStorage: {
    enabled: boolean;
    supabaseUrl?: string;
    supabaseServiceRoleKey?: string;
    bucket: string;
  };
}

export default (): AppConfig => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3999', 10),
  logLevel: process.env.LOG_LEVEL ?? 'info',
  database: {
    url: process.env.DATABASE_URL as string,
    ssl: process.env.DATABASE_SSL === 'true',
    poolMax: parseInt(process.env.DATABASE_POOL_MAX ?? '10', 10),
    statementTimeoutMs: parseInt(process.env.DATABASE_STATEMENT_TIMEOUT_MS ?? '30000', 10),
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET as string,
    accessTtl: process.env.JWT_ACCESS_TTL ?? '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET as string,
    refreshTtlDays: parseInt(process.env.JWT_REFRESH_TTL_DAYS ?? '14', 10),
  },
  corsOrigins: (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  throttle: {
    ttlSeconds: parseInt(process.env.THROTTLE_TTL_SECONDS ?? '60', 10),
    limit: parseInt(process.env.THROTTLE_LIMIT ?? '100', 10),
    loginLimit: parseInt(process.env.THROTTLE_LOGIN_LIMIT ?? '5', 10),
  },
  chromiumPath: process.env.CHROMIUM_PATH || undefined,
  reportsStorage: {
    enabled: process.env.REPORTS_STORAGE_ENABLED === 'true',
    supabaseUrl: process.env.SUPABASE_URL || undefined,
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || undefined,
    bucket: process.env.SUPABASE_STORAGE_BUCKET || 'affiliation-reports',
  },
});
