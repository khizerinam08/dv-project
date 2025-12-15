'use client';

import type { CrimeFeature } from '@/types';
import { X, MapPin, Calendar, Clock, User, AlertTriangle, Shield } from 'lucide-react';

interface DetailPanelProps {
  feature: CrimeFeature | null;
  onClose: () => void;
}

export function DetailPanel({ feature, onClose }: DetailPanelProps) {
  if (!feature) return null;

  const { properties } = feature;
  
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 animate-slideIn w-[420px] max-w-[calc(100%-2rem)]">
      <div className="bg-zinc-900/95 backdrop-blur-md border border-zinc-800/50 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-red-500/10 to-orange-500/10 border-b border-zinc-800/50">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-red-500/20 rounded-lg">
                <AlertTriangle className="text-red-400" size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm text-white leading-tight">
                  {properties.crime_desc}
                </h3>
                <p className="text-xs text-zinc-500 mt-1 font-mono">
                  Case #{properties.id}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-zinc-800/50 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Details */}
        <div className="p-4 space-y-3">
          {/* Date & Time */}
          <div className="flex items-start gap-3">
            <div className="p-2 bg-zinc-800/50 rounded-lg">
              <Calendar size={14} className="text-blue-400" />
            </div>
            <div className="flex-1">
              <div className="text-sm text-white font-medium">
                {formatDate(properties.date_occurrence)}
              </div>
              {properties.time_occurrence && (
                <div className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
                  <Clock size={10} />
                  {properties.time_occurrence}
                </div>
              )}
            </div>
          </div>

          {/* Location */}
          <div className="flex items-start gap-3">
            <div className="p-2 bg-zinc-800/50 rounded-lg">
              <MapPin size={14} className="text-emerald-400" />
            </div>
            <div className="flex-1">
              <div className="text-sm text-white font-medium">
                {properties.area_name || 'Unknown Area'}
              </div>
              {properties.premise && (
                <div className="text-xs text-zinc-500">{properties.premise}</div>
              )}
            </div>
          </div>

          {/* Victim Info */}
          {(properties.victim_age || properties.victim_sex || properties.victim_descent) && (
            <div className="flex items-start gap-3">
              <div className="p-2 bg-zinc-800/50 rounded-lg">
                <User size={14} className="text-purple-400" />
              </div>
              <div className="flex-1">
                <div className="text-xs text-zinc-500 mb-0.5">Victim Profile</div>
                <div className="text-sm text-white">
                  {[
                    properties.victim_sex,
                    properties.victim_age ? `Age ${properties.victim_age}` : null,
                    properties.victim_descent,
                  ].filter(Boolean).join(' · ') || 'Unknown'}
                </div>
              </div>
            </div>
          )}

          {/* Weapon */}
          {properties.weapon && properties.weapon !== 'Unknown' && (
            <div className="flex items-start gap-3">
              <div className="p-2 bg-zinc-800/50 rounded-lg">
                <AlertTriangle size={14} className="text-orange-400" />
              </div>
              <div className="flex-1">
                <div className="text-xs text-zinc-500 mb-0.5">Weapon Used</div>
                <div className="text-sm text-white">{properties.weapon}</div>
              </div>
            </div>
          )}

          {/* Status */}
          {properties.status && (
            <div className="flex items-start gap-3">
              <div className="p-2 bg-zinc-800/50 rounded-lg">
                <Shield size={14} className="text-cyan-400" />
              </div>
              <div className="flex-1">
                <div className="text-xs text-zinc-500 mb-0.5">Case Status</div>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                  properties.status.includes('Arrest') 
                    ? 'bg-green-500/20 text-green-400' 
                    : properties.status.includes('Continued')
                    ? 'bg-yellow-500/20 text-yellow-400'
                    : 'bg-zinc-700/50 text-zinc-300'
                }`}>
                  {properties.status}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-zinc-800/30 border-t border-zinc-800/50">
          <div className="flex items-center justify-between">
            <div className="text-xs text-zinc-500 flex items-center gap-1.5 font-mono">
              <MapPin size={10} />
              <span>
                {feature.geometry.coordinates[1].toFixed(5)}, {feature.geometry.coordinates[0].toFixed(5)}
              </span>
            </div>
            <div className="text-xs text-zinc-600">
              Click anywhere to close
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
