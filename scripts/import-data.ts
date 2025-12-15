/**
 * ETL Script for importing Crime_Data_Cleaned.csv into PostgreSQL/PostGIS
 * 
 * Usage:
 *   npx ts-node scripts/import-data.ts
 *   
 * Or with environment variables:
 *   DATABASE_URL=postgresql://user:pass@host:5432/db npx ts-node scripts/import-data.ts
 */

import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';

// Configuration
const CSV_PATH = path.join(__dirname, '..', 'data', 'Crime_Data_Cleaned.csv');
const BATCH_SIZE = 5000;

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/crime_viz',
});

interface CsvRow {
  DR_NO: string;
  'Date Rptd': string;
  'DATE OCC': string;
  'TIME OCC': string;
  'AREA NAME': string;
  'Part 1-2': string;
  'Crm Cd': string;
  'Crm Cd Desc': string;
  Mocodes: string;
  'Vict Age': string;
  'Vict Sex': string;
  'Vict Descent': string;
  'Premis Desc': string;
  'Weapon Desc': string;
  'Status Desc': string;
  LOCATION: string;
  LAT: string;
  LON: string;
}

function parseTimeOcc(timeStr: string): string {
  // TIME OCC is in HHMM format (e.g., "0845" = 08:45)
  const padded = timeStr.padStart(4, '0');
  const hours = padded.slice(0, 2);
  const minutes = padded.slice(2, 4);
  return `${hours}:${minutes}:00`;
}

function parseTimestamp(dateStr: string, timeStr: string): string {
  // Combine DATE OCC (YYYY-MM-DD) with TIME OCC (HHMM)
  const time = parseTimeOcc(timeStr);
  return `${dateStr} ${time}`;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  
  return result;
}

async function createSchema(): Promise<void> {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  
  console.log('Creating database schema...');
  await pool.query(schema);
  console.log('Schema created successfully.');
}

async function importData(): Promise<void> {
  const fileStream = fs.createReadStream(CSV_PATH, { encoding: 'utf-8' });
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity,
  });

  let headers: string[] = [];
  let batch: string[][] = [];
  let totalRows = 0;
  let skippedRows = 0;
  let isFirstLine = true;

  console.log('Starting data import...');
  console.log(`Reading from: ${CSV_PATH}`);

  for await (const line of rl) {
    if (isFirstLine) {
      headers = parseCsvLine(line);
      console.log('CSV Headers:', headers);
      isFirstLine = false;
      continue;
    }

    const values = parseCsvLine(line);
    
    if (values.length !== headers.length) {
      skippedRows++;
      continue;
    }

    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = values[index];
    });

    // Validate required fields
    const lat = parseFloat(row['LAT']);
    const lon = parseFloat(row['LON']);
    
    if (isNaN(lat) || isNaN(lon) || lat === 0 || lon === 0) {
      skippedRows++;
      continue;
    }

    // Validate coordinates are within LA bounds (roughly)
    if (lat < 33.5 || lat > 34.9 || lon < -119 || lon > -117) {
      skippedRows++;
      continue;
    }

    batch.push([
      row['DR_NO'],
      row['Date Rptd'],
      parseTimestamp(row['DATE OCC'], row['TIME OCC']),
      parseTimeOcc(row['TIME OCC']),
      row['AREA NAME'] || null,
      row['Part 1-2'] || null,
      row['Crm Cd'],
      row['Crm Cd Desc'],
      row['Mocodes'] === 'None' ? null : row['Mocodes'],
      row['Vict Age'] === '0' ? null : row['Vict Age'],
      row['Vict Sex'] === 'Unknown' ? null : row['Vict Sex'],
      row['Vict Descent'] === 'Unknown' ? null : row['Vict Descent'],
      row['Premis Desc'] || null,
      row['Weapon Desc'] || null,
      row['Status Desc'] || null,
      row['LOCATION'] || null,
      lon.toString(),
      lat.toString(),
    ] as unknown as string[]);

    if (batch.length >= BATCH_SIZE) {
      await insertBatch(batch);
      totalRows += batch.length;
      process.stdout.write(`\rImported ${totalRows.toLocaleString()} rows...`);
      batch = [];
    }
  }

  // Insert remaining rows
  if (batch.length > 0) {
    await insertBatch(batch);
    totalRows += batch.length;
  }

  console.log(`\nImport complete!`);
  console.log(`Total rows imported: ${totalRows.toLocaleString()}`);
  console.log(`Rows skipped: ${skippedRows.toLocaleString()}`);
}

async function insertBatch(batch: string[][]): Promise<void> {
  const values: unknown[] = [];
  const placeholders: string[] = [];
  
  batch.forEach((row, rowIndex) => {
    const rowPlaceholders: string[] = [];
    row.forEach((value, colIndex) => {
      const paramIndex = rowIndex * row.length + colIndex + 1;
      if (colIndex === 16 || colIndex === 17) {
        // lon and lat for geometry - handled specially
        rowPlaceholders.push(`$${paramIndex}`);
      } else {
        rowPlaceholders.push(`$${paramIndex}`);
      }
      values.push(value);
    });
    
    // Create geometry from lon, lat (last two values)
    const lonIdx = rowIndex * row.length + 17;
    const latIdx = rowIndex * row.length + 18;
    
    placeholders.push(`(
      $${rowIndex * 18 + 1}, $${rowIndex * 18 + 2}, $${rowIndex * 18 + 3}, $${rowIndex * 18 + 4},
      $${rowIndex * 18 + 5}, $${rowIndex * 18 + 6}, $${rowIndex * 18 + 7}, $${rowIndex * 18 + 8},
      $${rowIndex * 18 + 9}, $${rowIndex * 18 + 10}, $${rowIndex * 18 + 11}, $${rowIndex * 18 + 12},
      $${rowIndex * 18 + 13}, $${rowIndex * 18 + 14}, $${rowIndex * 18 + 15}, $${rowIndex * 18 + 16},
      ST_SetSRID(ST_MakePoint($${rowIndex * 18 + 17}, $${rowIndex * 18 + 18}), 4326)
    )`);
  });

  const query = `
    INSERT INTO crimes (
      dr_no, date_reported, date_occurrence, time_occurrence,
      area_name, part_1_2, crime_code, crime_desc,
      mocodes, victim_age, victim_sex, victim_descent,
      premise, weapon, status, location, geom
    ) VALUES ${placeholders.join(', ')}
    ON CONFLICT (dr_no) DO NOTHING
  `;

  await pool.query(query, values);
}

async function createIndexes(): Promise<void> {
  console.log('Creating indexes (this may take a while)...');
  
  // Indexes are already in schema.sql, but we can add any additional ones here
  await pool.query('ANALYZE crimes');
  
  console.log('Indexes created and statistics updated.');
}

async function main(): Promise<void> {
  try {
    console.log('='.repeat(60));
    console.log('Crime Data ETL Pipeline');
    console.log('='.repeat(60));
    
    // Check if CSV exists
    if (!fs.existsSync(CSV_PATH)) {
      console.error(`Error: CSV file not found at ${CSV_PATH}`);
      process.exit(1);
    }

    await createSchema();
    await importData();
    await createIndexes();
    
    // Show some stats
    const result = await pool.query('SELECT COUNT(*) as count FROM crimes');
    console.log(`\nTotal records in database: ${result.rows[0].count.toLocaleString()}`);
    
    const dateRange = await pool.query(`
      SELECT 
        MIN(date_occurrence) as min_date,
        MAX(date_occurrence) as max_date
      FROM crimes
    `);
    console.log(`Date range: ${dateRange.rows[0].min_date} to ${dateRange.rows[0].max_date}`);
    
    console.log('\nETL pipeline completed successfully!');
  } catch (error) {
    console.error('Error during ETL:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
