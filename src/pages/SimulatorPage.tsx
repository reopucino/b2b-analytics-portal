import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Globe,
  Key,
  MessageSquare,
  X,
  Send,
  CheckCircle2,
  AlertCircle,
  Activity,
  ArrowLeft,
} from 'lucide-react';
import type { WidgetConfig } from '../types/database';

interface EventLogItem {
  id: string;
  time: string;
  endpoint: string;
  status: number;
  detail: string;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

export function SimulatorPage() {
  const [apiKey, setApiKey] = useState('');
  const [simulatedDomain, setSimulatedDomain] = useState('localhost');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data widget yang dimuat dari server Edge Function
  const [projectName, setProjectName] = useState<string | null>(null);
  const [widgetConfig, setWidgetConfig] = useState<WidgetConfig | null>(null);
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [ctaClickedFeedback, setCtaClickedFeedback] = useState(false);

  // Log jaringan real-time untuk demonstrasi portofolio
  const [logs, setLogs] = useState<EventLogItem[]>([]);

  function appendLog(endpoint: string, status: number, detail: string) {
    setLogs((prev) => [
      {
        id: crypto.randomUUID(),
        time: new Date().toLocaleTimeString('id-ID'),
        endpoint,
        status,
        detail,
      },
      ...prev,
    ]);
  }

  async function sendTrackEvent(
    activeKey: string,
    activeDomain: string,
    eventType: 'widget_loaded' | 'widget_opened' | 'cta_clicked'
  ) {
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/track-event`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
          'x-api-key': activeKey,
          'x-simulated-domain': activeDomain,
        },
        body: JSON.stringify({
          event_type: eventType,
          page_url: `https://${activeDomain}/produk-unggulan`,
          metadata: {
            userAgent: navigator.userAgent,
            source: 'widget-simulator',
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        appendLog('POST /track-event', res.status, data.error || 'Gagal mencatat event');
        return;
      }

      appendLog('POST /track-event', res.status, `Event "${eventType}" tersimpan ke PostgreSQL`);
    } catch (err) {
      appendLog(
        'POST /track-event',
        0,
        err instanceof Error ? err.message : 'Network error'
      );
    }
  }

  async function handleInitWidget(e: FormEvent) {
    e.preventDefault();
    const cleanKey = apiKey.trim();
    const cleanDomain = simulatedDomain.trim() || 'localhost';

    if (!cleanKey) return;

    setLoading(true);
    setError(null);
    setWidgetConfig(null);
    setProjectName(null);
    setWidgetOpen(false);

    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/widget-init`, {
        method: 'GET',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
          'x-api-key': cleanKey,
          'x-simulated-domain': cleanDomain,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        const msg = data.error || 'Gagal memuat konfigurasi widget';
        setError(msg);
        appendLog('GET /widget-init', res.status, msg);
        return;
      }

      setProjectName(data.project_name);
      setWidgetConfig(data.widget_config as WidgetConfig);
      appendLog(
        'GET /widget-init',
        res.status,
        `Konfigurasi proyek "${data.project_name}" berhasil dimuat`
      );

      // Otomatis kirim event impression (widget_loaded)
      await sendTrackEvent(cleanKey, cleanDomain, 'widget_loaded');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan jaringan';
      setError(msg);
      appendLog('GET /widget-init', 0, msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleWidget() {
    const nextState = !widgetOpen;
    setWidgetOpen(nextState);

    if (nextState && apiKey.trim()) {
      await sendTrackEvent(
        apiKey.trim(),
        simulatedDomain.trim() || 'localhost',
        'widget_opened'
      );
    }
  }

  async function handleCtaClick() {
    if (!apiKey.trim()) return;
    setCtaClickedFeedback(true);
    setTimeout(() => setCtaClickedFeedback(false), 2000);

    await sendTrackEvent(
      apiKey.trim(),
      simulatedDomain.trim() || 'localhost',
      'cta_clicked'
    );
  }

  const isDarkWidget = widgetConfig?.theme === 'dark';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-20">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold">
              EXTERNAL CLIENT SANDBOX
            </span>
            <h1 className="text-base font-bold text-white">Widget Integration Simulator</h1>
          </div>

          <Link
            to="/dashboard"
            className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Portal</span>
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Panel Kontrol Kiri (5 kolom) */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleInitWidget}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-white">Simulasi Embed Script</h2>
              <p className="text-xs text-slate-400 mt-1">
                Tempel API Key proyekmu untuk menyimulasikan bagaimana website eksternal memanggil Edge Function Supabase.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                API Key (<code className="text-blue-400">x-api-key</code>)
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="pk_live_..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-4 py-2 text-sm font-mono text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Simulasi Domain Pengunjung
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={simulatedDomain}
                  onChange={(e) => setSimulatedDomain(e.target.value)}
                  placeholder="localhost atau tokoku.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Coba isi domain lain yang tidak terdaftar untuk menguji keamanan <code className="text-slate-400">allowed_domains</code>.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-lg transition cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>{loading ? 'Menghubungkan ke Edge Function...' : 'Muat Widget di Website'}</span>
            </button>
          </form>

          {/* Network & Event Log */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-blue-400" />
                <span>Edge Function Request Log</span>
              </h3>
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLogs([])}
                  className="text-xs text-slate-500 hover:text-slate-300 cursor-pointer"
                >
                  Bersihkan
                </button>
              )}
            </div>

            {logs.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-800 rounded-xl">
                Belum ada request API. Masukkan API Key di atas dan klik Muat Widget.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {logs.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-slate-200">
                        {item.endpoint}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[11px] ${
                          item.status >= 200 && item.status < 300
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-red-500/10 text-red-400'
                        }`}
                      >
                        {item.status || 'ERR'}
                      </span>
                    </div>
                    <p className="text-slate-400">{item.detail}</p>
                    <p className="text-[10px] text-slate-600">{item.time}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Simulasi Halaman Website Klien (7 kolom) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col min-h-[520px] relative">
          {/* Mock Browser Header */}
          <div className="bg-slate-800 px-4 py-2.5 flex items-center gap-2 border-b border-slate-700">
            <span className="w-3 h-3 rounded-full bg-red-400" />
            <span className="w-3 h-3 rounded-full bg-amber-400" />
            <span className="w-3 h-3 rounded-full bg-emerald-400" />
            <div className="ml-3 flex-1 bg-slate-950/80 text-slate-300 text-xs font-mono px-3 py-1 rounded-md truncate">
              https://{simulatedDomain || 'localhost'}/produk-unggulan
            </div>
          </div>

          {/* Konten Mock Website */}
          <div className="p-8 flex-1 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-800 relative">
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5 shadow-sm">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
                <div>
                  <p className="font-semibold">Widget Ditolak oleh Server</p>
                  <p className="text-xs mt-0.5">{error}</p>
                </div>
              </div>
            )}

            {projectName && widgetConfig && (
              <div className="mb-6 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 shadow-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Terhubung ke proyek <strong>{projectName}</strong>. Klik tombol widget di pojok bawah untuk mengirim event <code className="font-mono">widget_opened</code> & <code className="font-mono">cta_clicked</code>!
                </span>
              </div>
            )}

            <div className="max-w-md space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Contoh Website Klien
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Solusi Cloud Modern untuk Bisnis Berkembang
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Halaman ini menyimulasikan situs web milik pelangganmu yang menyematkan skrip widget B2B. Seluruh tampilan dan warna widget di pojok layar dimuat secara dinamis dari database PostgreSQL melalui Edge Function.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="h-24 rounded-xl bg-white/80 border border-slate-300/60 p-3">
                  <div className="w-8 h-2 bg-slate-300 rounded mb-2" />
                  <div className="w-20 h-2 bg-slate-200 rounded" />
                </div>
                <div className="h-24 rounded-xl bg-white/80 border border-slate-300/60 p-3">
                  <div className="w-8 h-2 bg-slate-300 rounded mb-2" />
                  <div className="w-20 h-2 bg-slate-200 rounded" />
                </div>
              </div>
            </div>

            {/* Widget Aktif dari Edge Function */}
            {widgetConfig && (
              <div
                className={`absolute bottom-5 flex flex-col gap-3 z-10 ${
                  widgetConfig.position === 'bottom-left'
                    ? 'left-5 items-start'
                    : 'right-5 items-end'
                }`}
              >
                {widgetOpen && (
                  <div
                    className={`w-72 rounded-2xl shadow-2xl border overflow-hidden ${
                      isDarkWidget
                        ? 'bg-slate-900 border-slate-700 text-slate-100'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    <div
                      className="px-4 py-3 text-white font-semibold text-sm flex items-center justify-between"
                      style={{ backgroundColor: widgetConfig.accentColor }}
                    >
                      <span className="truncate">{widgetConfig.title}</span>
                      <button
                        type="button"
                        onClick={handleToggleWidget}
                        className="opacity-80 hover:opacity-100 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-4 space-y-3">
                      <p
                        className={`text-xs leading-relaxed ${
                          isDarkWidget ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        Halo! Ada yang bisa tim kami bantu terkait layanan hari ini?
                      </p>

                      <button
                        type="button"
                        onClick={handleCtaClick}
                        className="w-full py-2.5 px-3 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-1.5 shadow-sm transition-opacity hover:opacity-90 cursor-pointer"
                        style={{ backgroundColor: widgetConfig.accentColor }}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {ctaClickedFeedback ? 'Terkirim! (+1 Click)' : 'Mulai Percakapan'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleToggleWidget}
                  className="w-13 h-13 rounded-full text-white shadow-xl flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
                  style={{ backgroundColor: widgetConfig.accentColor }}
                  title="Buka / Tutup Widget"
                >
                  {widgetOpen ? (
                    <X className="w-5 h-5" />
                  ) : (
                    <MessageSquare className="w-5 h-5" />
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}