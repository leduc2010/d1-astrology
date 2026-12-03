import { resolveBirth, type ResolvedBirth } from '@/core/data';
import type { BirthProfile, Partner } from '@/core/model';
import type { CivilDate, Dimension, DimensionLevel, Element, StemBranch } from '@/engine';

import { matchReadingOf } from './matchReading';

/** The owner's card: lunar year and sun sign (S07-01 "Ất Hợi · Sư Tử"). */
export interface OwnerSummary {
  readonly name: string;
  readonly lunarYear: StemBranch;
  readonly sunLongitude: number;
}

/** The couple label and the strongest dimension, shown on the saved-pairs list (P13). */
export interface PairHighlight {
  readonly couple: readonly [Element, Element];
  readonly dimension: Dimension;
  readonly level: DimensionLevel;
}

/**
 * Someone added for matching; [lunarYear] is null when their date is outside the supported range,
 * [highlight] when either chart cannot be read (or there is no owner profile).
 */
export interface PartnerSummary {
  readonly partner: Partner;
  readonly lunarYear: StemBranch | null;
  readonly highlight: PairHighlight | null;
}

export type MatchHomeUiState =
  | { readonly kind: 'Loading' }
  | { readonly kind: 'NoProfile' }
  | { readonly kind: 'Unavailable' }
  | {
      readonly kind: 'Ready';
      readonly owner: OwnerSummary;
      readonly partners: readonly PartnerSummary[];
      readonly selected: PartnerSummary | null;
    };

/** The owner as read once per profile: undefined while loading, null with no profile, else ok or not. */
export type OwnerLoad = undefined | null | { readonly ok: true; readonly owner: OwnerSummary } | { readonly ok: false };

export function ownerLoadOf(profile: BirthProfile | null | undefined): OwnerLoad {
  if (profile === undefined || profile === null) return profile;
  try {
    const resolved = resolveBirth(profile);
    const owner: OwnerSummary = Object.freeze({
      name: profile.name,
      lunarYear: resolved.lunarYearPillar,
      sunLongitude: resolved.sunLongitude(),
    });
    return Object.freeze({ ok: true, owner });
  } catch {
    return Object.freeze({ ok: false });
  }
}

function resolved(profile: BirthProfile): ResolvedBirth | null {
  try {
    return resolveBirth(profile);
  } catch {
    return null;
  }
}

function highlightOf(owner: ResolvedBirth, other: ResolvedBirth, partner: Partner, today: CivilDate): PairHighlight | null {
  try {
    const reading = matchReadingOf(owner, other, partner.relationship, today);
    const spoken = reading.dimensions.dimensions.filter((d) => d.available > 0);
    const best = spoken.reduce<(typeof spoken)[number] | null>((top, d) => (top === null || d.score > top.score ? d : top), null);
    return best ? Object.freeze({ couple: reading.couple, dimension: best.dimension, level: best.level }) : null;
  } catch {
    return null;
  }
}

export function partnerSummariesOf(
  partners: readonly Partner[],
  owner: BirthProfile | null | undefined,
  today: CivilDate,
): readonly PartnerSummary[] {
  const self = owner ? resolved(owner) : null;
  return Object.freeze(
    partners.map((partner) => {
      const other = resolved(partner.profile);
      return Object.freeze({
        partner,
        lunarYear: other?.lunarYearPillar ?? null,
        highlight: self && other ? highlightOf(self, other, partner, today) : null,
      });
    }),
  );
}

/** S07-01's state from the owner, everyone added, and the person the owner last chose (if any). */
export function matchHomeUiState(
  owner: OwnerLoad,
  people: readonly PartnerSummary[] | undefined,
  chosenId: number | null,
): MatchHomeUiState {
  if (owner === undefined || people === undefined) return { kind: 'Loading' };
  if (owner === null) return { kind: 'NoProfile' };
  if (!owner.ok) return { kind: 'Unavailable' };
  return Object.freeze({
    kind: 'Ready',
    owner: owner.owner,
    partners: people,
    // The latest person added is picked until the owner chooses someone else.
    selected: people.find((it) => it.partner.id === chosenId) ?? people.at(-1) ?? null,
  });
}
