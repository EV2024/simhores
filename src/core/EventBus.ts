type EventCallback<T = unknown> = (payload: T) => void;

export interface SimulatorEvents {
  'device:status': { status: string; deviceType: string; message?: string };
  'horse:gaitChanged': { from: string; to: string };
  'horse:jumpPhaseChanged': { phase: string; obstacleId?: string };
  'horse:hoofbeat': { leg: 'FL' | 'FR' | 'BL' | 'BR'; intensity: number };
  'horse:obstacleCleared': { obstacleId: string; clean: boolean };
  'training:objectiveCompleted': { objectiveId: string };
  'training:lessonFinished': { lessonId: string; passed: boolean };
}

export class EventBus {
  private listeners = new Map<keyof SimulatorEvents, Set<EventCallback<unknown>>>();

  on<K extends keyof SimulatorEvents>(
    event: K,
    callback: EventCallback<SimulatorEvents[K]>
  ): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(callback as EventCallback<unknown>);
    return () => {
      set?.delete(callback as EventCallback<unknown>);
    };
  }

  emit<K extends keyof SimulatorEvents>(event: K, payload: SimulatorEvents[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const cb of set) {
      cb(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const globalEventBus = new EventBus();
