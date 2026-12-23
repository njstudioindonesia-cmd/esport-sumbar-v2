import { describe, it, expect } from "vitest";
import {
  parseInstagramPostUrl,
  parseYouTubeVideoUrl,
  parseSocialNewsUrl,
  buildYouTubeEmbedUrl,
  buildInstagramEmbedUrl,
  sanitizeNewsMediaUrl,
} from "@esport-sumbar/domain";

describe("V13 Zero-Bloat Social Newsroom URL Parsers & Sanitizers", () => {
  it("parses Instagram Post, Reel, Reels, TV, and handle-prefixed URLs cleanly", () => {
    const post = parseInstagramPostUrl(
      "https://www.instagram.com/p/C8xYz12AbCd/?utm_source=ig_web_copy_link&igsh=xyz"
    );
    expect(post).not.toBeNull();
    expect(post?.mediaType).toBe("instagram");
    expect(post?.kind).toBe("post");
    expect(post?.embedId).toBe("C8xYz12AbCd");
    expect(post?.canonicalUrl).toBe("https://www.instagram.com/p/C8xYz12AbCd/");
    expect(post?.embedUrl).toBe("https://www.instagram.com/p/C8xYz12AbCd/embed/captioned/");

    const reel = parseInstagramPostUrl("https://instagram.com/esportsumbar/reel/D9abc12345_/");
    expect(reel?.kind).toBe("reel");
    expect(reel?.authorHandle).toBe("esportsumbar");
    expect(reel?.aspectRatio).toBe("9:16");
    expect(reel?.embedUrl).toBe("https://www.instagram.com/reel/D9abc12345_/embed/captioned/");
  });

  it("parses YouTube watch, youtu.be, shorts, live, and embed URLs into privacy-enhanced nocookie embeds", () => {
    const watch = parseYouTubeVideoUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s");
    expect(watch?.mediaType).toBe("youtube");
    expect(watch?.kind).toBe("video");
    expect(watch?.embedId).toBe("dQw4w9WgXcQ");
    expect(watch?.aspectRatio).toBe("16:9");
    expect(watch?.defaultThumbnailUrl).toBe("https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg");
    expect(watch?.embedUrl).toContain("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");

    const shortUrl = parseYouTubeVideoUrl("https://youtu.be/AbCdEfGhIjK?si=share123");
    expect(shortUrl?.embedId).toBe("AbCdEfGhIjK");

    const shorts = parseYouTubeVideoUrl("https://www.youtube.com/shorts/ZxCvBnM1234");
    expect(shorts?.kind).toBe("shorts");
    expect(shorts?.aspectRatio).toBe("9:16");
    expect(shorts?.canonicalUrl).toBe("https://www.youtube.com/shorts/ZxCvBnM1234");

    const live = parseYouTubeVideoUrl("https://m.youtube.com/live/QwErTyUiOp1");
    expect(live?.kind).toBe("live");
    expect(live?.embedId).toBe("QwErTyUiOp1");
  });

  it("rejects SSRF, javascript:, localhost, and arbitrary non-social URLs", () => {
    expect(parseSocialNewsUrl("http://127.0.0.1/p/AbCdEf123")).toBeNull();
    expect(parseSocialNewsUrl("https://169.254.169.254/latest/meta-data/")).toBeNull();
    expect(parseSocialNewsUrl("https://evil-instagram.com/p/C8xYz12AbCd/")).toBeNull();
    expect(parseSocialNewsUrl("https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseSocialNewsUrl("javascript:alert(1)")).toBeNull();
    expect(buildYouTubeEmbedUrl("bad-short-id")).toBeNull();
    expect(buildInstagramEmbedUrl("../escape", "post")).toBeNull();
  });

  it("allows only trusted Supabase, YouTube, and Instagram CDN media URLs", () => {
    expect(sanitizeNewsMediaUrl("https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg")).toBe(
      "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg"
    );
    expect(
      sanitizeNewsMediaUrl("https://gxtzbyeqdmhtddgesbxb.supabase.co/storage/v1/object/public/avatars/a.webp")
    ).toBeTruthy();
    expect(sanitizeNewsMediaUrl("/brand/og-image.png")).toBe("/brand/og-image.png");
    expect(sanitizeNewsMediaUrl("https://evil.example.com/pixel.png")).toBeUndefined();
    expect(sanitizeNewsMediaUrl("http://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg")).toBeUndefined();
    expect(sanitizeNewsMediaUrl("//evil.example.com/a.png")).toBeUndefined();
  });
});
