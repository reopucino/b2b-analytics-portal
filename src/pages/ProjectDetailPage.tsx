import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Key,
  Copy,
  Check,
  Ban,
  MessageSquare,
  X,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { getProjectById, updateProject } from '../features/projects/projectService';
import { getApiKeys, createApiKey, revokeApiKey } from '../features/projects/apiKeyService';
import type { ApiKey, Project, WidgetConfig } from '../types/database';

const PRESET_COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444'];

export function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // State form konfigurasi proyek & widget
  const [name, setName] = useState('');
  const [domainsInput, setDomainsInput] = useState('');
  const [widgetConfig, setWidgetConfig] = useState<WidgetConfig>({
    theme: 'dark',
    accentColor: '#3b82f6',
    position: 'bottom-right',
    title: 'Butuh Bantuan?',
  });
  const [saving, setSaving] = useState(false);

  // State interaksi Live Preview
  const [previewOpen, setPreviewOpen] = useState(true);

  // State API Keys
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [keyLabel, setKeyLabel] = useState('');
  const [generatingKey, setGeneratingKey] = useState(false);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    loadProjectData(projectId);
  }, [projectId]);

  async function loadProjectData(id: string) {
    try {
      setLoading(true);
      setError(null);
      const [projectData, keysData] = await Promise.all([
        getProjectById(id),
        getApiKeys(id),
      ]);

      setProject(projectData);
      setName(projectData.name);
      setDomainsInput(projectData.allowed_domains.join(', '));
      setWidgetConfig(projectData.widget_config);
      setApiKeys(keysData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail proyek');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveConfig(e: FormEvent) {
    e.preventDefault();
    if (!project) return;

    setError(null);
    setSaveSuccess(false);
    setSaving(true);

    const parsedDomains = domainsInput
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter((d) => d.length > 0);

    try {
      const updated = await updateProject(project.id, {
        name: name.trim(),
        allowed_domains: parsedDomains,
        widget_config: widgetConfig,
      });
      setProject(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi');
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateKey(e: FormEvent) {
    e.preventDefault();
    if (!project || !keyLabel.trim()) return;

    setError(null);
    setGeneratingKey(true);
    setNewlyCreatedKey(null);
    setCopiedKey(false);

    try {
      const { apiKey, rawApiKey } = await createApiKey(project.id, keyLabel);
      setApiKeys((prev) => [apiKey, ...prev]);
      setNewlyCreatedKey(rawApiKey);
      setKeyLabel('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat API Key');
    } finally {
      setGeneratingKey(false);
    }
  }

  async function handleCopyRawKey() {
    if (!newlyCreatedKey) return;
    await navigator.clipboard.writeText(newlyCreatedKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2500);
  }

  async function handleRevokeKey(key: ApiKey) {
    const confirmed = window.confirm(
      `Cabut akses API Key "${key.label}" (${key.key_prefix}...)? Widget yang memakai kunci ini akan langsung berhenti bekerja.`
    );
    if (!confirmed) return;

    try {
      const updated = await revokeApiKey(key.id);
      setApiKeys((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencabut API Key');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center text-sm">
        Memuat pengaturan proyek...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 p-8">
        <div className="max-w-3xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <p className="text-red-400 text-sm mb-4">
            {error || 'Proyek tidak ditemukan atau kamu tidak memiliki akses.'}
          </p>
          <Link to="/dashboard" className="text-sm text-blue-400 hover:underline">
            ← Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isDarkWidget = widgetConfig.theme === 'dark';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>
            <span className="text-slate-700">/</span>
            <div>
              <h1 className="text-base font-bold text-white">{project.name}</h1>
              <p className="text-xs text-slate-500 font-mono">{project.id}</p>
            </div>
          </div>

          {/* === PERUBAHAN LANGKAH 7B MULAI DI SINI === */}
          <div className="flex items-center gap-3">
            <Link
              to="/simulator"
              target="_blank"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-blue-400 transition"
            >
              Uji di Simulator ↗
            </Link>

            <Link
              to={`/dashboard/projects/${project.id}/analytics`}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-emerald-400 transition"
            >
              Lihat Analitik
            </Link>

            <span
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                project.is_active
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              {project.is_active ? 'Proyek Aktif' : 'Proyek Nonaktif'}
            </span>
          </div>
          {/* === PERUBAHAN LANGKAH 7B SELESAI === */}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-8 space-y-10">
        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
            {error}
          </div>
        )}

        {/* BAGIAN 1: KUSTOMISASI WIDGET & LIVE PREVIEW */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Pengaturan (Kiri - 7 kolom) */}
          <form
            onSubmit={handleSaveConfig}
            className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Konfigurasi Widget</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Atur tampilan dan domain yang diizinkan untuk memuat widget ini.
                </p>
              </div>
              {saveSuccess && (
                <span className="text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
                  Tersimpan!
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Nama Proyek
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Judul Header Widget
                </label>
                <input
                  type="text"
                  required
                  value={widgetConfig.title}
                  onChange={(e) =>
                    setWidgetConfig((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Butuh Bantuan?"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Allowed Domains (pisahkan dengan koma)
              </label>
              <input
                type="text"
                value={domainsInput}
                onChange={(e) => setDomainsInput(e.target.value)}
                placeholder="localhost, tokoku.com, app.tokoku.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Pilihan Tema */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Tema Widget
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['dark', 'light'] as const).map((themeOption) => (
                    <button
                      key={themeOption}
                      type="button"
                      onClick={() =>
                        setWidgetConfig((prev) => ({ ...prev, theme: themeOption }))
                      }
                      className={`py-2 px-3 rounded-lg text-sm font-medium border transition cursor-pointer capitalize ${
                        widgetConfig.theme === themeOption
                          ? 'bg-blue-600/15 border-blue-500 text-blue-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {themeOption === 'dark' ? 'Dark Mode' : 'Light Mode'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pilihan Posisi */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Posisi di Layar
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { value: 'bottom-left', label: 'Kiri Bawah' },
                      { value: 'bottom-right', label: 'Kanan Bawah' },
                    ] as const
                  ).map((pos) => (
                    <button
                      key={pos.value}
                      type="button"
                      onClick={() =>
                        setWidgetConfig((prev) => ({ ...prev, position: pos.value }))
                      }
                      className={`py-2 px-3 rounded-lg text-sm font-medium border transition cursor-pointer ${
                        widgetConfig.position === pos.value
                          ? 'bg-blue-600/15 border-blue-500 text-blue-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Warna Aksen */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Warna Aksen Utama
              </label>
              <div className="flex items-center gap-3 flex-wrap">
                <input
                  type="color"
                  value={widgetConfig.accentColor}
                  onChange={(e) =>
                    setWidgetConfig((prev) => ({ ...prev, accentColor: e.target.value }))
                  }
                  className="w-10 h-10 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer p-1"
                />
                <div className="flex items-center gap-2">
                  {PRESET_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        setWidgetConfig((prev) => ({ ...prev, accentColor: hex }))
                      }
                      className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
                        widgetConfig.accentColor.toLowerCase() === hex
                          ? 'border-white scale-110'
                          : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
                <span className="text-xs font-mono text-slate-400 uppercase">
                  {widgetConfig.accentColor}
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Konfigurasi'}</span>
              </button>
            </div>
          </form>

          {/* Live Preview Canvas (Kanan - 5 kolom) */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-400">
                <Sparkles className="w-3.5 h-3.5" />
                Live Widget Preview
              </span>
              <span className="text-xs text-slate-500">Klik tombol bulat untuk uji buka/tutup</span>
            </div>

            {/* Simulasi Browser Website Klien */}
            <div className="relative h-[380px] rounded-xl border border-slate-800 bg-gradient-to-br from-slate-200 to-slate-300 overflow-hidden flex flex-col">
              {/* Mock Browser Top Bar */}
              <div className="bg-slate-800 px-3 py-2 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <div className="ml-2 flex-1 bg-slate-900/80 text-slate-400 text-[11px] font-mono px-2.5 py-0.5 rounded truncate">
                  https://{domainsInput.split(',')[0]?.trim() || 'website-klien.com'}
                </div>
              </div>

              {/* Mock Konten Website Klien */}
              <div className="p-5 space-y-3 opacity-40 pointer-events-none">
                <div className="h-5 w-1/2 bg-slate-400 rounded" />
                <div className="h-3 w-4/5 bg-slate-400 rounded" />
                <div className="h-3 w-3/5 bg-slate-400 rounded" />
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="h-20 bg-slate-400 rounded-lg" />
                  <div className="h-20 bg-slate-400 rounded-lg" />
                </div>
              </div>

              {/* Floating Widget Container */}
              <div
                className={`absolute bottom-4 flex flex-col gap-2.5 ${
                  widgetConfig.position === 'bottom-left'
                    ? 'left-4 items-start'
                    : 'right-4 items-end'
                }`}
              >
                {/* Popup Card Widget */}
                {previewOpen && (
                  <div
                    className={`w-64 rounded-2xl shadow-2xl border overflow-hidden transition-all ${
                      isDarkWidget
                        ? 'bg-slate-900 border-slate-700 text-slate-100'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    <div
                      className="px-4 py-3 text-white font-semibold text-sm flex items-center justify-between"
                      style={{ backgroundColor: widgetConfig.accentColor }}
                    >
                      <span className="truncate">{widgetConfig.title || 'Butuh Bantuan?'}</span>
                      <button
                        type="button"
                        onClick={() => setPreviewOpen(false)}
                        className="opacity-80 hover:opacity-100 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-3.5 space-y-3">
                      <p
                        className={`text-xs leading-relaxed ${
                          isDarkWidget ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        Halo! Ada yang bisa tim kami bantu terkait layanan hari ini?
                      </p>

                      <button
                        type="button"
                        className="w-full py-2 px-3 rounded-lg text-xs font-medium text-white flex items-center justify-center gap-1.5 shadow-sm"
                        style={{ backgroundColor: widgetConfig.accentColor }}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Mulai Percakapan</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Floating Launcher Button */}
                <button
                  type="button"
                  onClick={() => setPreviewOpen((prev) => !prev)}
                  className="w-12 h-12 rounded-full text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
                  style={{ backgroundColor: widgetConfig.accentColor }}
                  title="Buka / Tutup Pratinjau Widget"
                >
                  {previewOpen ? (
                    <X className="w-5 h-5" />
                  ) : (
                    <MessageSquare className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* BAGIAN 2: MANAJEMEN API KEYS */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Key className="w-5 h-5 text-blue-400" />
              <span>API Keys Proyek</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Gunakan API Key ini pada header <code className="text-slate-300">x-api-key</code> saat menyematkan widget di website klien.
            </p>
          </div>

          {/* Form Generate Key Baru */}
          <form onSubmit={handleGenerateKey} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              required
              value={keyLabel}
              onChange={(e) => setKeyLabel(e.target.value)}
              placeholder="Label kunci (misal: Production Website / Staging)"
              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={generatingKey}
              className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition cursor-pointer shrink-0"
            >
              <Key className="w-4 h-4" />
              <span>{generatingKey ? 'Membuat...' : 'Generate API Key'}</span>
            </button>
          </form>

          {/* Kotak Tampil Sekali untuk Raw API Key Baru */}
          {newlyCreatedKey && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
              <div className="flex items-start gap-2.5 text-emerald-300 text-xs">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  <strong>Salin API Key ini sekarang!</strong> Demi keamanan, server hanya menyimpan versi terenkripsi (SHA-256) dan tidak akan menampilkan kunci asli ini lagi setelah kamu meninggalkan halaman ini.
                </p>
              </div>

              <div className="flex items-center gap-2 bg-slate-950 border border-emerald-500/30 rounded-lg px-3.5 py-2.5">
                <code className="text-sm font-mono text-emerald-400 flex-1 break-all">
                  {newlyCreatedKey}
                </code>
                <button
                  type="button"
                  onClick={handleCopyRawKey}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition cursor-pointer shrink-0"
                >
                  {copiedKey ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Tabel Daftar API Keys */}
          {apiKeys.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-slate-800 rounded-xl text-sm text-slate-500">
              Belum ada API Key untuk proyek ini. Buat satu kunci di atas untuk mulai menguji widget.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <th className="py-3 px-4">Label</th>
                    <th className="py-3 px-4">Prefix Kunci</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Dibuat</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-sm">
                  {apiKeys.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-800/30">
                      <td className="py-3.5 px-4 font-medium text-white">{item.label}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-300">
                        {item.key_prefix}••••••••••••••••
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            item.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-red-500/10 text-red-400 border border-red-500/20'
                          }`}
                        >
                          {item.status === 'active' ? 'Active' : 'Revoked'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-400">
                        {new Date(item.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {item.status === 'active' ? (
                          <button
                            type="button"
                            onClick={() => handleRevokeKey(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-xs text-slate-300 hover:text-red-400 transition cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Revoke</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-600">Dicabut</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}