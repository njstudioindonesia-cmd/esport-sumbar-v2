"use client";

import React from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          backgroundColor: "#0B0C10",
          color: "#F7F6F2",
          fontFamily: "system-ui, -apple-system, sans-serif",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "460px",
            width: "100%",
            backgroundColor: "#14161D",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: "16px",
            padding: "28px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              fontSize: "11px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#D8A93A",
              fontWeight: 700,
              margin: "0 0 8px 0",
            }}
          >
            ESPORT SUMBAR · PEMULIHAN SISTEM
          </p>
          <h1 style={{ fontSize: "24px", fontWeight: 800, margin: "0 0 10px 0" }}>
            Gangguan Sementara Terisolasi
          </h1>
          <p style={{ fontSize: "13px", color: "#A8ABB6", lineHeight: 1.6, margin: "0 0 20px 0" }}>
            Bagian ini mengalami kendala tak terduga. Data Anda tetap aman. Silakan muat ulang atau kembali ke beranda.
          </p>
          {error?.digest && (
            <p style={{ fontSize: "11px", color: "#8B8F9C", margin: "0 0 16px 0" }}>
              Kode: {error.digest}
            </p>
          )}
          <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                padding: "10px 18px",
                borderRadius: "8px",
                border: "none",
                backgroundColor: "#D91147",
                color: "#FFFFFF",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              Muat Ulang
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") window.location.assign("/");
              }}
              style={{
                padding: "10px 18px",
                borderRadius: "8px",
                border: "1px solid rgba(255,255,255,0.18)",
                backgroundColor: "transparent",
                color: "#F7F6F2",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              Ke Beranda
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
