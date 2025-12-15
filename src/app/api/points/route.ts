import { NextRequest, NextResponse } from 'next/server';
import { loadCSVData, filterRecords, FilterOptions } from '@/lib/csv-data';

export interface PointsResponse {
  type: 'FeatureCollection';
  features: GeoJSON.Feature<GeoJSON.Point>[];
  total: number;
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
  const limit = Math.min(parseInt(searchParams.get('limit') || '10000'), 50000);
  const offset = parseInt(searchParams.get('offset') || '0');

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

    const filteredData = filterRecords(allData, filters);
    const total = filteredData.length;

    // Apply pagination
    const paginatedData = filteredData.slice(offset, offset + limit);

    // Convert to GeoJSON FeatureCollection
    const features: GeoJSON.Feature<GeoJSON.Point>[] = paginatedData.map(record => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [record.lon, record.lat],
      },
      properties: {
        id: record.dr_no,
        crime_desc: record.crime_desc,
        date_occurrence: record.date_occurrence,
        time_occurrence: record.time_occurrence,
        area_name: record.area_name,
        victim_age: record.victim_age,
        victim_sex: record.victim_sex,
        victim_descent: record.victim_descent,
        premise: record.premise_desc,
        weapon: record.weapon_desc,
        status: record.status_desc,
      },
    }));

    const response: PointsResponse = {
      type: 'FeatureCollection',
      features,
      total,
    };

    return NextResponse.json(response, {
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
      },
    });
  } catch (error) {
    console.error('Error fetching points:', error);
    return NextResponse.json(
      { error: 'Failed to fetch crime points', details: String(error) },
      { status: 500 }
    );
  }
}
