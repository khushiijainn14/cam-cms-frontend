import { Injectable } from '@angular/core';

export interface TemplateState {
  sections: any[];
  pages: any[];
  tempName: string;
  currentPageId: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class HistoryService {
  private past: TemplateState[] = [];
  private present: TemplateState | null = null;
  private future: TemplateState[] = [];
  private readonly LIMIT = 50;

  constructor() {}

  /**
   * Saves the current state to history.
   * Clones the state to ensure history is immutable.
   */
  push(state: TemplateState) {
    if (this.present) {
      this.past.push(this.present);
      if (this.past.length > this.LIMIT) {
        this.past.shift();
      }
    }
    
    this.present = this.clone(state);
    this.future = []; // Clear future on new action
  }

  undo(): TemplateState | null {
    if (this.past.length === 0) return null;

    const previous = this.past.pop()!;
    if (this.present) {
      this.future.push(this.present);
    }
    this.present = previous;
    return this.clone(this.present);
  }

  redo(): TemplateState | null {
    if (this.future.length === 0) return null;

    const next = this.future.pop()!;
    if (this.present) {
      this.past.push(this.present);
    }
    this.present = next;
    return this.clone(this.present);
  }

  clear() {
    this.past = [];
    this.present = null;
    this.future = [];
  }

  private clone(state: TemplateState): TemplateState {
    return JSON.parse(JSON.stringify(state));
  }
}
