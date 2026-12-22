"use client";

import React, { useEffect, useState, useCallback } from "react";
import { AdminNavbar } from "@/components/AdminNavbar";
import { Network, Loader2, RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import {
  getRelationRulesAdminAction,
  updateRelationRuleAdminAction,
} from "@/app/actions/modules";

interface RuleRow {
  id: string;
  source_entity_type: string;
  target_entity_type: string;
  relation_type: string;
  requires_approval: boolean;
  max_active_limit: number;
  target_max_active_limit?: number | null;
  game_match_required: boolean;
  is_active: boolean;
}

export default function AdminRelationRulesPage() {
  const [rules, setRules] = useState<RuleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadRules = useCallback(async () => {
    setLoading(true);
    const res = await getRelationRulesAdminAction();
    if (res.success) {
      setRules(res.rules);
    } else if (res.error) {
      setToast({ type: "err", text: res.error });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const handleUpdate = async (
    id: string,
    patch: {
      is_active?: boolean;
      max_active_limit?: number;
      target_max_active_limit?: number | null;
      game_match_required?: boolean;
    }
  ) => {
    setBusyId(id);
    setToast(null);
    const res = await updateRelationRuleAdminAction({ id, ...patch });
    setBusyId(null);
    if (res.success) {
      setToast({ type: "ok", text: "Aturan relasi ekosistem diperbarui di Supabase." });
      await loadRules();
    } else {
      setToast({ type: "err", text: res.error || "Gagal menyimpan aturan." });
    }
  };

  return (
    <div className="min-h-screen bg-[#05051A] text-white flex flex-col lg:flex-row">
      <AdminNavbar />

      <main className="flex-1 p-5 sm:p-8 flex flex-col gap-6 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#242456] pb-5">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
              <Network className="w-7 h-7 text-[#FF4D79]" />
              <span>Aturan Relasi 7 Entitas (Live)</span>
            </h1>
            <p className="text-xs text-[#8E97B4] mt-1">
              Kelola kuota maksimal, wajib cocok game, dan status aktif seluruh aturan interkoneksi di tabel public.relation_rules.
            </p>
          </div>
          <button
            type="button"
            onClick={loadRules}
            disabled={loading}
            className="min-h-[40px] px-4 rounded-xl bg-[#14143A] hover:bg-[#1D1D4A] border border-[#242456] text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer self-start"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>

        {toast && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
              toast.type === "ok"
                ? "bg-[#2BB673]/10 border-[#2BB673]/40 text-[#2BB673]"
                : "bg-[#F04438]/10 border-[#F04438]/40 text-[#F87171]"
            }`}
          >
            {toast.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        <div className="rounded-2xl bg-[#0C0C26] border border-[#242456] overflow-x-auto">
          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-xs text-[#8E97B4]">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Memuat aturan relasi dari Supabase...</span>
            </div>
          ) : (
            <table className="w-full text-left text-xs min-w-[740px]">
              <thead className="bg-[#14143A] border-b border-[#242456] text-[#C8CEEA] font-mono uppercase">
                <tr>
                  <th className="py-3.5 px-4">Sumber -&gt; Target</th>
                  <th className="py-3.5 px-4">Jenis Relasi</th>
                  <th className="py-3.5 px-4">Batas Sumber</th>
                  <th className="py-3.5 px-4">Batas Target</th>
                  <th className="py-3.5 px-4">Wajib Game Sama</th>
                  <th className="py-3.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#242456]">
                {rules.map((r) => (
                  <tr key={r.id} className="hover:bg-[#14143A]/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-white uppercase">
                      {r.source_entity_type} -&gt; {r.target_entity_type}
                    </td>
                    <td className="py-3.5 px-4 text-[#C8CEEA] font-mono">{r.relation_type}</td>
                    <td className="py-3.5 px-4">
                      <input
                        type="number"
                        min={1}
                        max={100}
                        defaultValue={r.max_active_limit}
                        disabled={busyId === r.id}
                        onBlur={(e) => {
                          const v = Number(e.target.value);
                          if (v > 0 && v !== r.max_active_limit) {
                            handleUpdate(r.id, { max_active_limit: v });
                          }
                        }}
                        className="w-16 px-2 py-1 rounded-lg bg-[#14143A] border border-[#242456] text-white font-mono text-xs"
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <input
                        type="number"
                        min={0}
                        max={200}
                        placeholder="Bebas"
                        defaultValue={r.target_max_active_limit ?? ""}
                        disabled={busyId === r.id}
                        onBlur={(e) => {
                          const raw = e.target.value.trim();
                          const nextVal = raw === "" || Number(raw) <= 0 ? null : Number(raw);
                          if (nextVal !== (r.target_max_active_limit ?? null)) {
                            handleUpdate(r.id, { target_max_active_limit: nextVal });
                          }
                        }}
                        className="w-20 px-2 py-1 rounded-lg bg-[#14143A] border border-[#242456] text-white font-mono text-xs"
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() =>
                          handleUpdate(r.id, { game_match_required: !r.game_match_required })
                        }
                        className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                          r.game_match_required
                            ? "bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40"
                            : "bg-[#14143A] text-[#8E97B4] border border-[#242456]"
                        }`}
                      >
                        {r.game_match_required ? "Wajib Cocok" : "Bebas Game"}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => handleUpdate(r.id, { is_active: !r.is_active })}
                        className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          r.is_active
                            ? "bg-[#2BB673]/20 text-[#2BB673] border border-[#2BB673]/40"
                            : "bg-[#F04438]/15 text-[#F87171] border border-[#F04438]/40"
                        }`}
                      >
                        {r.is_active ? "Aktif" : "Nonaktif"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
