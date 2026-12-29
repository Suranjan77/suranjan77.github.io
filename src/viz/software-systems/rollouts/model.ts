/** A fault reported at the end of the watch is visible before the second release. */
export function rollout(first: number, wait: number, fault: number) {
  const later = wait < fault ? 100 - first : 0;
  return { first, later, affected: first + later, protected: 100 - first - later };
}
