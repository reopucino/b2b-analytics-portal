import { supabase } from "../../lib/supabase";
import type { AnalyticsEvent, AnalyticsSummary } from "../../types/database";

// 1. Panggil PostgreSQL RPC get_analytics_summary untuk ringkasan metrik & grafik
export async function getAnalyticsSummary(
  projectId: string,
  days: number
): Promise<AnalyticsSummary> {
  const { data, error } = await supabase.rpc('get_analytics_summary', {
    p_project_id: projectId,
    p_days: days,
  });

  if (error) throw new Error(error.message);
  return data as AnalyticsSummary;
}

// 2. Ambil beberapa log event mentah terbaru untuk tabel aktivitas (tetap terproteksi RLS)
export async function getRecentEvents(
    projectId: string,
    limit: number = 10
): Promise<AnalyticsEvent[]> {
  const { data, error } = await supabase
    .from('analytics_events')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ??[]) as AnalyticsEvent[];
}