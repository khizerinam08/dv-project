'use client';

import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import Supercluster from 'supercluster';
import { useMapState, useSelectedCrime, useFilterState } from '@/hooks/useUrlState';
import { useCrimePoints } from '@/hooks/useCrimeData';
import type { BoundingBox, CrimeFeature } from '@/types';

interface MapContainerProps {
  onBoundsChange: (bounds: BoundingBox) => void;
  onFeatureClick: (feature: CrimeFeature | null) => void;
  layerConfig: {
    points: boolean;
    clusters: boolean;
    heatmap: boolean;
  };
}

export function MapContainer({ onBoundsChange, onFeatureClick, layerConfig }: MapContainerProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [currentBounds, setCurrentBounds] = useState<BoundingBox | null>(null);
  
  const { viewState, setViewState } = useMapState();
  const { setSelectedId } = useSelectedCrime();
  const { queryParams } = useFilterState();
  
  // Fetch crime points from API
  const { data: pointsData, isLoading } = useCrimePoints(currentBounds, queryParams);

  // Create supercluster instance
  const supercluster = useMemo(() => {
    return new Supercluster({
      radius: 60,
      maxZoom: 16,
      minZoom: 0,
      map: (props) => ({ crime_desc: props.crime_desc, area_name: props.area_name }),
      reduce: (accumulated, props) => {
        accumulated.crime_desc = accumulated.crime_desc || props.crime_desc;
      },
    });
  }, []);

  // Load points into supercluster when data changes
  useEffect(() => {
    if (pointsData?.features && pointsData.features.length > 0) {
      // Filter out features with null properties
      const validFeatures = pointsData.features.filter(f => f.properties !== null);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      supercluster.load(validFeatures as any);
    }
  }, [pointsData, supercluster]);

  // Get clusters for current view
  const getClusters = useCallback(() => {
    if (!map.current || !mapLoaded || !pointsData?.features?.length) {
      return { type: 'FeatureCollection' as const, features: [] };
    }

    const bounds = map.current.getBounds();
    const zoom = Math.floor(map.current.getZoom());
    
    try {
      const clusters = supercluster.getClusters(
        [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()],
        zoom
      );
      return { type: 'FeatureCollection' as const, features: clusters };
    } catch (e) {
      console.error('Error getting clusters:', e);
      return { type: 'FeatureCollection' as const, features: [] };
    }
  }, [mapLoaded, pointsData, supercluster]);

  // Update map sources
  const updateMapData = useCallback(() => {
    if (!map.current || !mapLoaded) return;

    const clustersData = getClusters();
    
    // Update clusters/points source
    const source = map.current.getSource('crimes') as maplibregl.GeoJSONSource;
    if (source) {
      source.setData(clustersData);
    }

    // For heatmap, use unclustered points
    const heatmapSource = map.current.getSource('crimes-heatmap') as maplibregl.GeoJSONSource;
    if (heatmapSource && pointsData) {
      heatmapSource.setData(pointsData);
    }
  }, [getClusters, mapLoaded, pointsData]);

  // Initialize map
  useEffect(() => {
    if (map.current || !mapContainer.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: process.env.NEXT_PUBLIC_MAP_STYLE || 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: [viewState.longitude, viewState.latitude],
      zoom: viewState.zoom,
      pitch: viewState.pitch,
      bearing: viewState.bearing,
    });

    map.current.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.current.addControl(new maplibregl.ScaleControl(), 'bottom-left');

    map.current.on('load', () => {
      setMapLoaded(true);
      
      // Add GeoJSON source for clusters and points
      map.current!.addSource('crimes', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      // Add separate source for heatmap (uses all points, not clusters)
      map.current!.addSource('crimes-heatmap', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      // Add heatmap layer first (below other layers)
      map.current!.addLayer({
        id: 'crime-heatmap',
        type: 'heatmap',
        source: 'crimes-heatmap',
        maxzoom: 16,
        paint: {
          'heatmap-weight': 1,
          'heatmap-intensity': [
            'interpolate',
            ['linear'],
            ['zoom'],
            0, 1,
            14, 3
          ],
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0, 'rgba(0, 0, 255, 0)',
            0.1, 'rgba(65, 105, 225, 0.5)',
            0.3, 'rgba(0, 255, 255, 0.6)',
            0.5, 'rgba(0, 255, 0, 0.7)',
            0.7, 'rgba(255, 255, 0, 0.8)',
            1, 'rgba(255, 0, 0, 0.9)'
          ],
          'heatmap-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            0, 4,
            14, 25
          ],
          'heatmap-opacity': 0.8
        },
        layout: {
          visibility: 'none'
        }
      });

      // Add cluster layer
      map.current!.addLayer({
        id: 'crime-clusters',
        type: 'circle',
        source: 'crimes',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            '#51bbd6',
            100,
            '#f1f075',
            500,
            '#f28cb1',
            1000,
            '#e31a1c'
          ],
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            18,
            100,
            24,
            500,
            30,
            1000,
            36
          ],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#fff'
        }
      });

      // Add cluster count labels
      map.current!.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'crimes',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-size': 12,
        },
        paint: {
          'text-color': '#000'
        }
      });

      // Add individual points layer
      map.current!.addLayer({
        id: 'crime-points',
        type: 'circle',
        source: 'crimes',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': [
            'match',
            ['get', 'crime_desc'],
            'VEHICLE - STOLEN', '#e41a1c',
            'BATTERY - SIMPLE ASSAULT', '#377eb8',
            'BURGLARY FROM VEHICLE', '#4daf4a',
            'VANDALISM - FELONY ($400 & OVER)', '#984ea3',
            'THEFT OF IDENTITY', '#ff7f00',
            'ROBBERY', '#f781bf',
            'BURGLARY', '#a65628',
            'ASSAULT WITH DEADLY WEAPON, AGGRAVATED ASSAULT', '#e31a1c',
            '#8da0cb'
          ],
          'circle-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            8, 3,
            12, 6,
            16, 10
          ],
          'circle-stroke-width': 1,
          'circle-stroke-color': '#fff',
          'circle-opacity': 0.85
        }
      });

      // Update bounds on initial load
      const bounds = map.current!.getBounds();
      const initialBounds: BoundingBox = {
        minLon: bounds.getWest(),
        minLat: bounds.getSouth(),
        maxLon: bounds.getEast(),
        maxLat: bounds.getNorth(),
      };
      setCurrentBounds(initialBounds);
      onBoundsChange(initialBounds);
    });

    // Handle map move
    map.current.on('moveend', () => {
      if (!map.current) return;
      
      const center = map.current.getCenter();
      const zoom = map.current.getZoom();
      const pitch = map.current.getPitch();
      const bearing = map.current.getBearing();
      
      setViewState({
        longitude: center.lng,
        latitude: center.lat,
        zoom,
        pitch,
        bearing,
      });

      const bounds = map.current.getBounds();
      const newBounds: BoundingBox = {
        minLon: bounds.getWest(),
        minLat: bounds.getSouth(),
        maxLon: bounds.getEast(),
        maxLat: bounds.getNorth(),
      };
      setCurrentBounds(newBounds);
      onBoundsChange(newBounds);
    });

    // Click on clusters to zoom in
    map.current.on('click', 'crime-clusters', (e) => {
      if (!e.features || e.features.length === 0) return;
      const feature = e.features[0];
      const clusterId = feature.properties?.cluster_id;
      
      if (clusterId !== undefined) {
        const expansionZoom = supercluster.getClusterExpansionZoom(clusterId);
        const coords = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
        map.current?.easeTo({
          center: coords,
          zoom: Math.min(expansionZoom, 16),
        });
      }
    });

    // Handle click on points
    map.current.on('click', 'crime-points', (e) => {
      if (e.features && e.features.length > 0) {
        const feature = e.features[0];
        const geom = feature.geometry as GeoJSON.Point;
        const coords = geom.coordinates as [number, number];
        const crimeFeature: CrimeFeature = {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: coords,
          },
          properties: feature.properties as CrimeFeature['properties'],
        };
        setSelectedId(feature.properties?.id || null);
        onFeatureClick(crimeFeature);
      }
    });

    // Change cursor on hover
    map.current.on('mouseenter', 'crime-points', () => {
      if (map.current) map.current.getCanvas().style.cursor = 'pointer';
    });
    map.current.on('mouseleave', 'crime-points', () => {
      if (map.current) map.current.getCanvas().style.cursor = '';
    });
    map.current.on('mouseenter', 'crime-clusters', () => {
      if (map.current) map.current.getCanvas().style.cursor = 'pointer';
    });
    map.current.on('mouseleave', 'crime-clusters', () => {
      if (map.current) map.current.getCanvas().style.cursor = '';
    });

    // Popup on hover
    const popup = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
    });

    map.current.on('mouseenter', 'crime-points', (e) => {
      if (!map.current || !e.features || e.features.length === 0) return;
      
      const feature = e.features[0];
      const coordinates = (feature.geometry as GeoJSON.Point).coordinates.slice() as [number, number];
      const crimeDesc = feature.properties?.crime_desc || 'Unknown';
      const areaName = feature.properties?.area_name || 'Unknown';
      
      popup
        .setLngLat(coordinates)
        .setHTML(`<strong>${crimeDesc}</strong><br/>Area: ${areaName}`)
        .addTo(map.current);
    });

    map.current.on('mouseleave', 'crime-points', () => {
      popup.remove();
    });

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update data when points change or map view changes
  useEffect(() => {
    updateMapData();
  }, [updateMapData, pointsData]);

  // Also update when zoom changes (need reclustering)
  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    
    const handleZoom = () => {
      updateMapData();
    };
    
    map.current.on('zoom', handleZoom);
    return () => {
      map.current?.off('zoom', handleZoom);
    };
  }, [mapLoaded, updateMapData]);

  // Toggle layer visibility
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Points layer
    map.current.setLayoutProperty(
      'crime-points',
      'visibility',
      layerConfig.points ? 'visible' : 'none'
    );

    // Clusters layer
    map.current.setLayoutProperty(
      'crime-clusters',
      'visibility',
      layerConfig.clusters ? 'visible' : 'none'
    );
    map.current.setLayoutProperty(
      'cluster-count',
      'visibility',
      layerConfig.clusters ? 'visible' : 'none'
    );

    // Heatmap layer
    map.current.setLayoutProperty(
      'crime-heatmap',
      'visibility',
      layerConfig.heatmap ? 'visible' : 'none'
    );
  }, [layerConfig, mapLoaded]);

  return (
    <div className="relative w-full h-full">
      <div 
        ref={mapContainer} 
        className="w-full h-full"
        style={{ minHeight: '100%' }}
      />
      {isLoading && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-slate-800 text-white px-4 py-2 rounded-lg shadow-lg">
          Loading crime data...
        </div>
      )}
      {pointsData && (
        <div className="absolute bottom-8 left-4 bg-slate-800/90 text-white px-3 py-1.5 rounded text-sm">
          {pointsData.total.toLocaleString()} crimes in view
        </div>
      )}
    </div>
  );
}
