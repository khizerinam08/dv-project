'use client';

import { Circle, Flame, Grid3X3 } from 'lucide-react';

interface LayerToggleProps {
  config: {
    points: boolean;
    clusters: boolean;
    heatmap: boolean;
  };
  onChange: (config: { points: boolean; clusters: boolean; heatmap: boolean }) => void;
}

export function LayerToggle({ config, onChange }: LayerToggleProps) {
  const toggleLayer = (layer: keyof typeof config) => {
    onChange({ ...config, [layer]: !config[layer] });
  };

  return (
    <div className="absolute top-4 right-4 z-10">
      <div className="bg-zinc-900/80 backdrop-blur-sm border border-zinc-800/50 rounded-lg p-1.5 shadow-xl">
        <div className="flex items-center gap-0.5">
          <button
            onClick={() => toggleLayer('points')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              config.points 
                ? 'bg-blue-500/20 text-blue-400' 
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
            }`}
            title="Show individual points"
          >
            <Circle size={12} />
            <span>Points</span>
          </button>
          
          <button
            onClick={() => toggleLayer('clusters')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              config.clusters 
                ? 'bg-purple-500/20 text-purple-400' 
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
            }`}
            title="Show clustered points"
          >
            <Grid3X3 size={12} />
            <span>Clusters</span>
          </button>
          
          <button
            onClick={() => toggleLayer('heatmap')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              config.heatmap 
                ? 'bg-orange-500/20 text-orange-400' 
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
            }`}
            title="Show heatmap"
          >
            <Flame size={12} />
            <span>Heat</span>
          </button>
        </div>
      </div>
    </div>
  );
}
