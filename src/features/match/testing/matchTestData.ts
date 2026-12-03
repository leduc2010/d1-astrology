import { TestProfiles } from '@/core/testing';
import { civilDate } from '@/engine';

/* Kotlin `MatchTestData`: made-up people shared by the match tests. */
export const HANOI = TestProfiles.hanoi;
export const OWNER = TestProfiles.owner;
export const OTHER = TestProfiles.other;
/** Before the supported calendar range. */
export const OUT_OF_RANGE = TestProfiles.outOfRange;
/** A fixed "today" so luck pillars, dashas and wedding years do not move with the clock. */
export const TODAY = civilDate(2026, 12, 1);
