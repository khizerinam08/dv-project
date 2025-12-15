import { NextRequest, NextResponse } from 'next/server';
import { loadCSVData, filterRecords, FilterOptions } from '@/lib/csv-data';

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
  const limit = Math.min(parseInt(searchParams.get('limit') || '50000'), 100000);

  try {
    // Load and filter data
    const allData = await loadCSVData();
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
    
    const filteredData = filterRecords(allData, filters).slice(0, limit);

    if (filteredData.length === 0) {
      return new NextResponse('No data found for the specified filters', { status: 404 });
    }

    // CSV headers
    const headers = [
      'DR Number',
      'Date Reported',
      'Date Occurred',
      'Time Occurred',
      'Area',
      'Crime Code',
      'Crime Description',
      'Victim Age',
      'Victim Sex',
      'Victim Descent',
      'Premise',
      'Weapon',
      'Status',
      'Latitude',
      'Longitude',
    ];

    // Escape CSV field
    const escapeCSV = (value: unknown): string => {
      if (value === null || value === undefined) return '';
      const str = String(value);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    // Build CSV content
    const csvRows = [headers.join(',')];
    for (const record of filteredData) {
      const row = [
        record.dr_no,
        record.date_reported,
        record.date_occurrence,
        record.time_occurrence,
        record.area_name,
        record.crime_code,
        record.crime_desc,
        record.victim_age,
        record.victim_sex,
        record.victim_descent,
        record.premise_desc,
        record.weapon_desc,
        record.status_desc,
        record.lat.toFixed(4),
        record.lon.toFixed(4),
      ].map(escapeCSV);
      csvRows.push(row.join(','));
    }

    const csv = csvRows.join('\n');
    const timestamp = new Date().toISOString().split('T')[0];

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="crime_data_export_${timestamp}.csv"`,
      },
    });
  } catch (error) {
    console.error('Error exporting data:', error);
    return NextResponse.json(
      { error: 'Failed to export data', details: String(error) },
      { status: 500 }
    );
  }
}
