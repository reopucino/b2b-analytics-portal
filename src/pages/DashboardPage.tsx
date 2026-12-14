import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  FolderKanban,
  Globe,
  Trash2,
  Power,
  LogOut,
  Sliders,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} from '../features/projects/projectService';
import type { Project } from '../types/database';

export function DashboardPage() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  

  // State untuk form tambah proyek baru
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [domainsInput, setDomainsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    try {
      setLoading(true);
      const data = await getProjects();
      setProjects(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar proyek');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateProject(e: FormEvent) {
    e.preventDefault();
    if (!user) return;

    setError(null);
    setSubmitting(true);

    // Ubah teks "domain1.com, domain2.com" menjadi array bersih ['domain1.com', 'domain2.com']
    const parsedDomains = domainsInput
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter((d) => d.length > 0);

    try {
      const newProject = await createProject(user.id, projectName, parsedDomains);
      setProjects((prev) => [newProject, ...prev]);
      setProjectName('');
      setDomainsInput('');
      setShowCreateForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat proyek baru');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(project: Project) {
    try {
      const updated = await updateProject(project.id, {
        is_active: !project.is_active,
      });
      setProjects((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status proyek');
    }
  }

  async function handleDeleteProject(project: Project) {
    const confirmed = window.confirm(
      `Hapus proyek "${project.name}"? Semua API Key dan data analitik di dalamnya akan ikut terhapus permanen.`
    );
    if (!confirmed) return;

    try {
      await deleteProject(project.id);
      setProjects((prev) => prev.filter((item) => item.id !== project.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus proyek');
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              B2B Client Portal
            </span>
            <h1 className="text-lg font-bold text-white">
              {profile?.company_name || 'Workspace Perusahaan'}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-400 hidden sm:inline">
              {profile?.full_name || user?.email}
            </span>
            <button
              onClick={signOut}
              className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm rounded-lg transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white">Proyek & Widget</h2>
            <p className="text-sm text-slate-400 mt-1">
              Kelola proyek integrasi widget, domain yang diizinkan, dan API Key.
            </p>
          </div>

          <button
            onClick={() => setShowCreateForm((prev) => !prev)}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreateForm ? 'Tutup Form' : 'Proyek Baru'}</span>
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
            {error}
          </div>
        )}

        {/* Form Buat Proyek Baru */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateProject}
            className="mb-8 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-white">Tambah Proyek Baru</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Nama Proyek / Website
                </label>
                <input
                  type="text"
                  required
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Misal: Toko Online Utama"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Allowed Domains (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={domainsInput}
                  onChange={(e) => setDomainsInput(e.target.value)}
                  placeholder="Misal: tokoku.com, app.tokoku.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 text-sm text-slate-400 hover:text-white transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg transition cursor-pointer"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Proyek'}
              </button>
            </div>
          </form>
        )}

        {/* Daftar Proyek */}
        {loading ? (
          <div className="text-center py-16 text-slate-400 text-sm">
            Memuat daftar proyek...
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-12 text-center">
            <FolderKanban className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-medium text-slate-200">Belum ada proyek</h3>
            <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
              Klik tombol <strong>Proyek Baru</strong> di kanan atas untuk membuat konfigurasi widget pertama perusahaanmu.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {projects.map((project) => (
              <div
                key={project.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        {project.name}
                      </h3>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        ID: {project.id}
                      </p>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        project.is_active
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                    >
                      {project.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>

                  {/* Allowed Domains */}
                  <div className="mt-4 flex items-center gap-2 flex-wrap">
                    <Globe className="w-4 h-4 text-slate-500 shrink-0" />
                    {project.allowed_domains.length > 0 ? (
                      project.allowed_domains.map((domain) => (
                        <span
                          key={domain}
                          className="text-xs bg-slate-950 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-md"
                        >
                          {domain}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">
                        Semua domain diizinkan
                      </span>
                    )}
                  </div>

                  {/* Ringkasan Konfigurasi Widget */}
                  <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full inline-block border border-white/20"
                        style={{ backgroundColor: project.widget_config.accentColor }}
                      />
                      Warna Aksen
                    </span>
                    <span>Tema: {project.widget_config.theme}</span>
                    <span>Posisi: {project.widget_config.position}</span>
                  </div>
                </div>

                {/* Tombol Aksi */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => navigate(`/dashboard/projects/${project.id}`)}
                      className="flex items-center gap-2 text-sm font-medium text-blue-400 hover:text-blue-300 transition cursor-pointer"
                    >
                      <Sliders className="w-4 h-4" />
                      <span>Atur Widget</span>
                    </button>

                    <button
                      onClick={() => navigate(`/dashboard/projects/${project.id}/analytics`)}
                      className="flex items-center gap-2 text-sm font-medium text-emerald-400 hover:text-emerald-300 transition cursor-pointer"
                    >
                      <BarChart3 className="w-4 h-4" />
                      <span>Analitik</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleActive(project)}
                      title={project.is_active ? 'Nonaktifkan Proyek' : 'Aktifkan Proyek'}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                    >
                      <Power className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDeleteProject(project)}
                      title="Hapus Proyek"
                      className="p-2 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-400 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}