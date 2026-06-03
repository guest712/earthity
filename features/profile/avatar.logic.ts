import {
  AVATARS,
  STARTER_AVATAR_IDS,
  type AvatarOption,
} from './avatar.constants';

export function normalizeUnlockedAvatars(raw: unknown, currentAvatar: string): string[] {
  const valid = new Set(AVATARS.map((a) => a.id));
  const fromSave = Array.isArray(raw)
    ? raw.filter((id): id is string => typeof id === 'string' && valid.has(id))
    : [];
  const unlocked = new Set<string>([...STARTER_AVATAR_IDS, ...fromSave]);
  if (valid.has(currentAvatar)) {
    unlocked.add(currentAvatar);
  }
  return [...unlocked];
}

export function isAvatarUnlocked(unlockedAvatars: string[], avatarId: string): boolean {
  return unlockedAvatars.includes(avatarId);
}

export function getSelectableAvatars(unlockedAvatars: string[]): AvatarOption[] {
  return AVATARS.filter((a) => unlockedAvatars.includes(a.id));
}
