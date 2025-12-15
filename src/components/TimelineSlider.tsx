'use client';

import { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import { useFilterState } from '@/hooks/useUrlState';
import { useCrimeStats } from '@/hooks/useCrimeData';
import { useFilterOptions } from '@/hooks/useCrimeData';
import type { BoundingBox } from '@/types';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react';

interface TimelineSliderProps {
  bbox: BoundingBox | null;
  queryParams: string;
}

export function TimelineSlider({ bbox, queryParams }: TimelineSliderProps) {
  const { filters, setFilters } = useFilterState();
  const { data: filterOptions } = useFilterOptions();
  const { data: stats } = useCrimeStats(bbox, queryParams);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(500); // ms per day
  const [granularity, setGranularity] = useState<'day' | 'week' | 'month'>('week');
  const animationRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Parse dates
  const minDate = filterOptions?.date_range.min ? new Date(filterOptions.date_range.min) : null;
  const maxDate = filterOptions?.date_range.max ? new Date(filterOptions.date_range.max) : null;
  
  const currentStart = filters.dateRange.start ? new Date(filters.dateRange.start) : minDate;
  const currentEnd = filters.dateRange.end ? new Date(filters.dateRange.end) : maxDate;

  // Create histogram data
  const histogramData = useMemo(() => {
    if (!stats?.crimes_by_day || !minDate || !maxDate) return [];
    
    const dayMap = new Map(stats.crimes_by_day.map(d => [d.date.split('T')[0], d.count]));
    const data: { date: Date; count: number }[] = [];
    
    const current = new Date(minDate);
    while (current <= maxDate) {
      const dateStr = current.toISOString().split('T')[0];
      data.push({
        date: new Date(current),
        count: dayMap.get(dateStr) || 0,
      });
      current.setDate(current.getDate() + 1);
    }
    
    return data;
  }, [stats?.crimes_by_day, minDate, maxDate]);

  // Draw histogram on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || histogramData.length === 0 || !minDate || !maxDate) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 5, bottom: 20, left: 0, right: 0 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Find max count for scaling
    const maxCount = Math.max(...histogramData.map(d => d.count), 1);

    // Calculate bar width
    const barWidth = chartWidth / histogramData.length;

    // Draw bars
    histogramData.forEach((d, i) => {
      const barHeight = (d.count / maxCount) * chartHeight;
      const x = padding.left + i * barWidth;
      const y = padding.top + chartHeight - barHeight;

      // Check if bar is within selected range
      const isInRange = 
        (!currentStart || d.date >= currentStart) && 
        (!currentEnd || d.date <= currentEnd);

      ctx.fillStyle = isInRange ? 'rgba(59, 130, 246, 0.8)' : 'rgba(107, 114, 128, 0.4)';
      ctx.fillRect(x, y, Math.max(barWidth - 1, 1), barHeight);
    });

    // Draw selected range overlay
    if (currentStart && currentEnd && minDate && maxDate) {
      const totalDays = (maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24);
      const startDays = (currentStart.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24);
      const endDays = (currentEnd.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24);
      
      const startX = padding.left + (startDays / totalDays) * chartWidth;
      const endX = padding.left + (endDays / totalDays) * chartWidth;
      
      ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
      ctx.fillRect(startX, padding.top, endX - startX, chartHeight);
      
      // Draw range handles
      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(startX - 2, padding.top, 4, chartHeight);
      ctx.fillRect(endX - 2, padding.top, 4, chartHeight);
    }
  }, [histogramData, currentStart, currentEnd, minDate, maxDate]);

  // Handle playback animation
  useEffect(() => {
    if (!isPlaying || !minDate || !maxDate || !currentEnd) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      return;
    }

    let lastTime = 0;
    const windowSize = granularity === 'day' ? 1 : granularity === 'week' ? 7 : 30;
    
    const animate = (timestamp: number) => {
      if (timestamp - lastTime >= playbackSpeed) {
        lastTime = timestamp;
        
        const newStart = new Date(currentStart || minDate);
        const newEnd = new Date(currentEnd);
        
        // Advance the window
        newStart.setDate(newStart.getDate() + 1);
        newEnd.setDate(newEnd.getDate() + 1);
        
        if (newEnd > maxDate) {
          // Loop back to beginning
          setFilters({
            dateRange: {
              start: minDate.toISOString().split('T')[0],
              end: new Date(minDate.getTime() + windowSize * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            },
          });
        } else {
          setFilters({
            dateRange: {
              start: newStart.toISOString().split('T')[0],
              end: newEnd.toISOString().split('T')[0],
            },
          });
        }
      }
      
      animationRef.current = requestAnimationFrame(animate);
    };
    
    animationRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, currentStart, currentEnd, minDate, maxDate, playbackSpeed, granularity, setFilters]);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !minDate || !maxDate) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    
    const totalTime = maxDate.getTime() - minDate.getTime();
    const clickedTime = minDate.getTime() + percentage * totalTime;
    const clickedDate = new Date(clickedTime);
    
    // Set a window around clicked date
    const windowSize = granularity === 'day' ? 1 : granularity === 'week' ? 7 : 30;
    const halfWindow = Math.floor(windowSize / 2);
    
    const newStart = new Date(clickedDate);
    newStart.setDate(newStart.getDate() - halfWindow);
    
    const newEnd = new Date(clickedDate);
    newEnd.setDate(newEnd.getDate() + halfWindow);
    
    setFilters({
      dateRange: {
        start: newStart >= minDate ? newStart.toISOString().split('T')[0] : minDate.toISOString().split('T')[0],
        end: newEnd <= maxDate ? newEnd.toISOString().split('T')[0] : maxDate.toISOString().split('T')[0],
      },
    });
  }, [minDate, maxDate, granularity, setFilters]);

  const resetRange = () => {
    setFilters({
      dateRange: {
        start: null,
        end: null,
      },
    });
    setIsPlaying(false);
  };

  const skipToStart = () => {
    if (!minDate) return;
    const windowSize = granularity === 'day' ? 1 : granularity === 'week' ? 7 : 30;
    setFilters({
      dateRange: {
        start: minDate.toISOString().split('T')[0],
        end: new Date(minDate.getTime() + windowSize * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      },
    });
  };

  const skipToEnd = () => {
    if (!maxDate) return;
    const windowSize = granularity === 'day' ? 1 : granularity === 'week' ? 7 : 30;
    setFilters({
      dateRange: {
        start: new Date(maxDate.getTime() - windowSize * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        end: maxDate.toISOString().split('T')[0],
      },
    });
  };

  return (
    <div className="bg-zinc-900/95 backdrop-blur-md border-t border-zinc-800/50 px-4 py-3">
      {/* Controls Row */}
      <div className="flex items-center justify-between mb-3 gap-4">
        {/* Playback Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={skipToStart}
            className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800/50 rounded-lg transition-all duration-150"
            title="Skip to Start"
          >
            <SkipBack size={14} />
          </button>
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`p-2.5 rounded-lg transition-all duration-150 ${
              isPlaying 
                ? 'bg-blue-500/20 text-blue-400' 
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
            }`}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button
            onClick={skipToEnd}
            className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800/50 rounded-lg transition-all duration-150"
            title="Skip to End"
          >
            <SkipForward size={14} />
          </button>
          
          {/* Speed Control */}
          <select
            value={playbackSpeed}
            onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
            className="ml-2 bg-zinc-800/50 text-xs text-zinc-300 px-2 py-1.5 rounded-lg border border-zinc-700/50 focus:outline-none focus:border-blue-500/50 transition-colors cursor-pointer"
          >
            <option value={1000}>0.5x</option>
            <option value={500}>1x</option>
            <option value={250}>2x</option>
            <option value={100}>5x</option>
          </select>
        </div>

        {/* Date Display */}
        <div className="flex-1 flex items-center justify-center gap-3">
          <div className="px-3 py-1.5 bg-zinc-800/50 rounded-lg border border-zinc-700/30">
            <span className="text-xs text-zinc-400 font-medium">
              {currentStart?.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
          <div className="w-8 h-px bg-gradient-to-r from-zinc-700 via-blue-500/50 to-zinc-700" />
          <div className="px-3 py-1.5 bg-zinc-800/50 rounded-lg border border-zinc-700/30">
            <span className="text-xs text-zinc-400 font-medium">
              {currentEnd?.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
        </div>

        {/* Granularity & Reset */}
        <div className="flex items-center gap-2">
          <div className="flex bg-zinc-800/50 rounded-lg p-0.5 border border-zinc-700/30">
            {(['day', 'week', 'month'] as const).map((g) => (
              <button
                key={g}
                onClick={() => setGranularity(g)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all duration-150 ${
                  granularity === g 
                    ? 'bg-blue-500/20 text-blue-400' 
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {g.charAt(0).toUpperCase() + g.slice(1)}
              </button>
            ))}
          </div>
          <button
            onClick={resetRange}
            className="text-xs text-zinc-500 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-800/50 border border-zinc-700/30 hover:border-zinc-600/50 transition-all duration-150"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Histogram */}
      <div className="relative h-14 bg-zinc-800/30 rounded-lg overflow-hidden border border-zinc-700/30">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="w-full h-full cursor-crosshair"
          style={{ display: 'block' }}
        />
        {/* Date labels */}
        <div className="absolute bottom-1 left-0 right-0 flex justify-between px-3 text-[10px] text-zinc-600 font-medium">
          <span>{minDate?.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })}</span>
          <span>{maxDate?.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })}</span>
        </div>
      </div>
    </div>
  );
}
