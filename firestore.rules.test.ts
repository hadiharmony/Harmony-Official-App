/**
 * Security Rule Verification Suite — Harmony Interior
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Product Creation',
    operation: 'create',
    path: '/products/roller-spoof',
    auth: null,
    payload: { name: 'Spoof Blinds', published: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoof',
    operation: 'create',
    path: '/products/spoof-1',
    auth: { uid: 'u1', email: 'xanmori86@gmail.com', email_verified: false },
    payload: { name: 'Spoof Blinds', published: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Field Injection on Product Create',
    operation: 'create',
    path: '/products/roller-shadow',
    auth: { uid: 'admin1', email: 'xanmori86@gmail.com', email_verified: true },
    payload: {
      name: 'Roller Blinds',
      isVerifiedOverride: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Path ID Poisoning',
    operation: 'create',
    path: '/products/bad$id!chars',
    auth: { uid: 'admin1', email: 'xanmori86@gmail.com', email_verified: true },
    payload: { name: 'Roller Blinds' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Orphaned Portfolio Record',
    operation: 'create',
    path: '/portfolioItems/orphan-1',
    auth: { uid: 'admin1', email: 'xanmori86@gmail.com', email_verified: true },
    payload: { productId: 'missing-product-id', title: 'Orphan Project' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Immutable ownerId Tampering',
    operation: 'update',
    path: '/products/roller-blinds',
    auth: { uid: 'admin1', email: 'xanmori86@gmail.com', email_verified: true },
    payload: { ownerId: 'attacker-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/fabrics/dimout-1',
    auth: { uid: 'admin1', email: 'xanmori86@gmail.com', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Array Overflow DoS',
    operation: 'create',
    path: '/products/overflow-1',
    auth: { uid: 'admin1', email: 'xanmori86@gmail.com', email_verified: true },
    payload: {
      highlights: Array.from({ length: 15 }, (_, i) => `Feature ${i}`),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value Poisoning on Fabric Price Update',
    operation: 'update',
    path: '/fabrics/dimout-1',
    auth: { uid: 'admin1', email: 'xanmori86@gmail.com', email_verified: true },
    payload: { pricePerSqm: -100 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'PII Blanket Read on Admins',
    operation: 'get',
    path: '/admins/admin1',
    auth: { uid: 'regular-user', email: 'visitor@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Self-Assigned Admin Escalation',
    operation: 'create',
    path: '/admins/regular-user',
    auth: { uid: 'regular-user', email: 'visitor@example.com', email_verified: true },
    payload: { uid: 'regular-user', email: 'visitor@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unpublished Draft Scraping',
    operation: 'get',
    path: '/products/draft-product',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
];
