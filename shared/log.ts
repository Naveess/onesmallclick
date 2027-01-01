// The mission log's types (GET /api/log), shared by the Worker and the log page (prompt 344).

export interface LogStats {
  /** Daily votes the crew decided (days nobody voted don't count). */
  votes: number;
  goals: number;
  milestones: number;
  /** Times someone woke the idle probe. */
  woken: number;
  /** Who woke it most, up to three. */
  wakers: { name: string; n: number }[];
}
