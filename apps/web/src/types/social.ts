export interface SocialPersonItem {
  accountId: string;
  profileId: string | null;
  slug: string | null;
  entityType: string;
  displayName: string;
  ign: string | null;
  avatarUrl: string | null;
  regionName: string;
  gameShort: string;
  verificationStatus: string;
  specialCardType?: string | null;
  specialCardLabel?: string | null;
  ovr: number;
  createdAt: string;
  isMutual?: boolean;
}

export interface ProfileSocialSnapshot {
  profileId: string;
  likesCount: number;
  followersCount: number;
  followingCount: number;
  viewerHasLiked: boolean;
  viewerIsConnected: boolean;
  isMutual: boolean;
  followers: SocialPersonItem[];
  following: SocialPersonItem[];
  likers: SocialPersonItem[];
  migrationRequired?: boolean;
}

export function createEmptySocialSnapshot(
  profileId: string,
  migrationRequired = false
): ProfileSocialSnapshot {
  return {
    profileId,
    likesCount: 0,
    followersCount: 0,
    followingCount: 0,
    viewerHasLiked: false,
    viewerIsConnected: false,
    isMutual: false,
    followers: [],
    following: [],
    likers: [],
    migrationRequired,
  };
}
