/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface DatabaseStatus {
  engine: 'PostgreSQL + PostGIS';
  isConfigured: boolean;
  connectionState: 'CONNECTED' | 'NOT_CONFIGURED' | 'ERROR';
  databaseUrlMasked?: string;
  hasPostGIS: boolean;
  activePoolSize: number;
  lastCheckedAt: string;
  error?: string;
}

export class DatabaseUnavailableError extends Error {
  readonly status = 503;

  constructor() {
    super('Persistent database is unavailable.');
    this.name = 'DatabaseUnavailableError';
  }
}

let pool: Pool | null = null;
let isConnected = false;
let hasPostGisExtension = false;
let connectionError: string | undefined;

const directDatabaseUrl = process.env.DATABASE_URL?.trim();
const pooledDatabaseUrl = process.env.DATABASE_URL_POOLED?.trim();
const databaseUrl = pooledDatabaseUrl || directDatabaseUrl;
const isUsableDatabaseUrl = (value: string | undefined): value is string =>
  !!value && !/placeholder|change.?me|example|replace|generate|my_/i.test(value);
const sslForDatabaseUrl = (value: string): { rejectUnauthorized: true } | undefined =>
  process.env.NODE_ENV === 'production' && !/localhost/i.test(value)
    ? { rejectUnauthorized: true }
    : undefined;

if (isUsableDatabaseUrl(databaseUrl)) {
  try {
    pool = new Pool({
      connectionString: databaseUrl,
      ssl: sslForDatabaseUrl(databaseUrl),
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    pool.on('error', () => {
      console.warn('⚠️ [PostgreSQL Pool Warning]: Database connection error.');
    });
  } catch {
    connectionError = 'Database connection unavailable';
    console.warn('⚠️ [PostgreSQL Init Notice]: Database connection could not be initialized.');
  }
}

/**
 * Initializes database connection and runs schema migrations if connected
 */
export async function initializeDatabase(): Promise<DatabaseStatus> {
  if (!pool) {
    if (process.env.NODE_ENV === 'production') {
      console.warn('⚠️ [PostgreSQL]: Database is not configured; production database-backed APIs will be unavailable.');
    }
    return getDatabaseStatus();
  }

  if (
    process.env.NODE_ENV === 'production' &&
    pooledDatabaseUrl &&
    !isUsableDatabaseUrl(directDatabaseUrl)
  ) {
    connectionError = 'Direct database URL required for schema initialization';
    console.error('⚠️ [PostgreSQL]: DATABASE_URL is required alongside DATABASE_URL_POOLED in production.');
    return getDatabaseStatus();
  }

  const migrationPool = pooledDatabaseUrl && isUsableDatabaseUrl(directDatabaseUrl)
    ? new Pool({
      connectionString: directDatabaseUrl,
      ssl: sslForDatabaseUrl(directDatabaseUrl),
      max: 1,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    })
    : pool;

  try {
    const client = await migrationPool.connect();
    try {
      // 1. Verify PostGIS extension
      const postgisCheck = await client.query(`
        SELECT default_version, installed_version 
        FROM pg_available_extensions 
        WHERE name = 'postgis';
      `);

      if (postgisCheck.rows.length > 0 && postgisCheck.rows[0].installed_version) {
        hasPostGisExtension = true;
      } else {
        await client.query('CREATE EXTENSION IF NOT EXISTS postgis;');
        const installedPostgis = await client.query(
          "SELECT 1 FROM pg_extension WHERE extname = 'postgis' LIMIT 1"
        );
        hasPostGisExtension = installedPostgis.rows.length > 0;
        if (!hasPostGisExtension) {
          throw new Error('PostGIS extension is unavailable.');
        }
      }

      // 2. Run schema.sql migrations if tables don't exist
      const tableCheck = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'facilities'
        );
      `);

      if (!tableCheck.rows[0].exists) {
        const schemaPath = path.resolve(__dirname, 'schema.sql');
        if (fs.existsSync(schemaPath)) {
          const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
          await client.query(schemaSql);
          console.log('✅ PostgreSQL Schema and PostGIS tables migrated successfully.');
        }
      }

      await client.query(`
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS languages TEXT[] NOT NULL DEFAULT '{}';
        ALTER TABLE volunteers ADD COLUMN IF NOT EXISTS availability_time VARCHAR(150);
        ALTER TYPE facility_category ADD VALUE IF NOT EXISTS 'POLICE';
        ALTER TYPE facility_category ADD VALUE IF NOT EXISTS 'ENTRY_GATE';
        ALTER TYPE facility_category ADD VALUE IF NOT EXISTS 'EXIT_GATE';
        ALTER TYPE facility_category ADD VALUE IF NOT EXISTS 'PEDESTRIAN';
        ALTER TYPE facility_category ADD VALUE IF NOT EXISTS 'VEHICLE';
        ALTER TYPE facility_category ADD VALUE IF NOT EXISTS 'RESTRICTED';
        ALTER TYPE facility_category ADD VALUE IF NOT EXISTS 'EMERGENCY';
        ALTER TYPE facility_category ADD VALUE IF NOT EXISTS 'LOST_FOUND';
        CREATE UNIQUE INDEX IF NOT EXISTS idx_volunteers_user_id_unique
          ON volunteers (user_id) WHERE user_id IS NOT NULL;
        CREATE TABLE IF NOT EXISTS team_members (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          full_name VARCHAR(150) NOT NULL,
          designation VARCHAR(120) NOT NULL,
          photo_path VARCHAR(255),
          photo_permission_confirmed BOOLEAN NOT NULL DEFAULT false,
          is_demo BOOLEAN NOT NULL DEFAULT false,
          is_published BOOLEAN NOT NULL DEFAULT false,
          created_by UUID REFERENCES users(id) ON DELETE SET NULL,
          created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_team_members_public
          ON team_members (is_published, created_at DESC);
        ALTER TABLE team_members ADD COLUMN IF NOT EXISTS photo_permission_confirmed BOOLEAN NOT NULL DEFAULT false;
        ALTER TABLE team_members ADD COLUMN IF NOT EXISTS biography TEXT;
        CREATE TABLE IF NOT EXISTS team_demo_seed_state (
          seed_key VARCHAR(100) PRIMARY KEY,
          seeded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS festival_config (
          config_key VARCHAR(50) PRIMARY KEY,
          config_json JSONB NOT NULL,
          updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
          updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS donations (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          reference_code VARCHAR(32) UNIQUE NOT NULL,
          donor_name VARCHAR(120) NOT NULL,
          phone VARCHAR(20) NOT NULL,
          email VARCHAR(160),
          city VARCHAR(120),
          pan VARCHAR(16),
          amount_inr INTEGER NOT NULL CHECK (amount_inr >= 1 AND amount_inr <= 10000000),
          purpose VARCHAR(60) NOT NULL,
          payment_mode VARCHAR(30) NOT NULL,
          utr_reference VARCHAR(80),
          proof_file TEXT,
          message TEXT,
          status VARCHAR(30) NOT NULL DEFAULT 'PENDING_VERIFICATION',
          admin_note TEXT,
          verified_by UUID REFERENCES users(id) ON DELETE SET NULL,
          verified_at TIMESTAMP WITH TIME ZONE,
          created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        ALTER TABLE donations ADD COLUMN IF NOT EXISTS proof_file TEXT;
        CREATE INDEX IF NOT EXISTS idx_donations_status_created
          ON donations (status, created_at DESC);
        CREATE TABLE IF NOT EXISTS pilgrim_feedback (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          reference_code VARCHAR(32) UNIQUE NOT NULL,
          name VARCHAR(120),
          phone VARCHAR(20),
          city VARCHAR(120),
          category VARCHAR(40) NOT NULL DEFAULT 'EXPERIENCE',
          rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
          message TEXT NOT NULL,
          status VARCHAR(24) NOT NULL DEFAULT 'NEW',
          created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_pilgrim_feedback_created
          ON pilgrim_feedback (created_at DESC);
      `);

      isConnected = true;
      connectionError = undefined;
      console.log('✅ Connected to PostgreSQL + PostGIS database.');
    } finally {
      client.release();
    }
  } catch (err: any) {
    isConnected = false;
    connectionError = 'Database connection unavailable';
    const safeCode = err?.code ? ` (${String(err.code)})` : '';
    console.warn(`⚠️ [PostgreSQL]: Database connection or schema initialization failed${safeCode}.`);
    return getDatabaseStatus();
  } finally {
    if (migrationPool !== pool) {
      await migrationPool.end();
    }
  }

  return getDatabaseStatus();
}

/**
 * Returns current database connection and PostGIS status
 */
export function getDatabaseStatus(): DatabaseStatus {
  const isConfigured = isUsableDatabaseUrl(databaseUrl);
  let masked = '';
  if (databaseUrl) {
    try {
      const parsed = new URL(databaseUrl.replace(/^postgresql:\/\//i, 'http://'));
      masked = `postgresql://${parsed.username || 'user'}:***@${parsed.host}${parsed.pathname}`;
    } catch {
      masked = 'postgresql://***';
    }
  }

  return {
    engine: 'PostgreSQL + PostGIS',
    isConfigured,
    connectionState: isConnected
      ? 'CONNECTED'
      : connectionError
        ? 'ERROR'
        : 'NOT_CONFIGURED',
    databaseUrlMasked: isConfigured ? masked : 'Not configured (development-only in-memory fallback)',
    hasPostGIS: hasPostGisExtension,
    activePoolSize: pool ? pool.totalCount : 0,
    lastCheckedAt: new Date().toISOString(),
    error: connectionError,
  };
}

/**
 * Executes a SQL query on PostgreSQL pool if available, otherwise returns null
 */
export async function executeQuery<T = any>(text: string, params: any[] = []): Promise<T[] | null> {
  if (!pool || !isConnected) {
    if (process.env.NODE_ENV === 'production') {
      throw new DatabaseUnavailableError();
    }
    return null;
  }
  try {
    const res = await pool.query(text, params);
    return res.rows as T[];
  } catch (err: any) {
    const safeCode = err?.code ? ` code=${String(err.code)}` : '';
    console.error(`Database query failed.${safeCode}`);
    throw new DatabaseUnavailableError();
  }
}
