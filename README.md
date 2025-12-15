# LA Crime Analytics Platform

A web-based geospatial analytics platform for exploring, filtering, and visualizing Los Angeles crime data. Built with Next.js, MapLibre GL, PostgreSQL/PostGIS, and React.

## Features

### 🗺️ Map-Centric Interface
- Interactive map of Los Angeles using vector tiles
- Point visualization with clustering at low zoom levels
- Multiple layers: clusters, heatmap, individual points
- Smooth zoom and pan interactions

### ⏱️ Time-Based Controls
- Time slider with day/week/month granularity
- Play/pause animation of crime patterns
- Histogram timeline showing incident volume

### 🔍 Data Filters
- Date range selection
- Crime type filtering
- Area/neighborhood filtering
- Victim demographics (sex, age range)

### 📊 Analytics & Charts
- Crime distribution by type (bar chart)
- Hour-of-day distribution (area chart)
- Crime by area (pie chart)
- Day of week analysis
- Victim demographics breakdown
- Case status statistics

### 🔗 Shareable State
- URL query-string encoding of all filters and map state
- Bookmarkable and shareable views

### 📤 Data Export
- Export filtered results to CSV

## Tech Stack

- **Frontend**: Next.js 16, React, TypeScript, Tailwind CSS
- **Mapping**: MapLibre GL JS, Vector Tiles
- **Charts**: Recharts
- **State Management**: React Query, nuqs (URL state)
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL + PostGIS
- **Icons**: Lucide React

## Prerequisites

- Node.js 18+
- PostgreSQL 14+ with PostGIS extension
- npm or yarn

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up the database

Create a PostgreSQL database with PostGIS:

```sql
CREATE DATABASE crime_viz;
\c crime_viz
CREATE EXTENSION postgis;
```

### 3. Configure environment variables

Update `.env.local` with your database credentials:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/crime_viz
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=postgres
PGDATABASE=crime_viz

NEXT_PUBLIC_MAP_STYLE=https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json
NEXT_PUBLIC_MAP_CENTER_LNG=-118.2437
NEXT_PUBLIC_MAP_CENTER_LAT=34.0522
NEXT_PUBLIC_MAP_ZOOM=10
```

### 4. Import the data

Run the ETL script to create the schema and import data:

```bash
npx ts-node scripts/import-data.ts
```

Or manually apply the schema:

```bash
psql -d crime_viz -f scripts/schema.sql
```

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Project Structure

```
dv-project/
├── data/
│   └── Crime_Data_Cleaned.csv    # Source crime data
├── scripts/
│   ├── schema.sql                 # Database schema
│   └── import-data.ts             # ETL script
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── export/route.ts    # CSV export endpoint
│   │   │   ├── filters/route.ts   # Filter options endpoint
│   │   │   ├── points/route.ts    # Crime points endpoint
│   │   │   ├── stats/route.ts     # Statistics endpoint
│   │   │   └── tiles/[z]/[x]/[y]/ # Vector tiles endpoint
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── AnalyticsPanel.tsx     # Right sidebar with charts
│   │   ├── CrimeVisualization.tsx # Main app container
│   │   ├── DetailPanel.tsx        # Crime detail popup
│   │   ├── FilterSidebar.tsx      # Left sidebar with filters
│   │   ├── LayerToggle.tsx        # Layer visibility toggle
│   │   ├── MapContainer.tsx       # MapLibre GL map
│   │   ├── Providers.tsx          # React Query + nuqs providers
│   │   └── TimelineSlider.tsx     # Bottom timeline control
│   ├── hooks/
│   │   ├── useCrimeData.ts        # React Query hooks
│   │   └── useUrlState.ts         # URL state management
│   ├── lib/
│   │   └── db.ts                  # Database connection
│   └── types/
│       └── index.ts               # TypeScript types
├── .env.local                     # Environment variables
└── package.json
```

## API Endpoints

### GET `/api/points`
Returns crime points as GeoJSON FeatureCollection.

Query parameters:
- `bbox`: Bounding box (minLon,minLat,maxLon,maxLat)
- `start`: Start date (YYYY-MM-DD)
- `end`: End date (YYYY-MM-DD)
- `crimeTypes`: Comma-separated crime types
- `areas`: Comma-separated area names
- `victimSex`: Comma-separated victim sex values
- `ageMin`: Minimum victim age
- `ageMax`: Maximum victim age
- `limit`: Maximum results (default: 10000)

### GET `/api/stats`
Returns aggregated statistics for the current filter selection.

### GET `/api/filters`
Returns available filter options (crime types, areas, etc.)

### GET `/api/tiles/{z}/{x}/{y}.mvt`
Returns Mapbox Vector Tiles for the map.

### GET `/api/export`
Exports filtered data as CSV.

## Database Schema

```sql
CREATE TABLE crimes (
    dr_no BIGINT PRIMARY KEY,
    date_reported DATE NOT NULL,
    date_occurrence TIMESTAMP NOT NULL,
    time_occurrence TIME,
    area_name VARCHAR(50),
    part_1_2 SMALLINT,
    crime_code INTEGER NOT NULL,
    crime_desc VARCHAR(255) NOT NULL,
    mocodes TEXT,
    victim_age SMALLINT,
    victim_sex CHAR(10),
    victim_descent VARCHAR(50),
    premise VARCHAR(255),
    weapon VARCHAR(255),
    status VARCHAR(100),
    location VARCHAR(255),
    geom GEOMETRY(Point, 4326) NOT NULL
);
```

## License

MIT

## Data Source

Crime data from the Los Angeles Police Department (LAPD) open data portal.
