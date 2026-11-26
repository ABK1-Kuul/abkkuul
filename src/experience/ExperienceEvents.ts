import type { ExperienceEvents } from "./types";

type Listener<K extends keyof ExperienceEvents> = (
  payload: ExperienceEvents[K],
) => void;

export class ExperienceEmitter {
  private listeners: { [K in keyof ExperienceEvents]?: Set<Listener<K>> } = {};

  on<K extends keyof ExperienceEvents>(type: K, listener: Listener<K>) {
    const set: Set<Listener<K>> = this.listeners[type] ?? new Set<Listener<K>>();
    (this.listeners as Record<K, Set<Listener<K>>>)[type] = set;
    set.add(listener);
    return () => {
      set.delete(listener);
    };
  }

  emit<K extends keyof ExperienceEvents>(type: K, payload: ExperienceEvents[K]) {
    const set = this.listeners[type] as Set<Listener<K>> | undefined;
    set?.forEach((listener) => listener(payload));
  }

  clear() {
    this.listeners = {};
  }
}
