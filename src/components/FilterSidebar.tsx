'use client';

import { useState } from 'react';
import { useFilterState } from '@/hooks/useUrlState';
import { useFilterOptions } from '@/hooks/useCrimeData';
import { 
  Calendar, 
  MapPin, 
  Users, 
  ChevronRight,
  X,
  Tag,
  RotateCcw
} from 'lucide-react';

interface FilterSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function FilterSidebar({ isOpen, onToggle }: FilterSidebarProps) {
  const { filters, setFilters, clearFilters } = useFilterState();
  const { data: filterOptions, isLoading } = useFilterOptions();
  
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    dateRange: true,
    crimeTypes: false,
    areas: false,
    demographics: false,
  });

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleDateChange = (field: 'start' | 'end', value: string) => {
    setFilters({
      dateRange: {
        ...filters.dateRange,
        [field]: value || null,
      },
    });
  };

  const handleCrimeTypeToggle = (crimeType: string) => {
    const newTypes = filters.crimeTypes.includes(crimeType)
      ? filters.crimeTypes.filter(t => t !== crimeType)
      : [...filters.crimeTypes, crimeType];
    setFilters({ crimeTypes: newTypes });
  };

  const handleAreaToggle = (area: string) => {
    const newAreas = filters.areas.includes(area)
      ? filters.areas.filter(a => a !== area)
      : [...filters.areas, area];
    setFilters({ areas: newAreas });
  };

  const handleSexToggle = (sex: string) => {
    const newSex = filters.victimSex.includes(sex)
      ? filters.victimSex.filter(s => s !== sex)
      : [...filters.victimSex, sex];
    setFilters({ victimSex: newSex });
  };

  const hasActiveFilters = 
    filters.dateRange.start || 
    filters.dateRange.end || 
    filters.crimeTypes.length > 0 || 
    filters.areas.length > 0 || 
    filters.victimSex.length > 0 ||
    filters.ageRange.min !== null ||
    filters.ageRange.max !== null;

  const activeFilterCount = [
    filters.dateRange.start || filters.dateRange.end ? 1 : 0,
    filters.crimeTypes.length,
    filters.areas.length,
    filters.victimSex.length + (filters.ageRange.min !== null || filters.ageRange.max !== null ? 1 : 0),
  ].reduce((a, b) => a + b, 0);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="w-72 bg-zinc-900/50 backdrop-blur-sm border-r border-zinc-800/50 text-white h-full overflow-hidden flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-zinc-800/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-zinc-100">Filters</span>
          {activeFilterCount > 0 && (
            <span className="text-[10px] font-medium bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">
              {activeFilterCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="text-zinc-500 hover:text-zinc-300 p-1.5 rounded hover:bg-zinc-800/50 transition-colors"
              title="Clear all filters"
            >
              <RotateCcw size={14} />
            </button>
          )}
          <button
            onClick={onToggle}
            className="text-zinc-500 hover:text-zinc-300 p-1.5 rounded hover:bg-zinc-800/50 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="p-4 space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-10 bg-zinc-800/50 rounded shimmer" />
          ))}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          {/* Date Range */}
          <div className="border-b border-zinc-800/50">
            <button
              className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-zinc-800/30 transition-colors"
              onClick={() => toggleSection('dateRange')}
            >
              <div className="flex items-center gap-2">
                <Calendar size={14} className="text-zinc-500" />
                <span className="text-sm text-zinc-300">Date Range</span>
              </div>
              <ChevronRight 
                size={14} 
                className={`text-zinc-500 transition-transform duration-200 ${expandedSections.dateRange ? 'rotate-90' : ''}`} 
              />
            </button>
            <div className={`overflow-hidden transition-all duration-200 ${expandedSections.dateRange ? 'max-h-40' : 'max-h-0'}`}>
              <div className="px-3 pb-3 space-y-2">
                <div>
                  <label className="block text-[11px] text-zinc-500 mb-1 uppercase tracking-wide">From</label>
                  <input
                    type="date"
                    value={filters.dateRange.start || ''}
                    min={filterOptions?.date_range.min}
                    max={filterOptions?.date_range.max}
                    onChange={(e) => handleDateChange('start', e.target.value)}
                    className="w-full bg-zinc-800/50 border border-zinc-700/50 rounded-md px-2.5 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-500 mb-1 uppercase tracking-wide">To</label>
                  <input
                    type="date"
                    value={filters.dateRange.end || ''}
                    min={filterOptions?.date_range.min}
                    max={filterOptions?.date_range.max}
                    onChange={(e) => handleDateChange('end', e.target.value)}
                    className="w-full bg-zinc-800/50 border border-zinc-700/50 rounded-md px-2.5 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Crime Types */}
          <div className="border-b border-zinc-800/50">
            <button
              className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-zinc-800/30 transition-colors"
              onClick={() => toggleSection('crimeTypes')}
            >
              <div className="flex items-center gap-2">
                <Tag size={14} className="text-zinc-500" />
                <span className="text-sm text-zinc-300">Crime Type</span>
                {filters.crimeTypes.length > 0 && (
                  <span className="text-[10px] font-medium bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">
                    {filters.crimeTypes.length}
                  </span>
                )}
              </div>
              <ChevronRight 
                size={14} 
                className={`text-zinc-500 transition-transform duration-200 ${expandedSections.crimeTypes ? 'rotate-90' : ''}`} 
              />
            </button>
            <div className={`overflow-hidden transition-all duration-200 ${expandedSections.crimeTypes ? 'max-h-64' : 'max-h-0'}`}>
              <div className="px-3 pb-3 max-h-56 overflow-y-auto">
                <div className="space-y-0.5">
                  {filterOptions?.crime_types.slice(0, 25).map((type) => (
                    <label
                      key={type}
                      className="flex items-center gap-2 cursor-pointer hover:bg-zinc-800/30 px-2 py-1.5 rounded transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={filters.crimeTypes.includes(type)}
                        onChange={() => handleCrimeTypeToggle(type)}
                      />
                      <span className="text-xs text-zinc-400 truncate" title={type}>{type}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Areas */}
          <div className="border-b border-zinc-800/50">
            <button
              className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-zinc-800/30 transition-colors"
              onClick={() => toggleSection('areas')}
            >
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-zinc-500" />
                <span className="text-sm text-zinc-300">Area</span>
                {filters.areas.length > 0 && (
                  <span className="text-[10px] font-medium bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">
                    {filters.areas.length}
                  </span>
                )}
              </div>
              <ChevronRight 
                size={14} 
                className={`text-zinc-500 transition-transform duration-200 ${expandedSections.areas ? 'rotate-90' : ''}`} 
              />
            </button>
            <div className={`overflow-hidden transition-all duration-200 ${expandedSections.areas ? 'max-h-64' : 'max-h-0'}`}>
              <div className="px-3 pb-3 max-h-56 overflow-y-auto">
                <div className="space-y-0.5">
                  {filterOptions?.areas.map((area) => (
                    <label
                      key={area}
                      className="flex items-center gap-2 cursor-pointer hover:bg-zinc-800/30 px-2 py-1.5 rounded transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={filters.areas.includes(area)}
                        onChange={() => handleAreaToggle(area)}
                      />
                      <span className="text-xs text-zinc-400">{area}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Demographics */}
          <div className="border-b border-zinc-800/50">
            <button
              className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-zinc-800/30 transition-colors"
              onClick={() => toggleSection('demographics')}
            >
              <div className="flex items-center gap-2">
                <Users size={14} className="text-zinc-500" />
                <span className="text-sm text-zinc-300">Demographics</span>
              </div>
              <ChevronRight 
                size={14} 
                className={`text-zinc-500 transition-transform duration-200 ${expandedSections.demographics ? 'rotate-90' : ''}`} 
              />
            </button>
            <div className={`overflow-hidden transition-all duration-200 ${expandedSections.demographics ? 'max-h-48' : 'max-h-0'}`}>
              <div className="px-3 pb-3 space-y-3">
                <div>
                  <label className="block text-[11px] text-zinc-500 mb-1.5 uppercase tracking-wide">Sex</label>
                  <div className="flex gap-1.5 flex-wrap">
                    {filterOptions?.victim_sexes.map((sex) => (
                      <button
                        key={sex}
                        onClick={() => handleSexToggle(sex)}
                        className={`px-2.5 py-1 rounded text-xs font-medium transition-all duration-150 ${
                          filters.victimSex.includes(sex)
                            ? 'bg-blue-500/20 text-blue-400 ring-1 ring-blue-500/30'
                            : 'bg-zinc-800/50 text-zinc-400 hover:bg-zinc-700/50'
                        }`}
                      >
                        {sex}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-500 mb-1.5 uppercase tracking-wide">Age Range</label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.ageRange.min ?? ''}
                      onChange={(e) => setFilters({
                        ageRange: { ...filters.ageRange, min: e.target.value ? parseInt(e.target.value) : null }
                      })}
                      className="w-16 bg-zinc-800/50 border border-zinc-700/50 rounded-md px-2 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-blue-500/50 transition-colors"
                      min={0}
                      max={120}
                    />
                    <span className="text-zinc-600 text-xs">–</span>
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.ageRange.max ?? ''}
                      onChange={(e) => setFilters({
                        ageRange: { ...filters.ageRange, max: e.target.value ? parseInt(e.target.value) : null }
                      })}
                      className="w-16 bg-zinc-800/50 border border-zinc-700/50 rounded-md px-2 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-blue-500/50 transition-colors"
                      min={0}
                      max={120}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
