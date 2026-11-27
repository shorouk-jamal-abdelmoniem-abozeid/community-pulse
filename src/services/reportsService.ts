import { client } from './needsService';

// One database function returns every number on the Reports page (migration 010). It returns aggregates only, and only for
// needs the caller may see (public statuses; admins also see pending/rejected).

export interface CountItem {
  key: string;
  count: number;
}

export interface ReportsData {
  totals: { needs: number; votes: number; comments: number };
  by_status: CountItem[];
  by_governorate: CountItem[];
  by_category: CountItem[];
  votes_by_day: { day: string; count: number }[];
  top_needs: { id: string; title: string; votes: number }[];
}

export async function fetchReports(days: number): Promise<ReportsData> {
  const { data, error } = await client().rpc('get_reports_data', { p_days: days });
  if (error) throw error;
  return data as unknown as ReportsData;
}
