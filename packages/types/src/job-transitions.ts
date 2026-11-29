import type { JobStatus } from './job';
import type { UserRole } from './user';

/**
 * Job lifecycle state machine (T19).
 * open → matching → assigned → in_progress → completed → reviewed
 * with cancellation paths. SYSTEM handles completed → reviewed.
 */
type Actor = UserRole | 'SYSTEM';

interface Transition {
  to: JobStatus;
  by: Actor[];
}

export const TRANSITION_MAP: Record<JobStatus, Transition[]> = {
  open: [
    { to: 'matching', by: ['CLIENT'] },
    { to: 'cancelled', by: ['CLIENT', 'ADMIN'] },
  ],
  matching: [
    { to: 'assigned', by: ['CLIENT'] },
    { to: 'open', by: ['CLIENT'] },
    { to: 'cancelled', by: ['CLIENT', 'ADMIN'] },
  ],
  assigned: [
    { to: 'in_progress', by: ['WORKER'] },
    { to: 'cancelled', by: ['CLIENT', 'ADMIN'] },
  ],
  in_progress: [
    { to: 'completed', by: ['WORKER'] },
    { to: 'cancelled', by: ['ADMIN'] },
  ],
  completed: [{ to: 'reviewed', by: ['SYSTEM'] }],
  reviewed: [],
  cancelled: [],
};

export interface TransitionCheck {
  valid: boolean;
  error?: string;
}

export function validateTransition(
  current: JobStatus,
  next: JobStatus,
  role: Actor
): TransitionCheck {
  const allowed = TRANSITION_MAP[current] ?? [];
  const match = allowed.find((t) => t.to === next);

  if (!match) {
    return {
      valid: false,
      error: `Transisi status tidak valid: ${current} → ${next}`,
    };
  }
  if (!match.by.includes(role)) {
    return {
      valid: false,
      error: 'Anda tidak memiliki izin untuk mengubah status pekerjaan ini',
    };
  }
  return { valid: true };
}
