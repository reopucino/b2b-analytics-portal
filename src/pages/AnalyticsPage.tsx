import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Clock,
  ExternalLink,
  Eye,
  Globe,
  MessageSquare,
  MousePointerClick,
  Percent,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import { getProjectById } from '../features/projects/projectService';
import {
  getAnalyticsSummary,
  getRecentEvents,
} from '../features/analytics/analyticsService';
import type {
  AnalyticsEvent,
  AnalyticsSummary,
  DailyTrendPoint,
  Project,
} from '../types/database';

const RANGE_OPTIONS = [7, 14, 30] as const;

function formatShortDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

function formatEventTime(isoStr: string): string {
  return new Date(isoStr).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getEventBadgeStyle(eventType: string): { label: string; className: string } {
  switch (eventType) {
    case 'widget_loaded':
      return {
        label: 'Impression',
        className: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      };
    case 'widget_opened':
      return {
        label: 'Opened',
        className: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      };
    case 'cta_clicked':
      return {
        label: 'CTA Click',
        className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      };
    default:
      return {
        label: eventType,
        className: 'bg-slate-800 text-slate-300 border-slate-700',
      };
  }
}

export function AnalyticsPage() {
  const { projectId } = useParams<{ projectId: string }>();

  const [project, setProject] = useState<Project | null>(null);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [recentEvents, setRecentEvents] = useState<AnalyticsEvent[]>([]);
  const [days, setDays] = useState<number>(7);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<DailyTrendPoint | null>(null);

  const loadAnalytics = useCallback(
    async (isRefresh = false) => {
      if (!projectId) return;

      try {
        setError(null);
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const [projectData, summaryData, eventsData] = await Promise.all([
          getProjectById(projectId),
          getAnalyticsSummary(projectId, days),
          getRecentEvents(projectId, 10),
        ]);

        setProject(projectData);
        setSummary(summaryData);
        setRecentEvents(eventsData);
        setSelectedDay(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat data analitik');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [projectId, days]
  );

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const dailyTrend = summary?.daily_trend ?? [];
  const totals = summary?.totals;
  const maxBarValue = Math.max(
    1,
    ...dailyTrend.map((d) => Math.max(d.impressions, d.opens, d.clicks))
  );
  const hasAnyEvent =
    (totals?.impressions ?? 0) + (totals?.opens ?? 0) + (totals?.clicks ?? 0) > 0;
  const maxPageImpressions = Math.max(
    1,
    ...(summary?.top_pages.map((p) => p.impressions) ?? [1])
  );

  function getBarHeightPct(value: number): number {
    if (value <= 0) return 0;
    return Math.max(4, Math.round((value / maxBarValue) * 100));
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              title="Kembali ke Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                Analytics Dashboard
              </span>
              <h1 className="text-lg font-bold text-white">
                {project?.name || 'Memuat proyek...'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {projectId && (
              <Link
                to={`/dashboard/projects/${projectId}`}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Atur Widget & API Key</span>
              </Link>
            )}
            <Link
              to="/simulator"
              target="_blank"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-blue-400 transition"
            >
              <span>Uji di Simulator</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-8 space-y-6">
        {/* Toolbar Filter Tanggal */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-400" />
              <span>Ringkasan Performa Widget</span>
            </h2>
            {summary && (
              <p className="text-xs text-slate-400 mt-1">
                Periode {formatShortDate(summary.start_date)} –{' '}
                {formatShortDate(summary.end_date)} (WIB) • dihitung langsung oleh PostgreSQL RPC
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1">
              {RANGE_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setDays(option)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                    days === option
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {option} Hari
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => loadAnalytics(true)}
              disabled={refreshing || loading}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 disabled:opacity-50 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Segarkan</span>
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-sm text-slate-400">
            Menghitung agregasi data dari PostgreSQL...
          </div>
        ) : (
          <>
            {/* 4 Kartu KPI */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-medium">Total Impressions</span>
                  <Eye className="w-4 h-4 text-blue-400" />
                </div>
                <p className="text-3xl font-bold text-white mt-3">
                  {(totals?.impressions ?? 0).toLocaleString('id-ID')}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Event <code className="text-slate-400">widget_loaded</code>
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-medium">Widget Opened</span>
                  <MessageSquare className="w-4 h-4 text-amber-400" />
                </div>
                <p className="text-3xl font-bold text-white mt-3">
                  {(totals?.opens ?? 0).toLocaleString('id-ID')}
                </p>
                <p className="text-xs text-amber-400/90 mt-1">
                  Open Rate: {totals?.open_rate_percent ?? 0}%
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-medium">Total CTA Clicks</span>
                  <MousePointerClick className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-3xl font-bold text-white mt-3">
                  {(totals?.clicks ?? 0).toLocaleString('id-ID')}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Event <code className="text-slate-400">cta_clicked</code>
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-medium">CTR (Clicks / Impressions)</span>
                  <Percent className="w-4 h-4 text-violet-400" />
                </div>
                <p className="text-3xl font-bold text-white mt-3">
                  {totals?.ctr_percent ?? 0}%
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Rasio konversi klik tombol CTA
                </p>
              </div>
            </section>

            {/* Grafik Tren Harian */}
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white">Tren Interaksi Harian</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {selectedDay ? (
                      <span>
                        <strong className="text-white">
                          {formatShortDate(selectedDay.date)}:
                        </strong>{' '}
                        {selectedDay.impressions} impressions • {selectedDay.opens} opens •{' '}
                        {selectedDay.clicks} clicks (CTR:{' '}
                        {selectedDay.impressions > 0
                          ? ((selectedDay.clicks / selectedDay.impressions) * 100).toFixed(1)
                          : '0.0'}
                        %)
                      </span>
                    ) : (
                      'Arahkan kursor atau klik batang tanggal untuk melihat rincian angka'
                    )}
                  </p>
                </div>

                {/* Legenda */}
                <div className="flex items-center gap-4 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
                    Impressions
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
                    Opens
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />
                    Clicks
                  </span>
                </div>
              </div>

              {!hasAnyEvent ? (
                <div className="py-16 text-center border border-dashed border-slate-800 rounded-xl space-y-2">
                  <BarChart3 className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-sm text-slate-300 font-medium">
                    Belum ada data event di rentang {days} hari terakhir
                  </p>
                  <p className="text-xs text-slate-500">
                    Kirim interaksi lewat halaman <strong>Uji di Simulator</strong> atau jalankan query sampel data di Supabase.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto pb-2">
                  <div
                    className={`relative h-64 flex items-end gap-1.5 sm:gap-2 border-b border-slate-800 pt-6 px-2 ${
                      days === 30 ? 'min-w-[680px]' : 'min-w-[420px]'
                    }`}
                  >
                    {/* Garis bantu horizontal */}
                    <div className="pointer-events-none absolute inset-x-0 top-6 bottom-0 flex flex-col justify-between">
                      {[maxBarValue, Math.round(maxBarValue / 2), 0].map((tick, idx) => (
                        <div
                          key={idx}
                          className="w-full border-t border-slate-800/60 flex items-start"
                        >
                          <span className="text-[10px] text-slate-500 -mt-3.5 bg-slate-900 pr-1.5 font-mono">
                            {tick}
                          </span>
                        </div>
                      ))}
                    </div>

                    {dailyTrend.map((day, idx) => {
                      const isSelected = selectedDay?.date === day.date;
                      const showLabel =
                        days <= 14 || idx === 0 || idx === dailyTrend.length - 1 || idx % 5 === 0;

                      return (
                        <button
                          key={day.date}
                          type="button"
                          onMouseEnter={() => setSelectedDay(day)}
                          onClick={() => setSelectedDay(day)}
                          className={`relative z-10 flex-1 h-full flex flex-col justify-end items-center rounded-t-md px-0.5 transition cursor-pointer ${
                            isSelected ? 'bg-slate-800/60' : 'hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="w-full flex-1 flex items-end justify-center gap-0.5 sm:gap-1 pb-0.5">
                            <div
                              className="w-full max-w-[14px] bg-blue-500 rounded-t-sm transition-all duration-300"
                              style={{ height: `${getBarHeightPct(day.impressions)}%` }}
                              title={`Impressions: ${day.impressions}`}
                            />
                            <div
                              className="w-full max-w-[14px] bg-amber-400 rounded-t-sm transition-all duration-300"
                              style={{ height: `${getBarHeightPct(day.opens)}%` }}
                              title={`Opens: ${day.opens}`}
                            />
                            <div
                              className="w-full max-w-[14px] bg-emerald-400 rounded-t-sm transition-all duration-300"
                              style={{ height: `${getBarHeightPct(day.clicks)}%` }}
                              title={`Clicks: ${day.clicks}`}
                            />
                          </div>

                          <span
                            className={`text-[10px] mt-2 h-4 leading-4 whitespace-nowrap ${
                              isSelected ? 'text-white font-semibold' : 'text-slate-500'
                            }`}
                          >
                            {showLabel ? formatShortDate(day.date) : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Panel Bawah: Top Pages & Recent Events */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Halaman */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-400" />
                  <span>Top 5 Halaman</span>
                </h3>

                {!summary || summary.top_pages.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-slate-800 rounded-xl">
                    Belum ada data halaman pada periode ini.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {summary.top_pages.map((page) => {
                      const widthPct = Math.round((page.impressions / maxPageImpressions) * 100);
                      const pageCtr =
                        page.impressions > 0
                          ? ((page.clicks / page.impressions) * 100).toFixed(1)
                          : '0.0';

                      return (
                        <div key={page.page_url} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-3 text-xs">
                            <span
                              className="font-mono text-slate-200 truncate"
                              title={page.page_url}
                            >
                              {page.page_url}
                            </span>
                            <span className="text-slate-400 shrink-0">
                              {page.impressions} impr • {page.clicks} klik ({pageCtr}%)
                            </span>
                          </div>
                          <div className="h-2 bg-slate-950 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full transition-all duration-300"
                              style={{ width: `${Math.max(widthPct, 2)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Log Event Terbaru */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  <span>10 Event Terbaru</span>
                </h3>

                {recentEvents.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-slate-800 rounded-xl">
                    Belum ada log aktivitas yang tercatat.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-800 max-h-72 overflow-y-auto pr-1">
                    {recentEvents.map((ev) => {
                      const badge = getEventBadgeStyle(ev.event_type);
                      return (
                        <div
                          key={ev.id}
                          className="py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0 flex items-center gap-2.5">
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-full border text-[11px] font-medium ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                            <span
                              className="font-mono text-slate-400 truncate"
                              title={ev.page_url}
                            >
                              {ev.page_url || '(Tanpa URL)'}
                            </span>
                          </div>
                          <span className="shrink-0 text-[11px] text-slate-500">
                            {formatEventTime(ev.created_at)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}