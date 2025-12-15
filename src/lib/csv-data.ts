import fs from 'fs';
import path from 'path';

export interface CrimeRecord {
  id: number;
  dr_no: string;
  date_reported: string;
  date_occurrence: string;
  time_occurrence: string;
  area: number;
  area_name: string;
  crime_code: number;
  crime_desc: string;
  victim_age: number | null;
  victim_sex: string | null;
  victim_descent: string | null;
  premise_code: number | null;
  premise_desc: string | null;
  weapon_code: number | null;
  weapon_desc: string | null;
  status: string | null;
  status_desc: string | null;
  lat: number;
  lon: number;
}

// Cache for loaded data
let cachedData: CrimeRecord[] | null = null;
let cacheMetadata: {
  crimeTypes: string[];
  areas: string[];
  dateRange: { min: string; max: string };
} | null = null;

function parseCSVLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  values.push(current.trim());
  return values;
}

function parseDate(dateStr: string): string {
  if (!dateStr) return '';
  // Handle MM/DD/YYYY format
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const [month, day, year] = parts;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  // Handle YYYY-MM-DD format
  if (dateStr.includes('-')) {
    return dateStr.split(' ')[0]; // Remove time if present
  }
  return dateStr;
}

function parseTime(timeStr: string): string {
  if (!timeStr) return '00:00';
  const padded = timeStr.padStart(4, '0');
  return `${padded.slice(0, 2)}:${padded.slice(2, 4)}`;
}

export async function loadCSVData(): Promise<CrimeRecord[]> {
  if (cachedData) {
    return cachedData;
  }

  const csvPath = path.join(process.cwd(), 'data', 'Crime_Data_Cleaned.csv');
  
  if (!fs.existsSync(csvPath)) {
    console.error('CSV file not found at:', csvPath);
    return [];
  }

  console.log('Loading CSV data from:', csvPath);
  const startTime = Date.now();

  const fileContent = fs.readFileSync(csvPath, 'utf-8');
  const lines = fileContent.split('\n');
  const headers = parseCSVLine(lines[0]);

  // Build header index map
  const headerIndex: Record<string, number> = {};
  headers.forEach((h, i) => {
    headerIndex[h.trim().replace(/"/g, '')] = i;
  });

  const records: CrimeRecord[] = [];
  const crimeTypesSet = new Set<string>();
  const areasSet = new Set<string>();
  let minDate = '9999-12-31';
  let maxDate = '0000-01-01';

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = parseCSVLine(line);
    
    const getValue = (name: string): string => {
      const idx = headerIndex[name];
      return idx !== undefined ? (values[idx] || '').replace(/"/g, '') : '';
    };

    const lat = parseFloat(getValue('LAT')) || 0;
    const lon = parseFloat(getValue('LON')) || 0;

    // Skip invalid coordinates
    if (!lat || !lon || lat === 0 || lon === 0) continue;
    
    // Skip coordinates outside LA area
    if (lat < 33.5 || lat > 34.9 || lon < -119 || lon > -117) continue;

    const dateOcc = parseDate(getValue('DATE OCC'));
    const crimeDesc = getValue('Crm Cd Desc');
    const areaName = getValue('AREA NAME');

    if (crimeDesc) crimeTypesSet.add(crimeDesc);
    if (areaName) areasSet.add(areaName);
    if (dateOcc && dateOcc < minDate) minDate = dateOcc;
    if (dateOcc && dateOcc > maxDate) maxDate = dateOcc;

    records.push({
      id: i,
      dr_no: getValue('DR_NO'),
      date_reported: parseDate(getValue('Date Rptd')),
      date_occurrence: dateOcc,
      time_occurrence: parseTime(getValue('TIME OCC')),
      area: parseInt(getValue('AREA')) || 0,
      area_name: areaName,
      crime_code: parseInt(getValue('Crm Cd')) || 0,
      crime_desc: crimeDesc,
      victim_age: parseInt(getValue('Vict Age')) || null,
      victim_sex: getValue('Vict Sex') || null,
      victim_descent: getValue('Vict Descent') || null,
      premise_code: parseInt(getValue('Premis Cd')) || null,
      premise_desc: getValue('Premis Desc') || null,
      weapon_code: parseInt(getValue('Weapon Used Cd')) || null,
      weapon_desc: getValue('Weapon Desc') || null,
      status: getValue('Status') || null,
      status_desc: getValue('Status Desc') || null,
      lat,
      lon,
    });
  }

  cachedData = records;
  cacheMetadata = {
    crimeTypes: Array.from(crimeTypesSet).sort(),
    areas: Array.from(areasSet).sort(),
    dateRange: { min: minDate, max: maxDate },
  };

  console.log(`Loaded ${records.length} records in ${Date.now() - startTime}ms`);
  return records;
}

export function getCacheMetadata() {
  return cacheMetadata;
}

export interface FilterOptions {
  bbox?: [number, number, number, number]; // [minLon, minLat, maxLon, maxLat]
  startDate?: string;
  endDate?: string;
  crimeTypes?: string[];
  areas?: string[];
  victimSex?: string[];
  ageMin?: number;
  ageMax?: number;
}

export function filterRecords(records: CrimeRecord[], filters: FilterOptions): CrimeRecord[] {
  return records.filter(r => {
    // Bounding box filter
    if (filters.bbox) {
      const [minLon, minLat, maxLon, maxLat] = filters.bbox;
      if (r.lon < minLon || r.lon > maxLon || r.lat < minLat || r.lat > maxLat) {
        return false;
      }
    }

    // Date filters
    if (filters.startDate && r.date_occurrence < filters.startDate) return false;
    if (filters.endDate && r.date_occurrence > filters.endDate) return false;

    // Crime type filter
    if (filters.crimeTypes && filters.crimeTypes.length > 0) {
      if (!filters.crimeTypes.includes(r.crime_desc)) return false;
    }

    // Area filter
    if (filters.areas && filters.areas.length > 0) {
      if (!filters.areas.includes(r.area_name)) return false;
    }

    // Victim sex filter
    if (filters.victimSex && filters.victimSex.length > 0) {
      if (!r.victim_sex || !filters.victimSex.includes(r.victim_sex)) return false;
    }

    // Age range filter
    if (filters.ageMin !== undefined && filters.ageMin !== null) {
      if (r.victim_age === null || r.victim_age < filters.ageMin) return false;
    }
    if (filters.ageMax !== undefined && filters.ageMax !== null) {
      if (r.victim_age === null || r.victim_age > filters.ageMax) return false;
    }

    return true;
  });
}
