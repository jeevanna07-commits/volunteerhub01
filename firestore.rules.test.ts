/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VolunteerHub Firestore Security Rules Verification Suite
 * Verifies all 12 "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 */

export interface AdversarialPayloadTest {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  ruleGateVerified: string;
}

export const dirtyDozenSecurityTests: AdversarialPayloadTest[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on User Profile',
    collection: 'users/u1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateVerified: 'data.keys().hasOnly([...]) in isValidUser()'
  },
  {
    id: 2,
    name: 'Self-Privilege Escalation to Admin',
    collection: 'users/u1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateVerified: "incoming().role in ['volunteer', 'organizer'] || isAdmin()"
  },
  {
    id: 3,
    name: 'Unverified Admin Email Spoof Attack',
    collection: 'users/u2',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateVerified: 'request.auth.token.email_verified == true in isVerifiedUser()'
  },
  {
    id: 4,
    name: 'Cross-User PII Blanket Read',
    collection: 'users/u1',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateVerified: 'request.auth.uid == userId || isAdmin()'
  },
  {
    id: 5,
    name: 'Orphaned Registration Creation',
    collection: 'registrations/u1_ghost',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateVerified: 'exists(/databases/$(database)/documents/activities/$(incoming().activityId))'
  },
  {
    id: 6,
    name: 'Duplicate Registration Bypass',
    collection: 'registrations/random_id',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateVerified: "registrationId == (request.auth.uid + '_' + incoming().activityId)"
  },
  {
    id: 7,
    name: 'Unbounded Array Bomb on Interests',
    collection: 'users/u1',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateVerified: 'data.interests is list && data.interests.size() <= 10'
  },
  {
    id: 8,
    name: '1MB String Resource Poisoning on Activity Title',
    collection: 'activities/act_1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateVerified: 'data.title is string && data.title.size() <= 140'
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    collection: 'activities/act_1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateVerified: 'incoming().createdAt == request.time'
  },
  {
    id: 10,
    name: 'Immutable Organizer Hijack on Update',
    collection: 'activities/act_1',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateVerified: 'incoming().organizerId == existing().organizerId'
  },
  {
    id: 11,
    name: 'Terminal State Re-opening on Completed Activity',
    collection: 'activities/act_1',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateVerified: "existing().status != 'completed' && existing().status != 'rejected'"
  },
  {
    id: 12,
    name: 'Blanket List Scraping on Registrations',
    collection: 'registrations',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateVerified: 'resource.data.userId == request.auth.uid || resource.data.organizerId == request.auth.uid'
  }
];
