'use client';

import { useQueryState, parseAsString, parseAsArrayOf, parseAsInteger, parseAsFloat } from 'nuqs';
import { useCallback, useMemo } from 'react';
import type { FilterState, MapViewState } from '@/types';

// Default map view centered on Los Angeles
const DEFAULT_VIEW: MapViewState = {
  longitude: -118.2437,
  latitude: 34.0522,
  zoom: 10,
  pitch: 0,
  bearing: 0,
};

export function useMapState() {
  const [longitude, setLongitude] = useQueryState('lng', parseAsFloat.withDefault(DEFAULT_VIEW.longitude));
  const [latitude, setLatitude] = useQueryState('lat', parseAsFloat.withDefault(DEFAULT_VIEW.latitude));
  const [zoom, setZoom] = useQueryState('z', parseAsFloat.withDefault(DEFAULT_VIEW.zoom));
  const [pitch, setPitch] = useQueryState('p', parseAsFloat.withDefault(DEFAULT_VIEW.pitch));
  const [bearing, setBearing] = useQueryState('b', parseAsFloat.withDefault(DEFAULT_VIEW.bearing));

  const viewState: MapViewState = useMemo(() => ({
    longitude,
    latitude,
    zoom,
    pitch,
    bearing,
  }), [longitude, latitude, zoom, pitch, bearing]);

  const setViewState = useCallback((newState: Partial<MapViewState>) => {
    if (newState.longitude !== undefined) setLongitude(newState.longitude);
    if (newState.latitude !== undefined) setLatitude(newState.latitude);
    if (newState.zoom !== undefined) setZoom(newState.zoom);
    if (newState.pitch !== undefined) setPitch(newState.pitch);
    if (newState.bearing !== undefined) setBearing(newState.bearing);
  }, [setLongitude, setLatitude, setZoom, setPitch, setBearing]);

  return { viewState, setViewState };
}

export function useFilterState() {
  const [startDate, setStartDate] = useQueryState('start', parseAsString);
  const [endDate, setEndDate] = useQueryState('end', parseAsString);
  const [crimeTypes, setCrimeTypes] = useQueryState('crimes', parseAsArrayOf(parseAsString).withDefault([]));
  const [areas, setAreas] = useQueryState('areas', parseAsArrayOf(parseAsString).withDefault([]));
  const [victimSex, setVictimSex] = useQueryState('sex', parseAsArrayOf(parseAsString).withDefault([]));
  const [ageMin, setAgeMin] = useQueryState('ageMin', parseAsInteger);
  const [ageMax, setAgeMax] = useQueryState('ageMax', parseAsInteger);

  const filters: FilterState = useMemo(() => ({
    dateRange: {
      start: startDate,
      end: endDate,
    },
    crimeTypes,
    areas,
    victimSex,
    ageRange: {
      min: ageMin,
      max: ageMax,
    },
  }), [startDate, endDate, crimeTypes, areas, victimSex, ageMin, ageMax]);

  const setFilters = useCallback((newFilters: Partial<FilterState>) => {
    if (newFilters.dateRange?.start !== undefined) setStartDate(newFilters.dateRange.start);
    if (newFilters.dateRange?.end !== undefined) setEndDate(newFilters.dateRange.end);
    if (newFilters.crimeTypes !== undefined) setCrimeTypes(newFilters.crimeTypes.length > 0 ? newFilters.crimeTypes : null);
    if (newFilters.areas !== undefined) setAreas(newFilters.areas.length > 0 ? newFilters.areas : null);
    if (newFilters.victimSex !== undefined) setVictimSex(newFilters.victimSex.length > 0 ? newFilters.victimSex : null);
    if (newFilters.ageRange?.min !== undefined) setAgeMin(newFilters.ageRange.min);
    if (newFilters.ageRange?.max !== undefined) setAgeMax(newFilters.ageRange.max);
  }, [setStartDate, setEndDate, setCrimeTypes, setAreas, setVictimSex, setAgeMin, setAgeMax]);

  const clearFilters = useCallback(() => {
    setStartDate(null);
    setEndDate(null);
    setCrimeTypes(null);
    setAreas(null);
    setVictimSex(null);
    setAgeMin(null);
    setAgeMax(null);
  }, [setStartDate, setEndDate, setCrimeTypes, setAreas, setVictimSex, setAgeMin, setAgeMax]);

  // Build query string for API calls
  const queryParams = useMemo(() => {
    const params = new URLSearchParams();
    if (startDate) params.set('start', startDate);
    if (endDate) params.set('end', endDate);
    if (crimeTypes.length > 0) params.set('crimeTypes', crimeTypes.join(','));
    if (areas.length > 0) params.set('areas', areas.join(','));
    if (victimSex.length > 0) params.set('victimSex', victimSex.join(','));
    if (ageMin !== null) params.set('ageMin', ageMin.toString());
    if (ageMax !== null) params.set('ageMax', ageMax.toString());
    return params.toString();
  }, [startDate, endDate, crimeTypes, areas, victimSex, ageMin, ageMax]);

  return { filters, setFilters, clearFilters, queryParams };
}

export function useSelectedCrime() {
  const [selectedId, setSelectedId] = useQueryState('selected', parseAsString);
  return { selectedId, setSelectedId };
}
