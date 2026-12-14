// Struktur objek JSON untuk pengaturan tampilan widget di kolom widget_config
export interface WidgetConfig {
  theme: 'light' | 'dark';
  accentColor: string;
  position: 'bottom-right' | 'bottom-left';
  title: string;
}

// 1. Representasi baris tabel public.profiles
export interface Profile {
  id: string;
  full_name: string;
  company_name: string;
  created_at: string;
}

// 2. Representasi baris tabel public.projects
export interface Project {
  id: string;
  owner_id: string;
  name: string;
  allowed_domains: string[];
  widget_config: WidgetConfig;
  is_active: boolean;
  created_at: string;
}

// 3. Representasi baris tabel public.api_keys
export interface ApiKey {
  id: string;
  project_id: string;
  label: string;
  key_prefix: string;
  key_hash: string;
  status: 'active' | 'revoked';
  last_used_at: string | null;
  created_at: string;
}

// 4. Representasi baris tabel public.analytics_events
export interface AnalyticsEvent {
  id: number;
  project_id: string;
  api_key_id: string | null;
  event_type: string;
  page_url: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

// 5. Struktur hasil RPC public.get_analytics_summary
export interface AnalyticsTotals {
  impressions: number;
  opens: number;
  clicks: number;
  ctr_percent: number;
  open_rate_percent: number;
}

export interface DailyTrendPoint {
  date: string; // format 'YYYY-MM-DD'
  impressions: number;
  opens: number;
  clicks: number;
}

export interface TopPageStat {
  page_url: string;
  impressions: number;
  opens: number;
  clicks: number;
}

export interface AnalyticsSummary {
  days: number;
  start_date: string;
  end_date: string;
  totals: AnalyticsTotals;
  daily_trend: DailyTrendPoint[];
  top_pages: TopPageStat[];
}