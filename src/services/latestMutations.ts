/** Complete draft snapshots can replace a waiting snapshot while one write runs.
 * Keep at most one active and one waiting task; callers share acknowledgement.
 */
export function createLatestMutationQueue() {
  let active: Promise<void> | null = null;
  let waiting: (() => Promise<unknown>) | null = null;
  return (task: () => Promise<unknown>): Promise<void> => {
    waiting = task;
    if (active) return active;
    active = Promise.resolve().then(async () => {
      try {
        while (waiting) {
          const next = waiting; waiting = null;
          await next();
        }
      } catch (error) { waiting = null; throw error; }
      finally { active = null; }
    });
    return active;
  };
}
