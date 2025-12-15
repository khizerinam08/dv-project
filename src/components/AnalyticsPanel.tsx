'use client';

import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { useCrimeStats } from '@/hooks/useCrimeData';
import type { BoundingBox } from '@/types';
import { 
  TrendingUp, 
  Clock, 
  MapPin, 
  Users, 
  X,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

const COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#6366f1'];

interface AnalyticsPanelProps {
  bbox: BoundingBox | null;
  queryParams: string;
  isOpen: boolean;
  onToggle: () => void;
}

export function AnalyticsPanel({ bbox, queryParams, isOpen, onToggle }: AnalyticsPanelProps) {
  const { data: stats, isLoading, error } = useCrimeStats(bbox, queryParams);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  const toggleSection = (section: string) => {
    setCollapsedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const hourlyData = useMemo(() => {
    if (!stats?.crimes_by_hour) return [];
    const hourMap = new Map(stats.crimes_by_hour.map(h => [h.hour, h.count]));
    return Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      label: `${i.toString().padStart(2, '0')}:00`,
      count: hourMap.get(i) || 0,
    }));
  }, [stats?.crimes_by_hour]);

  const topCrimes = useMemo(() => {
    return stats?.crimes_by_type.slice(0, 6) || [];
  }, [stats?.crimes_by_type]);

  const areaData = useMemo(() => {
    return stats?.crimes_by_area.slice(0, 8) || [];
  }, [stats?.crimes_by_area]);

  if (!isOpen) return null;

  const tooltipStyle = {
    contentStyle: { 
      backgroundColor: 'rgba(24, 24, 27, 0.95)', 
      border: '1px solid rgba(63, 63, 70, 0.5)', 
      borderRadius: '8px',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)',
      padding: '8px 12px',
    },
    labelStyle: { color: '#fafafa', fontSize: '12px', fontWeight: 500 },
    itemStyle: { color: '#a1a1aa', fontSize: '11px' },
  };

  return (
    <div className="w-80 bg-zinc-900/50 backdrop-blur-sm border-l border-zinc-800/50 text-white h-full overflow-hidden flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-zinc-800/50 flex items-center justify-between">
        <span className="text-sm font-medium text-zinc-100">Analytics</span>
        <button 
          onClick={onToggle} 
          className="text-zinc-500 hover:text-zinc-300 p-1.5 rounded hover:bg-zinc-800/50 transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      {isLoading ? (
        <div className="p-4 space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="space-y-2">
              <div className="h-4 w-24 bg-zinc-800/50 rounded shimmer" />
              <div className="h-32 bg-zinc-800/50 rounded shimmer" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="p-4 text-red-400 text-sm">Failed to load statistics</div>
      ) : stats ? (
        <div className="flex-1 overflow-y-auto">
          {/* Summary Stats */}
          <div className="p-3 border-b border-zinc-800/50">
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-zinc-800/30 rounded-lg p-3">
                <div className="text-2xl font-semibold text-zinc-100 tracking-tight">
                  {stats.total_crimes.toLocaleString()}
                </div>
                <div className="text-[11px] text-zinc-500 uppercase tracking-wide mt-0.5">Total Incidents</div>
              </div>
              <div className="bg-zinc-800/30 rounded-lg p-3">
                <div className="text-2xl font-semibold text-zinc-100 tracking-tight">
                  {stats.crimes_by_type.length}
                </div>
                <div className="text-[11px] text-zinc-500 uppercase tracking-wide mt-0.5">Crime Types</div>
              </div>
            </div>
          </div>

          {/* Hourly Distribution */}
          <div className="border-b border-zinc-800/50">
            <button 
              onClick={() => toggleSection('hourly')}
              className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-zinc-800/30 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-zinc-500" />
                <span className="text-sm text-zinc-300">Time Distribution</span>
              </div>
              {collapsedSections.hourly ? <ChevronDown size={14} className="text-zinc-500" /> : <ChevronUp size={14} className="text-zinc-500" />}
            </button>
            {!collapsedSections.hourly && (
              <div className="px-3 pb-3">
                <div className="h-28">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={hourlyData}>
                      <defs>
                        <linearGradient id="colorHourly" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(63, 63, 70, 0.3)" vertical={false} />
                      <XAxis 
                        dataKey="label" 
                        tick={{ fill: '#71717a', fontSize: 9 }}
                        tickLine={false}
                        axisLine={false}
                        interval={5}
                      />
                      <YAxis tick={{ fill: '#71717a', fontSize: 9 }} tickLine={false} axisLine={false} width={30} />
                      <Tooltip {...tooltipStyle} />
                      <Area
                        type="monotone"
                        dataKey="count"
                        stroke="#3b82f6"
                        strokeWidth={1.5}
                        fillOpacity={1}
                        fill="url(#colorHourly)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          {/* Top Crime Types */}
          <div className="border-b border-zinc-800/50">
            <button 
              onClick={() => toggleSection('crimes')}
              className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-zinc-800/30 transition-colors"
            >
              <div className="flex items-center gap-2">
                <TrendingUp size={14} className="text-zinc-500" />
                <span className="text-sm text-zinc-300">Top Crimes</span>
              </div>
              {collapsedSections.crimes ? <ChevronDown size={14} className="text-zinc-500" /> : <ChevronUp size={14} className="text-zinc-500" />}
            </button>
            {!collapsedSections.crimes && (
              <div className="px-3 pb-3">
                <div className="space-y-1.5">
                  {topCrimes.map((crime, i) => {
                    const maxCount = topCrimes[0]?.count || 1;
                    const percentage = (crime.count / maxCount) * 100;
                    return (
                      <div key={crime.crime_desc} className="group">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="text-zinc-400 truncate flex-1 mr-2" title={crime.crime_desc}>
                            {crime.crime_desc.length > 28 ? crime.crime_desc.slice(0, 28) + '...' : crime.crime_desc}
                          </span>
                          <span className="text-zinc-500 tabular-nums">{crime.count.toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-zinc-800/50 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ 
                              width: `${percentage}%`,
                              backgroundColor: COLORS[i % COLORS.length],
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Areas Distribution */}
          <div className="border-b border-zinc-800/50">
            <button 
              onClick={() => toggleSection('areas')}
              className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-zinc-800/30 transition-colors"
            >
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-zinc-500" />
                <span className="text-sm text-zinc-300">Areas</span>
              </div>
              {collapsedSections.areas ? <ChevronDown size={14} className="text-zinc-500" /> : <ChevronUp size={14} className="text-zinc-500" />}
            </button>
            {!collapsedSections.areas && (
              <div className="px-3 pb-3">
                <div className="flex gap-3">
                  <div className="w-24 h-24">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={areaData}
                          cx="50%"
                          cy="50%"
                          innerRadius={25}
                          outerRadius={40}
                          paddingAngle={2}
                          dataKey="count"
                          nameKey="area_name"
                          strokeWidth={0}
                        >
                          {areaData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 grid grid-cols-1 gap-0.5 text-[10px]">
                    {areaData.slice(0, 6).map((area, index) => (
                      <div key={area.area_name} className="flex items-center gap-1.5">
                        <div 
                          className="w-2 h-2 rounded-sm flex-shrink-0" 
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        />
                        <span className="text-zinc-400 truncate">{area.area_name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Day of Week */}
          <div className="border-b border-zinc-800/50">
            <button 
              onClick={() => toggleSection('dayOfWeek')}
              className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-zinc-800/30 transition-colors"
            >
              <div className="flex items-center gap-2">
                <TrendingUp size={14} className="text-zinc-500" />
                <span className="text-sm text-zinc-300">By Day</span>
              </div>
              {collapsedSections.dayOfWeek ? <ChevronDown size={14} className="text-zinc-500" /> : <ChevronUp size={14} className="text-zinc-500" />}
            </button>
            {!collapsedSections.dayOfWeek && (
              <div className="px-3 pb-3">
                <div className="h-24">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.crimes_by_day_of_week}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(63, 63, 70, 0.3)" vertical={false} />
                      <XAxis 
                        dataKey="day_name" 
                        tick={{ fill: '#71717a', fontSize: 9 }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => value.slice(0, 2)}
                      />
                      <YAxis tick={{ fill: '#71717a', fontSize: 9 }} tickLine={false} axisLine={false} width={30} />
                      <Tooltip {...tooltipStyle} />
                      <Bar dataKey="count" fill="#8b5cf6" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          {/* Victim Demographics */}
          <div className="border-b border-zinc-800/50">
            <button 
              onClick={() => toggleSection('demographics')}
              className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-zinc-800/30 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Users size={14} className="text-zinc-500" />
                <span className="text-sm text-zinc-300">Demographics</span>
              </div>
              {collapsedSections.demographics ? <ChevronDown size={14} className="text-zinc-500" /> : <ChevronUp size={14} className="text-zinc-500" />}
            </button>
            {!collapsedSections.demographics && (
              <div className="px-3 pb-3 space-y-3">
                <div className="flex gap-1.5">
                  {stats.victim_demographics.by_sex.slice(0, 3).map((item) => (
                    <div 
                      key={item.sex} 
                      className="flex-1 bg-zinc-800/30 rounded-md px-2 py-2 text-center"
                    >
                      <div className="text-sm font-medium text-zinc-200">{item.count.toLocaleString()}</div>
                      <div className="text-[10px] text-zinc-500 uppercase">{item.sex || '?'}</div>
                    </div>
                  ))}
                </div>
                <div className="h-20">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.victim_demographics.by_age_group.filter(g => g.age_group !== 'Unknown')}>
                      <XAxis 
                        dataKey="age_group" 
                        tick={{ fill: '#71717a', fontSize: 8 }}
                        tickLine={false}
                        axisLine={false}
                        interval={0}
                      />
                      <YAxis tick={{ fill: '#71717a', fontSize: 9 }} tickLine={false} axisLine={false} width={25} />
                      <Tooltip {...tooltipStyle} />
                      <Bar dataKey="count" fill="#06b6d4" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          {/* Case Status */}
          <div className="p-3">
            <div className="text-[11px] text-zinc-500 uppercase tracking-wide mb-2">Case Status</div>
            <div className="space-y-2">
              {stats.status_stats.slice(0, 4).map((status) => {
                const percentage = (status.count / stats.total_crimes) * 100;
                return (
                  <div key={status.status}>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-zinc-400 truncate">{status.status}</span>
                      <span className="text-zinc-500 tabular-nums ml-2">{percentage.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-zinc-800/50 rounded-full h-1">
                      <div
                        className="bg-blue-500/70 h-1 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
