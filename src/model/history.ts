import { Scene, cloneScene } from './schema';

/** Continuous edits (dragging a slider) within this window collapse into one entry. */
const COALESCE_MS = 500;

export class HistoryStack {
  private past: Scene[] = [];
  private future: Scene[] = [];
  private limit = 80;
  private lastKey: string | null = null;
  private lastAt = 0;

  /**
   * `coalesceKey` identifies a continuous gesture (e.g. "prop:scale.x"). Repeated
   * pushes with the same key inside COALESCE_MS keep only the first snapshot, so
   * dragging a slider costs one undo step and one deep clone instead of hundreds.
   */
  push(before: Scene, coalesceKey?: string, now = performance.now()) {
    if (coalesceKey != null && coalesceKey === this.lastKey && now - this.lastAt < COALESCE_MS) {
      this.lastAt = now;
      return;
    }
    this.lastKey = coalesceKey ?? null;
    this.lastAt = now;
    this.past.push(cloneScene(before));
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
  }

  /** Ends the current gesture so the next edit always starts a new undo step. */
  breakCoalescing() {
    this.lastKey = null;
  }

  undo(current: Scene): Scene | null {
    const prev = this.past.pop();
    if (!prev) return null;
    this.future.push(cloneScene(current));
    this.breakCoalescing();
    return prev;
  }

  redo(current: Scene): Scene | null {
    const next = this.future.pop();
    if (!next) return null;
    this.past.push(cloneScene(current));
    this.breakCoalescing();
    return next;
  }

  clear() {
    this.past = [];
    this.future = [];
    this.breakCoalescing();
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }

  /** for diagnostics / the status bar */
  get depth() {
    return this.past.length;
  }
}
