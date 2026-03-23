export interface AppConfig {
  name: string;
  env: string;
  port: number;
  apiPrefix: string;
  frontendUrl: string;
  debug: boolean;
}

export interface DatabaseConfig {
  url: string;
}

export interface AuthConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
  refreshTokenExpiresIn: string;
  bcryptSaltRounds: number;
  maxLoginAttempts: number;
  lockDurationMinutes: number;
}

export interface RedisConfig {
  host: string;
  port: number;
  password: string;
  db: number;
  keyPrefix: string;
}

export interface MailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  fromName: string;
  fromEmail: string;
}

export interface StorageConfig {
  driver: 'local' | 's3';
  localPath: string;
  maxFileSize: number;
  s3Bucket: string;
  s3Region: string;
  s3AccessKey: string;
  s3SecretKey: string;
  s3Endpoint: string;
}

export interface ThrottleConfig {
  ttl: number;
  limit: number;
}

export interface AllConfig {
  app: AppConfig;
  database: DatabaseConfig;
  auth: AuthConfig;
  redis: RedisConfig;
  mail: MailConfig;
  storage: StorageConfig;
  throttle: ThrottleConfig;
}
