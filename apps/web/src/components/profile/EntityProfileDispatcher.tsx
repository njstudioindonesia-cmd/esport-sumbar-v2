"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { createClient } from "@/lib/supabase/client";
import type { UnifiedProfileDetail } from "@/lib/services/public-profiles";
import { PlayerProfileTemplate } from "./templates/PlayerProfileTemplate";
import { CoachProfileTemplate } from "./templates/CoachProfileTemplate";
import { TeamProfileTemplate } from "./templates/TeamProfileTemplate";
import { CommunityProfileTemplate } from "./templates/CommunityProfileTemplate";
import { VenueProfileTemplate } from "./templates/VenueProfileTemplate";
import { CampusProfileTemplate } from "./templates/CampusProfileTemplate";
import { SchoolProfileTemplate } from "./templates/SchoolProfileTemplate";
import { OrganizerProfileTemplate } from "./templates/OrganizerProfileTemplate";
import type { TournamentSummary } from "@/lib/services/tournaments";
import { DemoBanner } from "@/components/ui/DemoBanner";
import { OwnerControlBar } from "./OwnerControlBar";

interface EntityProfileDispatcherProps {
  profile: UnifiedProfileDetail;
  hostedTournaments?: TournamentSummary[];
}

export function EntityProfileDispatcher({
  profile,
  hostedTournaments,
}: EntityProfileDispatcherProps) {
  const router = useRouter();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [previewAsPublic, setPreviewAsPublic] = useState(false);
  const searchParams = useSearchParams();
  const actionParam = searchParams.get("action") as "edit" | "verify" | "privacy" | "ecosystem" | null;

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        setCurrentUserId(data.user.id);
      }
    });
  }, []);

  // Honor server-computed isOwner (includes Co-Managers) + client direct-owner fallback
  const isOwnerOrManager = Boolean(
    profile.isOwner || (currentUserId && currentUserId === profile.accountId)
  );
  // When "Pratinjau Publik" is toggled on, pass isOwner=false down to templates
  const effectiveProfile: UnifiedProfileDetail = {
    ...profile,
    isOwner: isOwnerOrManager && !previewAsPublic,
  };

  const renderTemplate = () => {
    switch (profile.entityType) {
      case "player":
        return <PlayerProfileTemplate profile={effectiveProfile} />;
      case "coach":
        return <CoachProfileTemplate profile={effectiveProfile} />;
      case "team":
        return <TeamProfileTemplate profile={effectiveProfile} />;
      case "community":
        return <CommunityProfileTemplate profile={effectiveProfile} />;
      case "venue":
        return <VenueProfileTemplate profile={effectiveProfile} />;
      case "campus":
        return <CampusProfileTemplate profile={effectiveProfile} />;
      case "school":
        return <SchoolProfileTemplate profile={effectiveProfile} />;
      case "organizer":
        return (
          <OrganizerProfileTemplate
            profile={effectiveProfile}
            hostedTournaments={hostedTournaments}
          />
        );
      default:
        return <PlayerProfileTemplate profile={effectiveProfile} />;
    }
  };

  const getEntityDirectoryLink = () => {
    switch (profile.entityType) {
      case "player":
        return { href: "/players", label: "Atlet" };
      case "coach":
        return { href: "/coaches", label: "Pelatih" };
      case "team":
        return { href: "/teams", label: "Tim" };
      case "community":
        return { href: "/communities", label: "Komunitas" };
      case "venue":
        return { href: "/venues", label: "Venue" };
      case "campus":
        return { href: "/campuses", label: "Kampus" };
      case "school":
        return { href: "/schools", label: "Sekolah" };
      case "organizer":
        return { href: "/tournaments", label: "Turnamen & EO" };
      default:
        return { href: "/explore", label: "Jelajah" };
    }
  };

  const dir = getEntityDirectoryLink();

  return (
    <div className="min-h-screen bg-[#05051A] text-[#F5F7FF] flex flex-col font-sans selection:bg-[#D91147]/30 selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-24 lg:pb-12">
        {/* Breadcrumb */}
        <nav
          aria-label="Navigasi halaman"
          className="flex items-center gap-2 text-xs text-[#8E97B4] mb-6 font-mono overflow-x-auto whitespace-nowrap scrollbar-none"
        >
          <Link href="/" className="hover:text-white transition-colors">
            Beranda
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <Link href={dir.href} className="hover:text-white transition-colors">
            {dir.label}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <span className="text-white font-semibold truncate max-w-[220px] sm:max-w-none">
            {profile.displayName}
          </span>
        </nav>

        {profile.isDemo && <DemoBanner className="mb-6" />}

        {isOwnerOrManager && (
          <OwnerControlBar
            profile={profile}
            previewAsPublic={previewAsPublic}
            onTogglePreviewPublic={setPreviewAsPublic}
            onProfileUpdated={() => router.refresh()}
            onSelectTab={(tab) => {
              if (tab === "ecosystem") {
                router.push(`/me/ecosystem?profile=${profile.id}`);
              }
            }}
            initialAction={actionParam}
          />
        )}

        {renderTemplate()}
      </main>

      <Footer />
    </div>
  );
}
