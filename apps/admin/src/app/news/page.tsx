"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Newspaper,
  Plus,
  Search,
  CheckCircle2,
  Edit,
  Trash2,
  MapPin,
  Image as ImageIcon,
  X,
} from "lucide-react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { QuietSurface } from "@esport-sumbar/ui";
import { REGIONS_DETAIL } from "@esport-sumbar/contracts";
import { saveArticleAction, deleteArticleAction, getArticlesAction } from "@/app/actions/news";
import { uploadNewsCoverAdminAction } from "@/app/actions/modules";
import { getAdminCache, setAdminCache, invalidateAdminCache } from "@/lib/cache/client-cache";

interface NewsRegionOption {
  id: string;
  name: string;
  code: string;
}

interface NewsItemWithStats {
  id: string;
  slug: string;
  title: string;
  category: string;
  regionId: string | null;
  region: string;
  excerpt: string;
  content: string;
  status: "published" | "draft" | "archived";
  date: string;
  imageUrl: string;
}

const DEFAULT_REGIONS: NewsRegionOption[] = REGIONS_DETAIL.map((r) => ({
  id: r.id,
  name: r.name,
  code: r.code,
}));

export default function AdminNewsPage() {
  const [articles, setArticles] = useState<NewsItemWithStats[]>([]);
  const [regions, setRegions] = useState<NewsRegionOption[]>(DEFAULT_REGIONS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Editor Modal State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState<string>("Prestasi & Atlet");
  const [editRegionId, setEditRegionId] = useState<string>("");
  const [editSummary, setEditSummary] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editStatus, setEditStatus] = useState<"published" | "draft" | "archived">("published");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [isUploadingCover, setIsUploadingCover] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingCover(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await uploadNewsCoverAdminAction(fd);
    setIsUploadingCover(false);
    e.target.value = "";
    if (res.success && res.url) {
      setEditImageUrl(res.url);
      showToast("Gambar sampul berhasil diunggah ke Supabase Storage.");
    } else {
      showToast(res.error || "Gagal mengunggah gambar sampul.");
    }
  };

  const loadArticles = useCallback(async (force = false) => {
    const cacheKey = "admin:news:list";
    const cached = !force
      ? getAdminCache<{ articles: NewsItemWithStats[]; regions: NewsRegionOption[] }>(cacheKey)
      : null;
    if (cached) {
      setArticles(cached.articles);
      if (cached.regions.length > 0) setRegions(cached.regions);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }

    try {
      const res = await getArticlesAction();
      if (res.success && Array.isArray(res.articles)) {
        const nextRegions =
          Array.isArray(res.regions) && res.regions.length > 0
            ? (res.regions as NewsRegionOption[])
            : DEFAULT_REGIONS;
        setRegions(nextRegions);
        const mapped = res.articles.map((a: any) => ({
          id: a.id,
          slug: a.slug,
          title: a.title,
          category: a.category,
          regionId: a.region_id || null,
          region: a.regions?.name || "Sumatera Barat",
          excerpt: a.summary || (a.content ? a.content.slice(0, 150) + "..." : ""),
          content: a.content || "",
          date: new Date(a.published_at || a.created_at || Date.now()).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          imageUrl: a.cover_image_url || "",
          status:
            a.status === "draft" || a.status === "archived" || a.status === "published"
              ? a.status
              : "published",
        }));
        setArticles(mapped);
        setAdminCache(cacheKey, { articles: mapped, regions: nextRegions });
      } else if (!cached) {
        setArticles([]);
      }
    } catch {
      if (!cached) setArticles([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArticles(false);
  }, [loadArticles]);

  const handleOpenCreateModal = () => {
    setEditingArticleId(null);
    setEditTitle("");
    setEditCategory("Prestasi & Atlet");
    setEditRegionId("");
    setEditSummary("");
    setEditContent("");
    setEditStatus("published");
    setEditImageUrl("");
    setIsEditorOpen(true);
  };

  const handleOpenEditModal = (article: NewsItemWithStats) => {
    setEditingArticleId(article.id);
    setEditTitle(article.title);
    setEditCategory(article.category);
    setEditRegionId(article.regionId || "");
    setEditSummary(article.excerpt);
    setEditContent(article.content);
    setEditStatus(article.status);
    setEditImageUrl(article.imageUrl || "");
    setIsEditorOpen(true);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim() || !editContent.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await saveArticleAction({
        id: editingArticleId || undefined,
        title: editTitle,
        category: editCategory,
        regionId: editRegionId || null,
        summary: editSummary,
        content: editContent,
        status: editStatus,
        coverImageUrl: editImageUrl,
      });

      if (res.success) {
        showToast(
          editingArticleId
            ? "Perubahan artikel berhasil disimpan ke database."
            : "Artikel baru berhasil disimpan."
        );
        setIsEditorOpen(false);
        invalidateAdminCache("admin:news:");
        invalidateAdminCache("admin:dashboard:");
        await loadArticles(true);
      } else {
        showToast(`Gagal: ${res.error}`);
      }
    } catch (err: any) {
      showToast(`Terjadi kesalahan: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteArticle = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus artikel ini dari database?")) return;
    try {
      const res = await deleteArticleAction(id);
      if (res.success) {
        showToast("Artikel telah dihapus dari database.");
        invalidateAdminCache("admin:news:");
        invalidateAdminCache("admin:dashboard:");
        await loadArticles(true);
      } else {
        showToast(`Gagal menghapus: ${res.error}`);
      }
    } catch (err: any) {
      showToast(`Gagal: ${err.message}`);
    }
  };

  const filteredArticles = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return articles.filter((a) => {
      const matchesSearch =
        a.title.toLowerCase().includes(q) ||
        a.region.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q);

      const matchesCategory = filterCategory === "all" || a.category === filterCategory;
      const matchesStatus = filterStatus === "all" || a.status === filterStatus;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [articles, searchQuery, filterCategory, filterStatus]);

  const statusBadgeClass = (status: NewsItemWithStats["status"]) => {
    if (status === "published") return "text-emerald-400 font-bold";
    if (status === "archived") return "text-slate-400 font-bold";
    return "text-amber-400 font-bold";
  };

  const statusLabel = (status: NewsItemWithStats["status"]) => {
    if (status === "published") return "TAYANG";
    if (status === "archived") return "ARSIP";
    return "DRAF";
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-6 md:p-10 flex flex-col gap-6 overflow-y-auto">
        {toastMessage && (
          <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1A1E28] border border-[#22C55E] text-white text-xs font-heading font-medium shadow-2xl">
            <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
            <span>{toastMessage}</span>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-heading font-black uppercase text-white tracking-tight flex items-center gap-2.5">
                <Newspaper className="w-7 h-7 text-purple-400" />
                <span>CMS Berita &amp; Warta</span>
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-xs font-mono font-bold text-purple-300">
                {articles.length} Artikel
              </span>
            </div>
            <p className="text-xs sm:text-sm text-white/60 mt-1 max-w-2xl leading-relaxed">
              Kelola publikasi warta ekosistem esport Sumatera Barat: agenda turnamen, liputan komunitas, dan sorotan profil atlet.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="btn-brand-primary px-4 py-2.5 rounded-xl text-xs font-heading font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#FF1752]/20 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tulis Artikel Baru</span>
          </button>
        </div>

        {/* SEARCH & FILTERS */}
        <QuietSurface radius="2xl" elevation="raised" className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul berita atau wilayah..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#FF1752]/60"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              aria-label="Filter Kategori Berita"
              className="px-3 py-2 rounded-xl bg-[#1C1F29] border border-white/10 text-xs text-white focus:outline-none"
            >
              <option value="all">Semua Kategori</option>
              <option value="Agenda Platform">Agenda Platform</option>
              <option value="Turnamen Daerah">Turnamen Daerah</option>
              <option value="Prestasi & Atlet">Prestasi &amp; Atlet</option>
              <option value="Komunitas & Klub">Komunitas &amp; Klub</option>
              <option value="Ekosistem & Verifikasi">Ekosistem &amp; Verifikasi</option>
            </select>

            <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
              {[
                { key: "all", label: "Semua" },
                { key: "published", label: "Tayang" },
                { key: "draft", label: "Draf" },
                { key: "archived", label: "Arsip" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterStatus(tab.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    filterStatus === tab.key
                      ? "bg-[#D91147] text-white"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </QuietSurface>

        {/* ARTICLES GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {isLoading ? (
            <div className="col-span-full p-12 text-center text-white/40 text-xs font-mono animate-pulse">
              Memuat data artikel...
            </div>
          ) : filteredArticles.length === 0 ? (
            <QuietSurface radius="2xl" elevation="raised" className="col-span-full p-12 text-center text-white/40 text-xs">
              Tidak ada artikel yang sesuai kriteria.
            </QuietSurface>
          ) : (
            filteredArticles.map((article) => (
              <QuietSurface
                key={article.id}
                radius="2xl"
                elevation="raised"
                className="p-5 hover:border-white/20 transition-all flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-2.5">
                  {article.imageUrl ? (
                    <div className="w-full h-36 rounded-xl overflow-hidden border border-white/10 bg-black/40">
                      <img
                        src={article.imageUrl}
                        alt={article.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-full h-24 rounded-xl border border-dashed border-white/10 bg-white/[0.02] flex items-center justify-center gap-2 text-[11px] text-white/35">
                      <ImageIcon className="w-4 h-4" />
                      <span>Tanpa gambar sampul</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[10px] font-mono text-white/40">
                    <span className="px-2 py-0.5 rounded bg-white/10 text-white/75 uppercase">
                      {article.category}
                    </span>
                    <span className={statusBadgeClass(article.status)}>
                      {statusLabel(article.status)}
                    </span>
                  </div>

                  <h3 className="font-heading font-black text-base text-white line-clamp-2">
                    {article.title}
                  </h3>

                  <p className="text-xs text-white/60 line-clamp-3 leading-relaxed">
                    {article.excerpt}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                  <span className="text-[11px] font-mono text-white/50 flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-[#D8A93A]" />
                    <span>
                      {article.date} · {article.region}
                    </span>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(article)}
                      className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 text-white/75 hover:text-white cursor-pointer"
                      title="Edit Artikel"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteArticle(article.id)}
                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                      title="Hapus Artikel"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </QuietSurface>
            ))
          )}
        </div>
      </main>

      {/* CREATE / EDIT MODAL */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-2xl bg-[#0A0D15] border border-white/15 rounded-3xl overflow-hidden shadow-2xl p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-heading font-bold text-lg text-white">
                {editingArticleId ? "Edit Artikel" : "Tulis Artikel Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                aria-label="Tutup editor artikel"
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveArticle} className="flex flex-col gap-4 text-xs">
              <div className="flex flex-col gap-1.5">
                <label className="font-mono uppercase text-white/70">Judul Artikel</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Judul berita..."
                  className="p-3 rounded-xl bg-black/40 border border-white/15 text-white focus:outline-none focus:border-[#FF1752]/60"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="font-mono uppercase text-white/70">Kategori</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="p-3 rounded-xl bg-[#1C1F29] border border-white/15 text-white focus:outline-none"
                  >
                    <option value="Agenda Platform">Agenda Platform</option>
                    <option value="Turnamen Daerah">Turnamen Daerah</option>
                    <option value="Prestasi & Atlet">Prestasi &amp; Atlet</option>
                    <option value="Komunitas & Klub">Komunitas &amp; Klub</option>
                    <option value="Ekosistem & Verifikasi">Ekosistem &amp; Verifikasi</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-mono uppercase text-white/70">Wilayah Sumatera Barat</label>
                  <select
                    value={editRegionId}
                    onChange={(e) => setEditRegionId(e.target.value)}
                    className="p-3 rounded-xl bg-[#1C1F29] border border-white/15 text-white focus:outline-none"
                  >
                    <option value="">Sumatera Barat (Semua Wilayah)</option>
                    {regions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-mono uppercase text-white/70">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as "published" | "draft" | "archived")}
                    className="p-3 rounded-xl bg-[#1C1F29] border border-white/15 text-white focus:outline-none"
                  >
                    <option value="published">Tayang (Published)</option>
                    <option value="draft">Draf (Draft)</option>
                    <option value="archived">Diarsipkan (Archived)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono uppercase text-white/70">
                  Gambar Sampul (JPEG/PNG/WebP Maks. 4 MB)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={editImageUrl}
                    onChange={(e) => setEditImageUrl(e.target.value)}
                    placeholder="Kosongkan atau unggah foto ke Supabase Storage"
                    className="flex-1 p-3 rounded-xl bg-black/40 border border-white/15 text-white focus:outline-none"
                  />
                  <label className="px-4 py-2.5 rounded-xl bg-[#1C1F29] hover:bg-[#252936] border border-white/[0.09] text-white font-semibold cursor-pointer inline-flex items-center justify-center whitespace-nowrap">
                    {isUploadingCover ? "Mengunggah..." : "Unggah Foto"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleCoverUpload}
                      disabled={isUploadingCover}
                      className="hidden"
                    />
                  </label>
                </div>
                {editImageUrl && (
                  <div className="mt-2 relative w-full h-36 rounded-xl overflow-hidden border border-white/15 bg-black/50">
                    <img
                      src={editImageUrl}
                      alt="Pratinjau sampul artikel"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setEditImageUrl("")}
                      className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-black/70 text-[11px] text-white hover:bg-black cursor-pointer"
                    >
                      Hapus Sampul
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono uppercase text-white/70">Ringkasan (Excerpt)</label>
                <textarea
                  rows={2}
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  placeholder="Ringkasan singkat untuk kartu berita..."
                  className="p-3 rounded-xl bg-black/40 border border-white/15 text-white focus:outline-none resize-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono uppercase text-white/70">Isi Konten Lengkap</label>
                <textarea
                  rows={6}
                  required
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  placeholder="Tuliskan isi berita lengkap di sini..."
                  className="p-3 rounded-xl bg-black/40 border border-white/15 text-white focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/[0.06] text-white/70 hover:text-white cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploadingCover}
                  className="btn-brand-primary px-5 py-2 rounded-xl font-heading font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? "Menyimpan..." : "Simpan Artikel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
