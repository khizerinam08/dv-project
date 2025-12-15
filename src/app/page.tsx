import { CrimeVisualization } from '@/components/CrimeVisualization';
import { Suspense } from 'react';

function LoadingFallback() {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gray-950">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p className="text-gray-400">Loading Crime Analytics Platform...</p>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <CrimeVisualization />
    </Suspense>
  );
}
