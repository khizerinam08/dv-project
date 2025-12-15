import { Pool, PoolConfig } from 'pg';

const config: PoolConfig = {
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

// Create a singleton pool instance
const globalForPg = globalThis as unknown as {
  pool: Pool | undefined;
};

export const pool = globalForPg.pool ?? new Pool(config);

if (process.env.NODE_ENV !== 'production') {
  globalForPg.pool = pool;
}

// Helper function to execute queries
export async function query<T>(text: string, params?: unknown[]): Promise<T[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(text, params);
    return result.rows as T[];
  } finally {
    client.release();
  }
}

// Helper for single row queries
export async function queryOne<T>(text: string, params?: unknown[]): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

// Types for our crime data
export interface CrimeRecord {
  dr_no: string;
  date_reported: Date;
  date_occurrence: Date;
  time_occurrence: string;
  area_name: string;
  part_1_2: number;
  crime_code: number;
  crime_desc: string;
  mocodes: string | null;
  victim_age: number | null;
  victim_sex: string | null;
  victim_descent: string | null;
  premise: string | null;
  weapon: string | null;
  status: string | null;
  location: string | null;
  lat: number;
  lon: number;
}

export interface CrimePoint {
  id: string;
  lat: number;
  lon: number;
  crime_desc: string;
  date_occurrence: string;
  area_name: string;
  victim_age: number | null;
  victim_sex: string | null;
}

export interface CrimeStats {
  total_crimes: number;
  crimes_by_type: { crime_desc: string; count: number }[];
  crimes_by_hour: { hour: number; count: number }[];
  crimes_by_area: { area_name: string; count: number }[];
  crimes_by_day: { date: string; count: number }[];
}
