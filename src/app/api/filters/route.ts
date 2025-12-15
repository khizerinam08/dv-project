import { NextResponse } from 'next/server';
import { loadCSVData, getCacheMetadata } from '@/lib/csv-data';

export interface FiltersResponse {
  crime_types: string[];
  areas: string[];
  victim_sexes: string[];
  statuses: string[];
  date_range: {
    min: string;
    max: string;
  };
  age_range: {
    min: number;
    max: number;
  };
}

export async function GET() {
  try {
    // Load data to populate cache metadata
    const data = await loadCSVData();
    const metadata = getCacheMetadata();

    // Calculate unique values
    const crimeTypesSet = new Set<string>();
    const areasSet = new Set<string>();
    const victimSexesSet = new Set<string>();
    const statusesSet = new Set<string>();
    let minAge = Infinity;
    let maxAge = -Infinity;
    let minDate = '9999-12-31';
    let maxDate = '0000-01-01';

    for (const record of data) {
      if (record.crime_desc) crimeTypesSet.add(record.crime_desc);
      if (record.area_name) areasSet.add(record.area_name);
      if (record.victim_sex) victimSexesSet.add(record.victim_sex);
      if (record.status_desc) statusesSet.add(record.status_desc);
      
      if (record.victim_age !== null && record.victim_age > 0) {
        if (record.victim_age < minAge) minAge = record.victim_age;
        if (record.victim_age > maxAge) maxAge = record.victim_age;
      }
      
      if (record.date_occurrence) {
        if (record.date_occurrence < minDate) minDate = record.date_occurrence;
        if (record.date_occurrence > maxDate) maxDate = record.date_occurrence;
      }
    }

    // Use metadata if available (faster), otherwise use computed values
    const response: FiltersResponse = {
      crime_types: metadata?.crimeTypes || Array.from(crimeTypesSet).sort(),
      areas: metadata?.areas || Array.from(areasSet).sort(),
      victim_sexes: Array.from(victimSexesSet).sort(),
      statuses: Array.from(statusesSet).sort(),
      date_range: {
        min: metadata?.dateRange.min || (minDate === '9999-12-31' ? '2020-01-01' : minDate),
        max: metadata?.dateRange.max || (maxDate === '0000-01-01' ? new Date().toISOString().split('T')[0] : maxDate),
      },
      age_range: {
        min: minAge === Infinity ? 0 : minAge,
        max: maxAge === -Infinity ? 100 : maxAge,
      },
    };

    return NextResponse.json(response, {
      headers: {
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    console.error('Error fetching filters:', error);
    return NextResponse.json(
      { error: 'Failed to fetch filter options', details: String(error) },
      { status: 500 }
    );
  }
}
