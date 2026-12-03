import { PremiumPlan, Relationship, RELATIONSHIPS } from '../model';
import { itemOf, type UiText } from './uiText';

/* Names of model enums. These are string enums, so their array index comes from an order table. */

const PREMIUM_PLANS: readonly PremiumPlan[] = [PremiumPlan.YEARLY, PremiumPlan.MONTHLY];

/** The Android array has the first four; FAMILY is an RN-only string. */
export const relationshipName = (t: UiText, relationship: Relationship): string =>
  relationship === Relationship.FAMILY
    ? t.tf('relationship_family')
    : itemOf(t.ta('relationships'), RELATIONSHIPS.indexOf(relationship));

export const premiumPlanName = (t: UiText, plan: PremiumPlan): string =>
  itemOf(t.ta('premium_plans'), PREMIUM_PLANS.indexOf(plan));
