import { Scene, cloneScene } from './schema';

export class HistoryStack {
  private past: Scene[] = [];
  private future: Scene[] = [];
  private limit = 80;

  push(before: Scene) {
    this.past.push(cloneScene(before));
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
  }

  undo(current: Scene): Scene | null {
    const prev = this.past.pop();
    if (!prev) return null;
    this.future.push(cloneScene(current));
    return prev;
  }

  redo(current: Scene): Scene | null {
    const next = this.future.pop();
    if (!next) return null;
    this.past.push(cloneScene(current));
    return next;
  }

  clear() {
    this.past = [];
    this.future = [];
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }
}
