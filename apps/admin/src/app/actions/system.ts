"use server";

import { createAdminClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/auth/admin-guard";

export interface StorageBucketInfo {
  name: string;
  fileCount: number;
  totalBytes: number;
  formattedSize: string;
}

export interface SystemStorageMetrics {
  totalUsedBytes: number;
  formattedTotalUsed: string;
  limitBytes: number;
  formattedLimit: string;
  percentUsed: number;
  proofBucketBytes: number;
  proofBucketFileCount: number;
  formattedProofSize: string;
  buckets: StorageBucketInfo[];
  dbPingMs: number;
  tableCounts: {
    profiles: number;
    relations: number;
    articles: number;
    auditLogs: number;
  };
}

export async function getSystemStorageAction(): Promise<{
  success: boolean;
  data: SystemStorageMetrics;
  error?: string;
}> {
  try {
    const auth = await requirePlatformAdmin();
    if (!auth.ok) {
      return {
        success: false,
        data: {
          totalUsedBytes: 0,
          formattedTotalUsed: "0 Bytes",
          limitBytes: 10 * 1024 * 1024 * 1024,
          formattedLimit: "10 GB",
          percentUsed: 0,
          proofBucketBytes: 0,
          proofBucketFileCount: 0,
          formattedProofSize: "0 Bytes (0 berkas)",
          buckets: [],
          dbPingMs: 0,
          tableCounts: { profiles: 0, relations: 0, articles: 0, auditLogs: 0 },
        },
        error: auth.error,
      };
    }

    const admin = createAdminClient();
    const pingStart = Date.now();
    const [
      { count: profilesCount },
      { count: relationsCount },
      { count: articlesCount },
      { count: auditLogsCount },
    ] = await Promise.all([
      admin.from("profiles").select("*", { count: "exact", head: true }),
      admin.from("entity_relations").select("*", { count: "exact", head: true }),
      admin.from("articles").select("*", { count: "exact", head: true }),
      admin.from("audit_logs").select("*", { count: "exact", head: true }),
    ]);
    const dbPingMs = Math.max(1, Date.now() - pingStart);

    const formatBytes = (bytes: number) =>
      bytes >= 1024 * 1024 * 1024
        ? `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
        : bytes >= 1024 * 1024
        ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
        : bytes >= 1024
        ? `${(bytes / 1024).toFixed(2)} KB`
        : `${bytes} Bytes`;

    const [{ data: buckets, error: bErr }, summaryRpc] = await Promise.all([
      admin.storage.listBuckets(),
      (admin as any)
        .rpc("get_storage_summary")
        .then((res: any) => res, () => ({ data: null, error: { message: "RPC unavailable" } })),
    ]);

    const summaryByBucket = new Map<
      string,
      { fileCount: number; totalBytes: number; pretty?: string }
    >();

    if (!summaryRpc?.error && Array.isArray(summaryRpc?.data)) {
      for (const row of summaryRpc.data) {
        if (!row?.bucket_id) continue;
        summaryByBucket.set(String(row.bucket_id), {
          fileCount: Number(row.total_files || 0),
          totalBytes: Number(row.total_size_bytes || 0),
          pretty: typeof row.total_size_pretty === "string" ? row.total_size_pretty : undefined,
        });
      }
    }

    const bucketNames = new Set<string>();
    if (!bErr && Array.isArray(buckets)) {
      for (const b of buckets) {
        bucketNames.add(b.name);
      }
    }
    for (const key of summaryByBucket.keys()) {
      bucketNames.add(key);
    }

    if (bucketNames.size === 0 && bErr) {
      throw new Error(bErr.message || "Gagal membaca bucket storage Supabase");
    }

    const sortedBucketNames = Array.from(bucketNames).sort();
    const hasRpcSummary = summaryByBucket.size > 0;

    const bucketInfos: StorageBucketInfo[] = await Promise.all(
      sortedBucketNames.map(async (bucketName) => {
        let bBytes = 0;
        let bCount = 0;
        let formatted = "0 Bytes";

        if (hasRpcSummary) {
          const stat = summaryByBucket.get(bucketName);
          bBytes = stat?.totalBytes || 0;
          bCount = stat?.fileCount || 0;
          formatted = bBytes > 0 ? formatBytes(bBytes) : "0 Bytes";
        } else {
          const { data: files } = await admin.storage.from(bucketName).list("", { limit: 200 });
          if (files) {
            const nestedFolders: string[] = [];
            for (const f of files) {
              const size = Number((f.metadata as any)?.size || 0);
              if (size > 0) {
                bBytes += size;
                bCount += 1;
              } else if (!f.id && f.name) {
                nestedFolders.push(f.name);
              }
            }
            if (nestedFolders.length > 0) {
              const nestedResults = await Promise.all(
                nestedFolders.slice(0, 15).map((folder) =>
                  admin.storage
                    .from(bucketName)
                    .list(folder, { limit: 100 })
                    .then((r) => r.data || [], () => [])
                )
              );
              for (const nested of nestedResults) {
                for (const nf of nested) {
                  const nSize = Number((nf.metadata as any)?.size || 0);
                  bBytes += nSize;
                  if (nf.id || nSize > 0) bCount += 1;
                }
              }
            }
          }
          formatted = formatBytes(bBytes);
        }

        return {
          name: bucketName,
          fileCount: bCount,
          totalBytes: bBytes,
          formattedSize: formatted,
        };
      })
    );

    let totalBytes = 0;
    let proofBytes = 0;
    let proofCount = 0;
    for (const info of bucketInfos) {
      totalBytes += info.totalBytes;
      if (info.name === "verification-proofs" || info.name === "evidence") {
        proofBytes += info.totalBytes;
        proofCount += info.fileCount;
      }
    }

    const limitBytes = 10 * 1024 * 1024 * 1024; // 10 GB
    const percentUsed = Number(((totalBytes / limitBytes) * 100).toFixed(2));
    const formattedProof = formatBytes(proofBytes);
    const formattedTotal = formatBytes(totalBytes);

    return {
      success: true,
      data: {
        totalUsedBytes: totalBytes,
        formattedTotalUsed: formattedTotal,
        limitBytes,
        formattedLimit: "10 GB",
        percentUsed,
        proofBucketBytes: proofBytes,
        proofBucketFileCount: proofCount,
        formattedProofSize: `${formattedProof} (${proofCount} berkas)`,
        buckets: bucketInfos,
        dbPingMs,
        tableCounts: {
          profiles: profilesCount || 0,
          relations: relationsCount || 0,
          articles: articlesCount || 0,
          auditLogs: auditLogsCount || 0,
        },
      },
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Gagal memuat status penyimpanan";
    return {
      success: false,
      data: {
        totalUsedBytes: 0,
        formattedTotalUsed: "0 Bytes",
        limitBytes: 10 * 1024 * 1024 * 1024,
        formattedLimit: "10 GB",
        percentUsed: 0,
        proofBucketBytes: 0,
        proofBucketFileCount: 0,
        formattedProofSize: "0 Bytes (0 berkas)",
        buckets: [],
        dbPingMs: 0,
        tableCounts: { profiles: 0, relations: 0, articles: 0, auditLogs: 0 },
      },
      error: errorMsg,
    };
  }
}
