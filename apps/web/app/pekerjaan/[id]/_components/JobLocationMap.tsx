'use client';

import dynamic from 'next/dynamic';

import type { JobLocationMapInnerProps } from './JobLocationMapInner';

/**
 * SSR-safe entry point for the read-only job map. Leaflet touches `window` at
 * import time, so the actual react-leaflet implementation is loaded with
 * `{ ssr: false }`. The parent server component renders <JobLocationMap /> and
 * never imports leaflet directly.
 */
const JobLocationMapInner = dynamic(
  () => import('./JobLocationMapInner').then((mod) => mod.JobLocationMapInner),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex h-64 w-full items-center justify-center rounded-lg border border-border bg-muted text-sm text-muted-foreground"
        data-testid="job-location-map"
      >
        Memuat peta…
      </div>
    ),
  }
);

export function JobLocationMap(props: JobLocationMapInnerProps) {
  return <JobLocationMapInner {...props} />;
}

export default JobLocationMap;
