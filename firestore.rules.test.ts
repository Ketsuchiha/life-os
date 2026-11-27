/**
 * Phase 0 Security Test Specification for LifeOS Firestore Rules.
 * Verifies all 12 "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 *
 * Run against Firebase Firestore Emulator with @firebase/rules-unit-testing when testing locally.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actorUid: string | null;
  emailVerified: boolean;
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_SECURITY_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-tenant single document get',
    operation: 'get',
    actorUid: 'user-b',
    emailVerified: true,
    path: '/users/user-a/tasks/t-1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-tenant collection list',
    operation: 'list',
    actorUid: 'user-b',
    emailVerified: true,
    path: '/users/user-a/notes',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity spoofing via mismatched ownerId on create',
    operation: 'create',
    actorUid: 'user-a',
    emailVerified: true,
    path: '/users/user-a/tasks/t-spoof',
    payload: {
      ownerId: 'user-b',
      title: 'Spoofed task',
      category: 'Work',
      priority: 'High',
      dueDate: '2026-11-25',
      completed: false,
      createdAtIso: '2026-11-24',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection on task create',
    operation: 'create',
    actorUid: 'user-a',
    emailVerified: true,
    path: '/users/user-a/tasks/t-ghost',
    payload: {
      ownerId: 'user-a',
      title: 'Task',
      category: 'Personal',
      priority: 'Medium',
      dueDate: '2026-11-25',
      completed: false,
      createdAtIso: '2026-11-24',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow update adding ghost role key on note',
    operation: 'update',
    actorUid: 'user-a',
    emailVerified: true,
    path: '/users/user-a/notes/n-1',
    payload: { role: 'superuser' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Immutable ownerId modification on widget update',
    operation: 'update',
    actorUid: 'user-a',
    emailVerified: true,
    path: '/users/user-a/widgets/w-tasks',
    payload: { ownerId: 'user-b' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client-forged backdated timestamp on create',
    operation: 'create',
    actorUid: 'user-a',
    emailVerified: true,
    path: '/users/user-a/tasks/t-forged-time',
    payload: {
      ownerId: 'user-a',
      title: 'Backdated',
      category: 'Work',
      priority: 'Low',
      dueDate: '2026-11-25',
      completed: false,
      createdAtIso: '2026-11-24',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Document ID poisoning with illegal characters',
    operation: 'create',
    actorUid: 'user-a',
    emailVerified: true,
    path: '/users/user-a/tasks/bad$id!payload',
    payload: { ownerId: 'user-a', title: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Oversized title string exceeding 300 char bound',
    operation: 'create',
    actorUid: 'user-a',
    emailVerified: true,
    path: '/users/user-a/tasks/t-oversize',
    payload: {
      ownerId: 'user-a',
      title: 'A'.repeat(1000),
      category: 'Personal',
      priority: 'Medium',
      dueDate: '2026-11-25',
      completed: false,
      createdAtIso: '2026-11-24',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Invalid enum value poisoning on widget span',
    operation: 'update',
    actorUid: 'user-a',
    emailVerified: true,
    path: '/users/user-a/widgets/w-tasks',
    payload: { span: 99 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unverified email user attempting workspace creation',
    operation: 'create',
    actorUid: 'user-c',
    emailVerified: false,
    path: '/users/user-c',
    payload: { ownerId: 'user-c' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Array element type poisoning on note checklist',
    operation: 'update',
    actorUid: 'user-a',
    emailVerified: true,
    path: '/users/user-a/notes/n-1',
    payload: { checklist: [12345] },
    expected: 'PERMISSION_DENIED',
  },
];
