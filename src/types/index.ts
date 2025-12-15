// Shared types for the Crime Visualization Platform

export interface FilterState {
  dateRange: {
    start: string | null;
    end: string | null;
  };
  crimeTypes: string[];
  areas: string[];
  victimSex: string[];
  ageRange: {
    min: number | null;
    max: number | null;
  };
}

export interface MapViewState {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

export interface BoundingBox {
  minLon: number;
  minLat: number;
  maxLon: number;
  maxLat: number;
}

export interface CrimeFeature {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  properties: {
    id: string;
    crime_desc: string;
    date_occurrence: string;
    time_occurrence: string;
    area_name: string;
    victim_age: number | null;
    victim_sex: string | null;
    victim_descent: string | null;
    premise: string | null;
    weapon: string | null;
    status: string | null;
  };
}

export interface CrimeFeatureCollection {
  type: 'FeatureCollection';
  features: CrimeFeature[];
  total: number;
}

export interface StatsData {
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

export interface FiltersData {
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

export interface TimelineState {
  isPlaying: boolean;
  currentDate: string | null;
  playbackSpeed: number; // days per second
  granularity: 'day' | 'week' | 'month';
}

export interface SelectionState {
  mode: 'none' | 'rectangle' | 'lasso';
  geometry: GeoJSON.Polygon | null;
}

export type LayerType = 'points' | 'clusters' | 'heatmap' | 'choropleth';

export interface LayerConfig {
  points: boolean;
  clusters: boolean;
  heatmap: boolean;
  choropleth: boolean;
}

// Color scales for visualization
export const CRIME_COLORS: Record<string, string> = {
  'VEHICLE - STOLEN': '#e41a1c',
  'BATTERY - SIMPLE ASSAULT': '#377eb8',
  'BURGLARY FROM VEHICLE': '#4daf4a',
  'VANDALISM - FELONY': '#984ea3',
  'THEFT OF IDENTITY': '#ff7f00',
  'ASSAULT WITH DEADLY WEAPON, AGGRAVATED ASSAULT': '#ffff33',
  'INTIMATE PARTNER - SIMPLE ASSAULT': '#a65628',
  'ROBBERY': '#f781bf',
  'BURGLARY': '#999999',
  default: '#666666',
};

export const HEATMAP_COLORS = [
  [0, 'rgba(0, 0, 255, 0)'],
  [0.1, 'rgba(65, 105, 225, 0.5)'],
  [0.3, 'rgba(0, 255, 255, 0.6)'],
  [0.5, 'rgba(0, 255, 0, 0.7)'],
  [0.7, 'rgba(255, 255, 0, 0.8)'],
  [1, 'rgba(255, 0, 0, 0.9)'],
];

export const CLUSTER_COLORS = {
  small: '#51bbd6',    // < 100
  medium: '#f1f075',   // 100-750
  large: '#f28cb1',    // > 750
};
