import { useEffect, useState } from 'react';
import { fetchInitiatives } from '../services/initiativesService';
import { fetchNeeds } from '../services/needsService';
import { fetchReports, type ReportsData } from '../services/reportsService';
import { fetchSurveys, isSurveyClosed } from '../services/surveysService';
import { isSupabaseConfigured } from '../services/supabase';
import type { Initiative, Need, Survey } from '../types';

/** One independent block of homepage data: a failing request only affects its own section. */
export interface Slice<T> {
  status: 'loading' | 'ready' | 'error';
  data: T | null;
}

const initial: Slice<never> = { status: isSupabaseConfigured ? 'loading' : 'error', data: null };
const LIMIT = 3;

function load<T>(request: () => Promise<T>, set: (s: Slice<T>) => void, isActive: () => boolean, what: string) {
  request()
    .then((data) => isActive() && set({ status: 'ready', data }))
    .catch((err: unknown) => {
      console.error(`[Community Pulse] Failed to load homepage ${what}:`, err);
      if (isActive()) set({ status: 'error', data: null });
    });
}

/** Everything the homepage shows from Supabase, reusing the existing services (no new queries). */
export function useHomeData() {
  const [stats, setStats] = useState<Slice<ReportsData>>(initial);
  const [needs, setNeeds] = useState<Slice<Need[]>>(initial);
  const [initiatives, setInitiatives] = useState<Slice<Initiative[]>>(initial);
  const [surveys, setSurveys] = useState<Slice<Survey[]>>(initial);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    const isActive = () => active;
    load(() => fetchReports(30), setStats, isActive, 'statistics');
    load(async () => (await fetchNeeds({ search: '', categorySlug: '', page: 1 })).items.slice(0, LIMIT), setNeeds, isActive, 'needs');
    load(async () => (await fetchInitiatives()).filter((i) => i.status === 'active' || i.status === 'planned').slice(0, LIMIT), setInitiatives, isActive, 'initiatives');
    load(async () => (await fetchSurveys()).filter((s) => !isSurveyClosed(s)).slice(0, LIMIT), setSurveys, isActive, 'surveys');
    return () => {
      active = false;
    };
  }, []);

  return { stats, needs, initiatives, surveys };
}
