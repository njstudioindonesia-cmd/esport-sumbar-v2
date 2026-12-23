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
  Film,
  Camera,
  FileText,
  Link2,
  Loader2,
  ExternalLink,
  AlertCircle,
  Play,
} from "lucide-react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { QuietSurface } from "@esport-sumbar/ui";
import { REGIONS_DETAIL } from "@esport-sumbar/contracts";
import {
  parseSocialNewsUrl,
  buildYouTubeEmbedUrl,
  buildInstagramEmbedUrl,
  isValidNewsMediaType,
  type NewsMediaType,
  type NewsEmbedMeta,
} from "@esport-sumbar/domain";
import {
  saveArticleAction,
  deleteArticleAction,
  getArticlesAction,
  fetchSocialNewsPreviewAction,
} from "@/app/actions/news";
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
  mediaType: NewsMediaType;
  externalMediaUrl: string;
  embedId: string;
  embedMeta: NewsEmbedMeta | null;
}

const DEFAULT_REGIONS: NewsRegionOption[] = REGIONS_DETAIL.map((r) => ({
  id: r.id,
  name: r.name,
  code: r.code,
}));

const MEDIA_MODE_OPTIONS: Array<{
  id: NewsMediaType;
  label: string;
  hint: string;
}> = [
  {
    id: "article",
    label: "Artikel Editorial",
    hint: "Tulis laporan lengkap & foto sampul",
  },
  {
    id: "instagram",
    label: "Postingan Instagram",
    hint: "Cukup Tempel Link Post / Reel",
  },
  {
    id: "youtube",
    label: "Video YouTube",
    hint: "Putar Langsung di Web (0 byte Storage)",
  },
];

function mediaTypeBadgeInfo(
  mediaType: NewsMediaType,
  embedMeta?: NewsEmbedMeta | null
): { label: string; className: string } {
  if (mediaType === "youtube") {
    const label =
      embedMeta?.kind === "shorts" || embedMeta?.aspectRatio === "9:16"
        ? "YOUTUBE SHORTS"
        : "YOUTUBE";
    return {
      label,
      className: "bg-[#D91147]/20 border border-[#D91147]/45 text-[#FF6B8E]",
    };
  }
  if (mediaType === "instagram") {
    const label = embedMeta?.kind === "reel" ? "IG REEL" : "INSTAGRAM";
    return {
      label,
      className: "bg-[#D8A93A]/15 border border-[#D8A93A]/45 text-[#F6D776]",
    };
  }
  return {
    label: "ARTIKEL",
    className: "bg-white/10 border border-white/15 text-white/80",
  };
}

export default function AdminNewsPage() {
  const [articles, setArticles] = useState<NewsItemWithStats[]>([]);
  const [regions, setRegions] = useState<NewsRegionOption[]>(DEFAULT_REGIONS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterMediaType, setFilterMediaType] = useState<"all" | NewsMediaType>("all");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Editor Modal State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [editMediaType, setEditMediaType] = useState<NewsMediaType>("article");
  const [editExternalMediaUrl, setEditExternalMediaUrl] = useState("");
  const [editEmbedId, setEditEmbedId] = useState("");
  const [editEmbedMeta, setEditEmbedMeta] = useState<NewsEmbedMeta | null>(null);
  const [isFetchingPreview, setIsFetchingPreview] = useState(false);
  const [previewFeedback, setPreviewFeedback] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);
  const [isPreviewPlayingYt, setIsPreviewPlayingYt] = useState(false);

  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState<string>("Prestasi & Atlet");
  const [editRegionId, setEditRegionId] = useState<string>("");
  const [editSummary, setEditSummary] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editStatus, setEditStatus] = useState<"published" | "draft" | "archived">("published");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [isUploadingCover, setIsUploadingCover] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  }, []);

  useEffect(() => {
    if (!isEditorOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsEditorOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isEditorOpen]);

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
    const cacheKey = "admin:news:list:v13";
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
        const mapped: NewsItemWithStats[] = res.articles.map((a: any) => {
          const mediaType: NewsMediaType = isValidNewsMediaType(a.media_type)
            ? a.media_type
            : "article";
          const embedMeta: NewsEmbedMeta | null =
            a.embed_meta_jsonb &&
            typeof a.embed_meta_jsonb === "object" &&
            !Array.isArray(a.embed_meta_jsonb) &&
            Object.keys(a.embed_meta_jsonb).length > 0
              ? (a.embed_meta_jsonb as NewsEmbedMeta)
              : null;
          return {
            id: a.id,
            slug: a.slug,
            title: a.title,
            category: a.category,
            regionId: a.region_id || null,
            region: a.regions?.name || "Sumatera Barat",
            excerpt: a.summary || (a.content ? a.content.slice(0, 150) + "..." : ""),
            content: a.content || "",
            date: new Date(a.published_at || a.created_at || Date.now()).toLocaleDateString(
              "id-ID",
              {
                day: "numeric",
                month: "short",
                year: "numeric",
              }
            ),
            imageUrl: a.cover_image_url || "",
            status:
              a.status === "draft" || a.status === "archived" || a.status === "published"
                ? a.status
                : "published",
            mediaType,
            externalMediaUrl: a.external_media_url || "",
            embedId: a.embed_id || "",
            embedMeta,
          };
        });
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

  const handleOpenCreateModal = (initialMode: NewsMediaType = "article") => {
    setEditingArticleId(null);
    setEditMediaType(initialMode);
    setEditExternalMediaUrl("");
    setEditEmbedId("");
    setEditEmbedMeta(null);
    setPreviewFeedback(null);
    setIsPreviewPlayingYt(false);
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
    setEditMediaType(article.mediaType);
    setEditExternalMediaUrl(article.externalMediaUrl || "");
    setEditEmbedId(article.embedId || "");
    setEditEmbedMeta(article.embedMeta || null);
    setPreviewFeedback(null);
    setIsPreviewPlayingYt(false);
    setEditTitle(article.title);
    setEditCategory(article.category);
    setEditRegionId(article.regionId || "");
    setEditSummary(article.excerpt);
    setEditContent(article.content);
    setEditStatus(article.status);
    setEditImageUrl(article.imageUrl || "");
    setIsEditorOpen(true);
  };

  const handleFetchSocialPreview = useCallback(
    async (rawUrlOverride?: string) => {
      const targetUrl = (rawUrlOverride ?? editExternalMediaUrl).trim();
      if (!targetUrl) {
        setPreviewFeedback({
          type: "error",
          text: "Tempelkan tautan Instagram atau YouTube terlebih dahulu.",
        });
        return;
      }

      setIsFetchingPreview(true);
      setPreviewFeedback(null);
      setIsPreviewPlayingYt(false);

      try {
        const res = await fetchSocialNewsPreviewAction(targetUrl);
        if (!res.success || !res.preview) {
          setPreviewFeedback({
            type: "error",
            text: res.error || "Tautan tidak dikenali sebagai Instagram atau YouTube.",
          });
          return;
        }

        const p = res.preview;
        setEditMediaType(p.mediaType);
        setEditExternalMediaUrl(p.canonicalUrl);
        setEditEmbedId(p.embedId);
        setEditEmbedMeta({
          kind: p.kind,
          authorName: p.authorName,
          authorHandle: p.authorHandle,
          aspectRatio: p.aspectRatio,
          thumbnailUrl: p.thumbnailUrl,
        });

        if (p.title) {
          setEditTitle((prev) => prev.trim() || p.title);
        }
        if (p.thumbnailUrl) {
          setEditImageUrl(p.thumbnailUrl);
        }
        if (p.summary) {
          setEditSummary((prev) => prev.trim() || p.summary);
        }

        if (res.warning) {
          setPreviewFeedback({ type: "warning", text: res.warning });
        } else {
          setPreviewFeedback({
            type: "success",
            text:
              p.mediaType === "youtube"
                ? `Video YouTube siap tayang (ID: ${p.embedId}). Thumbnail otomatis 0 byte Storage.`
                : `Postingan Instagram siap tayang (Kode: ${p.embedId}).`,
          });
        }
      } catch (err: any) {
        setPreviewFeedback({
          type: "error",
          text: err?.message || "Gagal mengambil pratinjau tautan.",
        });
      } finally {
        setIsFetchingPreview(false);
      }
    },
    [editExternalMediaUrl]
  );

  const handleSocialUrlPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").trim();
    if (!pasted) return;
    const parsed = parseSocialNewsUrl(pasted);
    if (parsed) {
      setTimeout(() => {
        void handleFetchSocialPreview(pasted);
      }, 60);
    }
  };

  const handleModeSwitch = (nextMode: NewsMediaType) => {
    setEditMediaType(nextMode);
    setPreviewFeedback(null);
    setIsPreviewPlayingYt(false);
    if (nextMode === "article") {
      setEditExternalMediaUrl("");
      setEditEmbedId("");
      setEditEmbedMeta(null);
    }
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim()) {
      showToast("Judul berita wajib diisi.");
      return;
    }
    if (editMediaType === "article" && !editContent.trim()) {
      showToast("Isi artikel wajib diisi untuk mode Artikel Editorial.");
      return;
    }
    if (editMediaType !== "article" && !editExternalMediaUrl.trim()) {
      showToast("Tautan Instagram atau YouTube wajib diisi.");
      return;
    }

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
        mediaType: editMediaType,
        externalMediaUrl: editMediaType === "article" ? null : editExternalMediaUrl,
        embedId: editMediaType === "article" ? null : editEmbedId || null,
        embedMeta: editMediaType === "article" ? null : editEmbedMeta,
      });

      if (res.success) {
        showToast(
          editingArticleId
            ? "Perubahan warta berhasil disimpan ke database."
            : "Publikasi baru berhasil disimpan dan disinkronkan ke web publik."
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
    if (!confirm("Apakah Anda yakin ingin menghapus publikasi ini dari database?")) return;
    try {
      const res = await deleteArticleAction(id);
      if (res.success) {
        showToast("Publikasi telah dihapus dari database.");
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
      const matchesMedia = filterMediaType === "all" || a.mediaType === filterMediaType;

      return matchesSearch && matchesCategory && matchesStatus && matchesMedia;
    });
  }, [articles, searchQuery, filterCategory, filterStatus, filterMediaType]);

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

  const liveYtEmbedUrl =
    editMediaType === "youtube" && editEmbedId
      ? buildYouTubeEmbedUrl(editEmbedId, { autoplay: true })
      : null;
  const liveIgEmbedUrl =
    editMediaType === "instagram" && editEmbedId
      ? buildInstagramEmbedUrl(editEmbedId, editEmbedMeta?.kind)
      : null;
  const isModalYtShorts =
    editEmbedMeta?.kind === "shorts" || editEmbedMeta?.aspectRatio === "9:16";

  return (
    <div className="min-h-screen bg-[#0B0C10] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-6 md:p-10 flex flex-col gap-6 overflow-y-auto">
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1A1E28] border border-[#22C55E] text-white text-xs font-heading font-medium shadow-2xl max-w-lg"
          >
            <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" aria-hidden="true" />
            <span>{toastMessage}</span>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-heading font-black uppercase text-white tracking-tight flex items-center gap-2.5">
                <Newspaper className="w-7 h-7 text-[#D8A93A]" aria-hidden="true" />
                <span>CMS Berita &amp; Ruang Media Sosial</span>
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-xs font-mono font-bold text-[#F7F6F2]">
                {articles.length} Publikasi
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#A8ABB6] mt-1 max-w-2xl leading-relaxed">
              Terbitkan artikel editorial, tempel link Postingan/Reel Instagram, atau sematkan Video/Shorts YouTube yang langsung dapat diputar di situs tanpa membebani Supabase Storage.
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleOpenCreateModal("article")}
            className="btn-brand-primary px-4 py-2.5 rounded-xl text-xs font-heading font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#D91147]/20 shrink-0 cursor-pointer min-h-[44px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Terbitkan Warta Baru</span>
          </button>
        </div>

        {/* SEARCH & FILTERS */}
        <QuietSurface
          radius="2xl"
          elevation="raised"
          className="p-4 flex flex-col gap-3"
        >
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A8ABB6]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul warta atau wilayah..."
                aria-label="Cari judul warta atau wilayah"
                className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white placeholder-[#8B8F9C] focus:outline-none focus:border-[#D91147]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                aria-label="Filter Kategori Berita"
                className="min-h-[40px] px-3 py-2 rounded-xl bg-[#1C1F29] border border-white/15 text-xs text-white focus:outline-none focus:border-[#D91147]"
              >
                <option value="all">Semua Kategori</option>
                <option value="Agenda Platform">Agenda Platform</option>
                <option value="Turnamen Daerah">Turnamen Daerah</option>
                <option value="Prestasi & Atlet">Prestasi &amp; Atlet</option>
                <option value="Komunitas & Klub">Komunitas &amp; Klub</option>
                <option value="Ekosistem & Verifikasi">Ekosistem &amp; Verifikasi</option>
              </select>

              <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/15">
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
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      filterStatus === tab.key
                        ? "bg-[#D91147] text-white"
                        : "text-[#A8ABB6] hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Media Type Filter Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#A8ABB6] mr-1">
                Format Media:
              </span>
              {(
                [
                  { id: "all", label: "Semua Media" },
                  { id: "article", label: "Artikel" },
                  { id: "instagram", label: "Instagram" },
                  { id: "youtube", label: "YouTube" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilterMediaType(item.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    filterMediaType === item.id
                      ? "bg-[#D8A93A] text-[#0B0C10]"
                      : "bg-white/[0.06] text-[#A8ABB6] hover:text-white hover:bg-white/12"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenCreateModal("instagram")}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/12 border border-white/15 text-[11px] font-semibold text-[#F6D776] flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                <span>+ Link Instagram</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenCreateModal("youtube")}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/12 border border-white/15 text-[11px] font-semibold text-[#FF6B8E] flex items-center gap-1.5 cursor-pointer"
              >
                <Film className="w-3.5 h-3.5" aria-hidden="true" />
                <span>+ Video YouTube</span>
              </button>
            </div>
          </div>
        </QuietSurface>

        {/* ARTICLES GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {isLoading ? (
            <div className="col-span-full p-12 text-center text-[#A8ABB6] text-xs font-mono">
              Memuat data publikasi redaksi...
            </div>
          ) : filteredArticles.length === 0 ? (
            <QuietSurface
              radius="2xl"
              elevation="raised"
              className="col-span-full p-12 text-center text-[#A8ABB6] text-xs flex flex-col items-center gap-3"
            >
              <span>Tidak ada publikasi yang sesuai filter saat ini.</span>
              {(searchQuery || filterCategory !== "all" || filterStatus !== "all" || filterMediaType !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setFilterCategory("all");
                    setFilterStatus("all");
                    setFilterMediaType("all");
                  }}
                  className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </QuietSurface>
          ) : (
            filteredArticles.map((article) => {
              const badge = mediaTypeBadgeInfo(article.mediaType, article.embedMeta);
              return (
                <QuietSurface
                  key={article.id}
                  radius="2xl"
                  elevation="raised"
                  className="p-5 hover:border-white/25 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-2.5">
                    {article.imageUrl ? (
                      <div className="relative w-full h-36 rounded-xl overflow-hidden border border-white/10 bg-black/40">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={article.imageUrl}
                          alt={article.title}
                          width={400}
                          height={225}
                          className="w-full h-full object-cover"
                        />
                        {article.mediaType === "youtube" && (
                          <span className="absolute bottom-2 right-2 w-8 h-8 rounded-lg bg-[#D91147] text-white flex items-center justify-center shadow-lg">
                            <Play className="w-4 h-4 fill-white" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                    ) : article.mediaType === "instagram" ? (
                      <div className="w-full h-24 rounded-xl border border-[#D8A93A]/30 bg-[#14161D] flex flex-col items-center justify-center gap-1 text-[11px] text-[#F6D776]">
                        <Camera className="w-4 h-4" aria-hidden="true" />
                        <span className="font-mono font-bold">
                          {article.embedMeta?.authorHandle
                            ? `Instagram @${article.embedMeta.authorHandle}`
                            : "Embed Postingan Instagram"}
                        </span>
                      </div>
                    ) : (
                      <div className="w-full h-24 rounded-xl border border-dashed border-white/15 bg-white/[0.02] flex items-center justify-center gap-2 text-[11px] text-[#8B8F9C]">
                        <ImageIcon className="w-4 h-4" aria-hidden="true" />
                        <span>Tanpa gambar sampul</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded font-bold uppercase ${badge.className}`}>
                          {badge.label}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white/10 text-[#F7F6F2] uppercase">
                          {article.category}
                        </span>
                      </div>
                      <span className={statusBadgeClass(article.status)}>
                        {statusLabel(article.status)}
                      </span>
                    </div>

                    <h3 className="font-heading font-black text-base text-white line-clamp-2">
                      {article.title}
                    </h3>

                    <p className="text-xs text-[#A8ABB6] line-clamp-3 leading-relaxed">
                      {article.excerpt}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                    <span className="text-[11px] font-mono text-[#A8ABB6] flex items-center gap-1.5 min-w-0 truncate">
                      <MapPin className="w-3 h-3 text-[#D8A93A] shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {article.date} · {article.region}
                      </span>
                    </span>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(article)}
                        className="min-h-[36px] min-w-[36px] rounded-lg bg-white/[0.08] hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
                        aria-label={`Edit ${article.title}`}
                        title="Edit Publikasi"
                      >
                        <Edit className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteArticle(article.id)}
                        className="min-h-[36px] min-w-[36px] rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 flex items-center justify-center cursor-pointer"
                        aria-label={`Hapus ${article.title}`}
                        title="Hapus Publikasi"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </QuietSurface>
              );
            })
          )}
        </div>
      </main>

      {/* CREATE / EDIT MODAL */}
      {isEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-news-editor-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          onClick={() => setIsEditorOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl bg-[#0A0D15] border border-white/15 rounded-3xl overflow-hidden shadow-2xl p-6 flex flex-col gap-5 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2
                  id="admin-news-editor-title"
                  className="font-heading font-black text-xl uppercase text-white"
                >
                  {editingArticleId ? "Edit Publikasi Redaksi" : "Terbitkan Warta Baru"}
                </h2>
                <p className="text-xs text-[#A8ABB6] mt-0.5">
                  Pilih format publikasi: Artikel Editorial, Link Instagram, atau Video YouTube.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                aria-label="Tutup editor publikasi"
                className="min-h-[40px] min-w-[40px] rounded-lg text-[#A8ABB6] hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveArticle} className="flex flex-col gap-4 text-xs">
              {/* 3-MODE SELECTOR */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label="Pilih format berita">
                {MEDIA_MODE_OPTIONS.map((mode) => {
                  const active = editMediaType === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleModeSwitch(mode.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1 min-h-[64px] ${
                        active
                          ? "bg-[#D91147]/15 border-[#D91147] text-white"
                          : "bg-[#14161D] border-white/12 text-[#A8ABB6] hover:border-white/25 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2 font-heading font-bold text-sm uppercase tracking-wide">
                        {mode.id === "article" && <FileText className="w-4 h-4 text-[#D8A93A]" aria-hidden="true" />}
                        {mode.id === "instagram" && <Camera className="w-4 h-4 text-[#F6D776]" aria-hidden="true" />}
                        {mode.id === "youtube" && <Film className="w-4 h-4 text-[#FF6B8E]" aria-hidden="true" />}
                        <span>{mode.label}</span>
                      </span>
                      <span className="text-[11px] text-[#A8ABB6]">{mode.hint}</span>
                    </button>
                  );
                })}
              </div>

              {/* SOCIAL URL INPUT + LIVE EMBED PREVIEW */}
              {editMediaType !== "article" && (
                <div className="p-4 rounded-2xl bg-[#13151C] border border-white/15 flex flex-col gap-3.5">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="social-media-url"
                      className="font-mono uppercase text-[#F7F6F2] flex items-center gap-1.5"
                    >
                      <Link2 className="w-3.5 h-3.5 text-[#D8A93A]" aria-hidden="true" />
                      <span>
                        {editMediaType === "instagram"
                          ? "Tautan Postingan atau Reel Instagram"
                          : "Tautan Video, Live, atau Shorts YouTube"}
                      </span>
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        id="social-media-url"
                        type="url"
                        required
                        value={editExternalMediaUrl}
                        onChange={(e) => setEditExternalMediaUrl(e.target.value)}
                        onPaste={handleSocialUrlPaste}
                        placeholder={
                          editMediaType === "instagram"
                            ? "https://www.instagram.com/p/... atau https://www.instagram.com/reel/..."
                            : "https://www.youtube.com/watch?v=... atau https://youtube.com/shorts/..."
                        }
                        className="flex-1 min-h-[44px] p-3 rounded-xl bg-black/50 border border-white/15 text-white placeholder-[#8B8F9C] focus:outline-none focus:border-[#D91147]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleFetchSocialPreview()}
                        disabled={isFetchingPreview}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#D8A93A] hover:bg-[#C6972C] text-[#0B0C10] font-heading font-black uppercase tracking-wider cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2 shrink-0"
                      >
                        {isFetchingPreview ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                            <span>Mengambil...</span>
                          </>
                        ) : (
                          <span>Ambil Otomatis</span>
                        )}
                      </button>
                    </div>
                  </div>

                  {previewFeedback && (
                    <div
                      role="status"
                      className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                        previewFeedback.type === "success"
                          ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-200"
                          : previewFeedback.type === "warning"
                          ? "bg-amber-500/10 border-amber-500/35 text-amber-200"
                          : "bg-rose-500/10 border-rose-500/35 text-rose-200"
                      }`}
                    >
                      {previewFeedback.type === "success" ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <span>{previewFeedback.text}</span>
                    </div>
                  )}

                  {/* LIVE EMBEDDED PREVIEW INSIDE MODAL */}
                  {editMediaType === "youtube" && editEmbedId && liveYtEmbedUrl && (
                    <div className="rounded-xl overflow-hidden border border-white/15 bg-[#07080B]">
                      <div className="px-3 py-2 bg-[#1A1D27] border-b border-white/10 flex items-center justify-between text-[11px] font-mono">
                        <span className="text-[#F7F6F2] font-bold">
                          Pratinjau Pemutar YouTube {isModalYtShorts ? "(Shorts 9:16)" : "(16:9)"}
                        </span>
                        <span className="text-emerald-300">0 byte Supabase Storage</span>
                      </div>
                      <div className="p-3 flex justify-center">
                        <div
                          className={`relative overflow-hidden rounded-lg bg-black ${
                            isModalYtShorts
                              ? "w-full max-w-[240px] aspect-[9/16]"
                              : "w-full aspect-video"
                          }`}
                        >
                          {isPreviewPlayingYt ? (
                            <iframe
                              src={liveYtEmbedUrl}
                              title={editTitle || "Pratinjau YouTube"}
                              width={isModalYtShorts ? 240 : 640}
                              height={isModalYtShorts ? 426 : 360}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              className="w-full h-full border-0"
                            />
                          ) : (
                            <div className="relative w-full h-full">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={
                                  editImageUrl ||
                                  `https://i.ytimg.com/vi/${editEmbedId}/hqdefault.jpg`
                                }
                                alt="Pratinjau thumbnail YouTube"
                                width={640}
                                height={360}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                                <button
                                  type="button"
                                  onClick={() => setIsPreviewPlayingYt(true)}
                                  aria-label="Uji putar video YouTube"
                                  className="min-h-[48px] px-4 py-2 rounded-xl bg-[#D91147] hover:bg-[#B80D3B] text-white font-heading font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                                >
                                  <Play className="w-4 h-4 fill-white" aria-hidden="true" />
                                  <span>Uji Putar Video</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {editMediaType === "instagram" && editEmbedId && liveIgEmbedUrl && (
                    <div className="rounded-xl overflow-hidden border border-white/15 bg-[#07080B]">
                      <div className="px-3 py-2 bg-[#1A1D27] border-b border-white/10 flex items-center justify-between text-[11px] font-mono">
                        <span className="text-[#F6D776] font-bold">
                          Pratinjau Embed Instagram ({editEmbedMeta?.kind === "reel" ? "Reel" : "Post"})
                        </span>
                        <a
                          href={editExternalMediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-white hover:text-[#D8A93A]"
                        >
                          <span>Buka IG</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>
                      <div className="p-3 flex justify-center">
                        <iframe
                          src={liveIgEmbedUrl}
                          title={editTitle || "Pratinjau Postingan Instagram"}
                          width={400}
                          height={440}
                          className="w-full max-w-[420px] h-[420px] rounded-lg border border-white/10 bg-white"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label htmlFor="article-title" className="font-mono uppercase text-[#F7F6F2]">
                  Judul Publikasi
                </label>
                <input
                  id="article-title"
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder={
                    editMediaType === "article"
                      ? "Tuliskan judul artikel..."
                      : "Judul tampil di portal berita (otomatis terisi atau ubah sesuai kebutuhan)"
                  }
                  className="min-h-[44px] p-3 rounded-xl bg-black/40 border border-white/15 text-white placeholder-[#8B8F9C] focus:outline-none focus:border-[#D91147]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="article-category" className="font-mono uppercase text-[#F7F6F2]">
                    Kategori
                  </label>
                  <select
                    id="article-category"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="min-h-[44px] p-3 rounded-xl bg-[#1C1F29] border border-white/15 text-white focus:outline-none focus:border-[#D91147]"
                  >
                    <option value="Agenda Platform">Agenda Platform</option>
                    <option value="Turnamen Daerah">Turnamen Daerah</option>
                    <option value="Prestasi & Atlet">Prestasi &amp; Atlet</option>
                    <option value="Komunitas & Klub">Komunitas &amp; Klub</option>
                    <option value="Ekosistem & Verifikasi">Ekosistem &amp; Verifikasi</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="article-region" className="font-mono uppercase text-[#F7F6F2]">
                    Wilayah Sumatera Barat
                  </label>
                  <select
                    id="article-region"
                    value={editRegionId}
                    onChange={(e) => setEditRegionId(e.target.value)}
                    className="min-h-[44px] p-3 rounded-xl bg-[#1C1F29] border border-white/15 text-white focus:outline-none focus:border-[#D91147]"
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
                  <label htmlFor="article-status" className="font-mono uppercase text-[#F7F6F2]">
                    Status
                  </label>
                  <select
                    id="article-status"
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as "published" | "draft" | "archived")
                    }
                    className="min-h-[44px] p-3 rounded-xl bg-[#1C1F29] border border-white/15 text-white focus:outline-none focus:border-[#D91147]"
                  >
                    <option value="published">Tayang (Published)</option>
                    <option value="draft">Draf (Draft)</option>
                    <option value="archived">Diarsipkan (Archived)</option>
                  </select>
                </div>
              </div>

              {/* Cover Image: Always available, auto-filled for YouTube (0 byte storage) */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="article-cover" className="font-mono uppercase text-[#F7F6F2]">
                  {editMediaType === "youtube"
                    ? "Thumbnail Sampul (Otomatis dari YouTube, Opsional Unggah Kustom)"
                    : editMediaType === "instagram"
                    ? "Gambar Sampul Pratinjau (Opsional)"
                    : "Gambar Sampul (JPEG/PNG/WebP Maks. 4 MB)"}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="article-cover"
                    type="text"
                    value={editImageUrl}
                    onChange={(e) => setEditImageUrl(e.target.value)}
                    placeholder={
                      editMediaType === "youtube"
                        ? "Terisi otomatis dari https://i.ytimg.com/..."
                        : "Kosongkan atau unggah foto ke Supabase Storage"
                    }
                    className="flex-1 min-h-[44px] p-3 rounded-xl bg-black/40 border border-white/15 text-white placeholder-[#8B8F9C] focus:outline-none focus:border-[#D91147]"
                  />
                  <label className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1C1F29] hover:bg-[#252936] border border-white/15 text-white font-semibold cursor-pointer inline-flex items-center justify-center whitespace-nowrap">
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
                {editImageUrl && editMediaType === "article" && (
                  <div className="mt-2 relative w-full h-36 rounded-xl overflow-hidden border border-white/15 bg-black/50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={editImageUrl}
                      alt="Pratinjau sampul artikel"
                      width={640}
                      height={360}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setEditImageUrl("")}
                      className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-black/80 text-[11px] text-white hover:bg-black cursor-pointer"
                    >
                      Hapus Sampul
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="article-summary" className="font-mono uppercase text-[#F7F6F2]">
                  {editMediaType === "article"
                    ? "Ringkasan (Excerpt)"
                    : "Ringkasan Singkat / Kredit Kanal (Opsional)"}
                </label>
                <textarea
                  id="article-summary"
                  rows={2}
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  placeholder="Ringkasan singkat yang tampil di kartu berita..."
                  className="p-3 rounded-xl bg-black/40 border border-white/15 text-white placeholder-[#8B8F9C] focus:outline-none focus:border-[#D91147] resize-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="article-content" className="font-mono uppercase text-[#F7F6F2]">
                  {editMediaType === "article"
                    ? "Isi Konten Lengkap"
                    : "Catatan Tambahan Redaksi (Opsional)"}
                </label>
                <textarea
                  id="article-content"
                  rows={editMediaType === "article" ? 6 : 3}
                  required={editMediaType === "article"}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  placeholder={
                    editMediaType === "article"
                      ? "Tuliskan isi berita lengkap di sini..."
                      : "Opsional: tambahkan konteks turnamen, daftar pemenang, atau catatan redaksi di bawah embed."
                  }
                  className="p-3 rounded-xl bg-black/40 border border-white/15 text-white placeholder-[#8B8F9C] focus:outline-none focus:border-[#D91147] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white/[0.08] text-[#F7F6F2] hover:bg-white/15 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploadingCover}
                  className="btn-brand-primary min-h-[44px] px-5 py-2 rounded-xl font-heading font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Menyimpan..."
                    : editMediaType === "youtube"
                    ? "Terbitkan Video YouTube"
                    : editMediaType === "instagram"
                    ? "Terbitkan Postingan IG"
                    : "Simpan Artikel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
