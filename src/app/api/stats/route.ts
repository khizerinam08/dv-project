import { NextRequest, NextResponse } from 'next/server';
import { loadCSVData, filterRecords, FilterOptions, CrimeRecord } from '@/lib/csv-data';

export interface StatsResponse {
  total_crimes: number;
  crimes_by_type: { crime_desc: string; count: number }[];
  crimes_by_hour: { hour: number; count: number }[];
  crimes_by_area: { area_name: string; count: number }[];
  crimes_by_day: { date: string; count: number }[];
  crimes_by_day_of_week: { day: number; day_name: string; count: number }[];
  victim_demographics: {
    by_sex: { sex: string; count: number }[];
    by_age_group: { age_group: string; count: number }[];
    by_descent: { descent: string; count: number }[];
  };
  weapon_stats: { weapon: string; count: number }[];
  status_stats: { status: string; count: number }[];
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function getAgeGroup(age: number | null): string {
  if (age === null || age <= 0) return 'Unknown';
  if (age < 18) return '0-17';
  if (age < 25) return '18-24';
  if (age < 35) return '25-34';
  if (age < 45) return '35-44';
  if (age < 55) return '45-54';
  if (age < 65) return '55-64';
  return '65+';
}

function countBy<T>(records: CrimeRecord[], extractor: (r: CrimeRecord) => T | null): Map<T, number> {
  const counts = new Map<T, number>();
  for (const r of records) {
    const key = extractor(r);
    if (key !== null && key !== undefined && key !== '') {
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return counts;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  // Parse query parameters
  const bboxStr = searchParams.get('bbox');
  const bbox = bboxStr ? bboxStr.split(',').map(Number) as [number, number, number, number] : undefined;
  const start = searchParams.get('start') || undefined;
  const end = searchParams.get('end') || undefined;
  const crimeTypesStr = searchParams.get('crimeTypes');
  const crimeTypes = crimeTypesStr ? crimeTypesStr.split(',') : undefined;
  const areasStr = searchParams.get('areas');
  const areas = areasStr ? areasStr.split(',') : undefined;
  const victimSexStr = searchParams.get('victimSex');
  const victimSex = victimSexStr ? victimSexStr.split(',') : undefined;
  const ageMin = searchParams.get('ageMin') ? parseInt(searchParams.get('ageMin')!) : undefined;
  const ageMax = searchParams.get('ageMax') ? parseInt(searchParams.get('ageMax')!) : undefined;

  try {
    // Load all CSV data
    const allData = await loadCSVData();

    // Apply filters
    const filters: FilterOptions = {
      bbox,
      startDate: start,
      endDate: end,
      crimeTypes,
      areas,
      victimSex,
      ageMin,
      ageMax,
    };

    const data = filterRecords(allData, filters);

    // Calculate all statistics
    const total_crimes = data.length;

    // Crimes by type (top 20)
    const typeMap = countBy(data, r => r.crime_desc);
    const crimes_by_type = Array.from(typeMap.entries())
      .map(([crime_desc, count]) => ({ crime_desc, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    // Crimes by hour
    const hourMap = new Map<number, number>();
    for (let h = 0; h < 24; h++) hourMap.set(h, 0);
    for (const r of data) {
      const hour = parseInt(r.time_occurrence.split(':')[0]) || 0;
      hourMap.set(hour, (hourMap.get(hour) || 0) + 1);
    }
    const crimes_by_hour = Array.from(hourMap.entries())
      .map(([hour, count]) => ({ hour, count }))
      .sort((a, b) => a.hour - b.hour);

    // Crimes by area
    const areaMap = countBy(data, r => r.area_name);
    const crimes_by_area = Array.from(areaMap.entries())
      .map(([area_name, count]) => ({ area_name, count }))
      .sort((a, b) => b.count - a.count);

    // Crimes by day
    const dayMap = countBy(data, r => r.date_occurrence);
    const crimes_by_day = Array.from(dayMap.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Crimes by day of week
    const dowMap = new Map<number, number>();
    for (let d = 0; d < 7; d++) dowMap.set(d, 0);
    for (const r of data) {
      if (r.date_occurrence) {
        const date = new Date(r.date_occurrence);
        const dow = date.getDay();
        dowMap.set(dow, (dowMap.get(dow) || 0) + 1);
      }
    }
    const crimes_by_day_of_week = Array.from(dowMap.entries())
      .map(([day, count]) => ({ day, day_name: DAY_NAMES[day], count }))
      .sort((a, b) => a.day - b.day);

    // Victim demographics - by sex
    const sexMap = countBy(data, r => r.victim_sex);
    const by_sex = Array.from(sexMap.entries())
      .map(([sex, count]) => ({ sex, count }))
      .sort((a, b) => b.count - a.count);

    // Victim demographics - by age group
    const ageGroupMap = countBy(data, r => getAgeGroup(r.victim_age));
    const by_age_group = Array.from(ageGroupMap.entries())
      .map(([age_group, count]) => ({ age_group, count }))
      .sort((a, b) => {
        const order = ['0-17', '18-24', '25-34', '35-44', '45-54', '55-64', '65+', 'Unknown'];
        return order.indexOf(a.age_group) - order.indexOf(b.age_group);
      });

    // Victim demographics - by descent
    const descentMap = countBy(data, r => r.victim_descent);
    const by_descent = Array.from(descentMap.entries())
      .map(([descent, count]) => ({ descent, count }))
      .sort((a, b) => b.count - a.count);

    // Weapon stats
    const weaponMap = countBy(data, r => r.weapon_desc);
    const weapon_stats = Array.from(weaponMap.entries())
      .map(([weapon, count]) => ({ weapon, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);

    // Status stats
    const statusMap = countBy(data, r => r.status_desc);
    const status_stats = Array.from(statusMap.entries())
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count);

    const response: StatsResponse = {
      total_crimes,
      crimes_by_type,
      crimes_by_hour,
      crimes_by_area,
      crimes_by_day,
      crimes_by_day_of_week,
      victim_demographics: {
        by_sex,
        by_age_group,
        by_descent,
      },
      weapon_stats,
      status_stats,
    };

    return NextResponse.json(response, {
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
      },
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch statistics', details: String(error) },
      { status: 500 }
    );
  }
}
