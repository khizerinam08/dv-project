'use client';

import { useQuery } from '@tanstack/react-query';
import type { CrimeFeatureCollection, StatsData, FiltersData, BoundingBox } from '@/types';

// Fetch crime points within a bounding box
export function useCrimePoints(bbox: BoundingBox | null, queryParams: string, enabled = true) {
  return useQuery<CrimeFeatureCollection>({
    queryKey: ['crimePoints', bbox, queryParams],
    queryFn: async () => {
      const params = new URLSearchParams(queryParams);
      if (bbox) {
        params.set('bbox', `${bbox.minLon},${bbox.minLat},${bbox.maxLon},${bbox.maxLat}`);
      }
      const response = await fetch(`/api/points?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch crime points');
      return response.json();
    },
    enabled: enabled && bbox !== null,
    staleTime: 60000, // 1 minute
    gcTime: 300000, // 5 minutes (formerly cacheTime)
  });
}

// Fetch statistics
export function useCrimeStats(bbox: BoundingBox | null, queryParams: string) {
  return useQuery<StatsData>({
    queryKey: ['crimeStats', bbox, queryParams],
    queryFn: async () => {
      const params = new URLSearchParams(queryParams);
      if (bbox) {
        params.set('bbox', `${bbox.minLon},${bbox.minLat},${bbox.maxLon},${bbox.maxLat}`);
      }
      const response = await fetch(`/api/stats?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch statistics');
      return response.json();
    },
    staleTime: 60000,
    gcTime: 300000,
  });
}

// Fetch filter options (static data, cached longer)
export function useFilterOptions() {
  return useQuery<FiltersData>({
    queryKey: ['filterOptions'],
    queryFn: async () => {
      const response = await fetch('/api/filters');
      if (!response.ok) throw new Error('Failed to fetch filter options');
      return response.json();
    },
    staleTime: 3600000, // 1 hour
    gcTime: 86400000, // 24 hours
  });
}
