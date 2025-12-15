'use client';

import { useState, useCallback } from 'react';
import { MapContainer } from './MapContainer';
import { FilterSidebar } from './FilterSidebar';
import { AnalyticsPanel } from './AnalyticsPanel';
import { TimelineSlider } from './TimelineSlider';
import { DetailPanel } from './DetailPanel';
import { LayerToggle } from './LayerToggle';
import { useFilterState } from '@/hooks/useUrlState';
import type { BoundingBox, CrimeFeature } from '@/types';
import { SlidersHorizontal, BarChart2, Clock } from 'lucide-react';

export function CrimeVisualization() {
  const { queryParams } = useFilterState();
  
  // UI state
  const [filterSidebarOpen, setFilterSidebarOpen] = useState(true);
  const [analyticsPanelOpen, setAnalyticsPanelOpen] = useState(true);
  const [timelineOpen, setTimelineOpen] = useState(true);
  const [selectedFeature, setSelectedFeature] = useState<CrimeFeature | null>(null);
  const [bbox, setBbox] = useState<BoundingBox | null>(null);
  
  // Layer configuration
  const [layerConfig, setLayerConfig] = useState({
    points: true,
    clusters: true,
    heatmap: false,
  });

  const handleBoundsChange = useCallback((newBounds: BoundingBox) => {
    setBbox(newBounds);
  }, []);

  const handleFeatureClick = useCallback((feature: CrimeFeature | null) => {
    setSelectedFeature(feature);
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#09090b]">
      {/* Header */}
      <header className="h-12 bg-[#09090b] border-b border-zinc-800/50 flex items-center px-4 z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-blue-600 rounded-md flex items-center justify-center shadow-lg shadow-blue-500/20">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <span className="text-white font-semibold text-sm tracking-tight">CrimeScope LA</span>
        </div>

        {/* Divider */}
        <div className="w-px h-5 bg-zinc-800 mx-4" />

        {/* Panel Toggle Buttons */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setFilterSidebarOpen(!filterSidebarOpen)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              filterSidebarOpen 
                ? 'bg-zinc-800 text-white' 
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
            }`}
          >
            <SlidersHorizontal size={14} />
            <span>Filters</span>
          </button>
          
          <button
            onClick={() => setAnalyticsPanelOpen(!analyticsPanelOpen)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              analyticsPanelOpen 
                ? 'bg-zinc-800 text-white' 
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
            }`}
          >
            <BarChart2 size={14} />
            <span>Analytics</span>
          </button>
          
          <button
            onClick={() => setTimelineOpen(!timelineOpen)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              timelineOpen 
                ? 'bg-zinc-800 text-white' 
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
            }`}
          >
            <Clock size={14} />
            <span>Timeline</span>
          </button>
        </div>
        
        {/* Right side */}
        <div className="ml-auto flex items-center gap-4">
          <div className="text-xs text-zinc-500">
            Los Angeles Crime Data <span className="text-zinc-400 font-medium">2020–2024</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Filters */}
        {filterSidebarOpen && (
          <div className="animate-slide-in-left">
            <FilterSidebar 
              isOpen={filterSidebarOpen} 
              onToggle={() => setFilterSidebarOpen(false)} 
            />
          </div>
        )}

        {/* Map Area */}
        <div className="flex-1 relative">
          <MapContainer
            onBoundsChange={handleBoundsChange}
            onFeatureClick={handleFeatureClick}
            layerConfig={layerConfig}
          />
          
          {/* Layer Toggle */}
          <LayerToggle config={layerConfig} onChange={setLayerConfig} />
          
          {/* Detail Panel */}
          <DetailPanel 
            feature={selectedFeature} 
            onClose={() => setSelectedFeature(null)} 
          />
        </div>

        {/* Right Sidebar - Analytics */}
        {analyticsPanelOpen && (
          <div className="animate-slide-in-right">
            <AnalyticsPanel
              bbox={bbox}
              queryParams={queryParams}
              isOpen={analyticsPanelOpen}
              onToggle={() => setAnalyticsPanelOpen(false)}
            />
          </div>
        )}
      </div>

      {/* Bottom Timeline */}
      {timelineOpen && (
        <div className="animate-slide-in-up">
          <TimelineSlider bbox={bbox} queryParams={queryParams} />
        </div>
      )}
    </div>
  );
}
