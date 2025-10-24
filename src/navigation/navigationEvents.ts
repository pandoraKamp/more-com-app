// Simple event emitter for custom navigation events
type EventCallback = (data?: any) => void;

class NavigationEventEmitter {
  private listeners: Map<string, Set<EventCallback>> = new Map();

  on(event: string, callback: EventCallback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    // Return unsubscribe function
    return () => {
      const eventListeners = this.listeners.get(event);
      if (eventListeners) {
        eventListeners.delete(callback);
      }
    };
  }

  emit(event: string, data?: any) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners && eventListeners.size > 0) {
      eventListeners.forEach((callback, index) => {
        callback(data);
      });
    } else {
      console.warn(`[NavigationEventEmitter] ⚠️  NO LISTENERS for event: "${event}"`);
    }
  }

  off(event: string, callback: EventCallback) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(callback);
    }
  }
}

export const navigationEvents = new NavigationEventEmitter();

// Event types
export const NAVIGATION_EVENTS = {
  GLOBAL_TAB_PRESS: 'globalTabPress',
} as const;
