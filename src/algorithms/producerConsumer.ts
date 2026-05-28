/**
 * Producer-Consumer Synchronization Algorithm
 *
 * Implements the classic bounded-buffer problem using semaphores:
 * - mutex: binary semaphore for mutual exclusion (0 or 1)
 * - empty: counting semaphore tracking empty buffer slots
 * - full:  counting semaphore tracking filled buffer slots
 *
 * Special Rule: A consumer must consecutively take `n` products before
 * another consumer can take products. This is tracked via a "consumer lock"
 * that grants exclusive consumption rights.
 */

/** Thread status states */
export type ThreadStatus = 'IDLE' | 'PRODUCING' | 'CONSUMING' | 'WAITING';

/** Buffer cell state */
export type CellState = 'EMPTY' | 'FULL' | 'ACTIVE_PRODUCE' | 'ACTIVE_CONSUME';

/** Thread info (Producer or Consumer) */
export interface Thread {
  id: string;
  type: 'producer' | 'consumer';
  status: ThreadStatus;
  progress: number; // 0-100 progress for current action
  targetSlot: number; // slot being operated on, -1 if none
}

/** Buffer cell */
export interface BufferCell {
  index: number;
  state: CellState;
  itemId: string | null; // e.g., "P1-3" = Producer 1's 3rd item
}

/** Semaphore state */
export interface SemaphoreState {
  mutex: number; // 0 = locked, 1 = available
  empty: number; // count of empty slots
  full: number;  // count of filled slots
}

/** Event log entry */
export interface LogEvent {
  id: number;
  timestamp: number;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'semaphore';
}

/** Simulation configuration */
export interface SimulationConfig {
  bufferSize: number;
  producerCount: number;
  consumerCount: number;
  consecutiveCount: number; // n: consecutive items a consumer must take
  productionSpeed: number;  // ms per production
  consumptionSpeed: number; // ms per consumption
  stepMode: boolean;
}

/** Complete simulation state */
export interface SimulationState {
  buffer: BufferCell[];
  threads: Thread[];
  semaphores: SemaphoreState;
  logs: LogEvent[];
  isRunning: boolean;
  isPaused: boolean;
  itemCounter: number; // global counter for unique item IDs
  consumerLock: string | null; // which consumer currently has exclusive rights
  consumerItemsTaken: number; // how many items current consumer has taken
  nextLogId: number;
}

/** Create default simulation configuration */
export function createDefaultConfig(): SimulationConfig {
  return {
    bufferSize: 6,
    producerCount: 2,
    consumerCount: 2,
    consecutiveCount: 2,
    productionSpeed: 1000,
    consumptionSpeed: 1000,
    stepMode: false,
  };
}

/** Initialize simulation state from config */
export function initializeState(config: SimulationConfig): SimulationState {
  const buffer: BufferCell[] = Array.from({ length: config.bufferSize }, (_, i) => ({
    index: i,
    state: 'EMPTY',
    itemId: null,
  }));

  const threads: Thread[] = [];

  for (let i = 0; i < config.producerCount; i++) {
    threads.push({
      id: `P${i + 1}`,
      type: 'producer',
      status: 'IDLE',
      progress: 0,
      targetSlot: -1,
    });
  }

  for (let i = 0; i < config.consumerCount; i++) {
    threads.push({
      id: `C${i + 1}`,
      type: 'consumer',
      status: 'IDLE',
      progress: 0,
      targetSlot: -1,
    });
  }

  return {
    buffer,
    threads,
    semaphores: {
      mutex: 1,
      empty: config.bufferSize,
      full: 0,
    },
    logs: [],
    isRunning: false,
    isPaused: false,
    itemCounter: 0,
    consumerLock: null,
    consumerItemsTaken: 0,
    nextLogId: 0,
  };
}

/** Add a log event to state (returns new state) */
export function addLog(
  state: SimulationState,
  message: string,
  type: LogEvent['type'] = 'info'
): SimulationState {
  const event: LogEvent = {
    id: state.nextLogId,
    timestamp: Date.now(),
    message,
    type,
  };
  return {
    ...state,
    logs: [event, ...state.logs].slice(0, 200), // keep last 200
    nextLogId: state.nextLogId + 1,
  };
}

/** Find next empty slot in buffer, -1 if full */
export function findEmptySlot(buffer: BufferCell[]): number {
  for (const cell of buffer) {
    if (cell.state === 'EMPTY') return cell.index;
  }
  return -1;
}

/** Find next filled slot in buffer, -1 if empty */
export function findFullSlot(buffer: BufferCell[]): number {
  for (const cell of buffer) {
    if (cell.state === 'FULL') return cell.index;
  }
  return -1;
}

/** Get idle producer threads */
export function getIdleProducers(threads: Thread[]): Thread[] {
  return threads.filter((t) => t.type === 'producer' && t.status === 'IDLE');
}

/** Get idle consumer threads */
export function getIdleConsumers(threads: Thread[]): Thread[] {
  return threads.filter((t) => t.type === 'consumer' && t.status === 'IDLE');
}

/** Check if any producer is currently active */
export function hasActiveProducer(threads: Thread[]): boolean {
  return threads.some((t) => t.type === 'producer' && (t.status === 'PRODUCING' || t.status === 'WAITING'));
}

/** Check if any consumer is currently active */
export function hasActiveConsumer(threads: Thread[]): boolean {
  return threads.some((t) => t.type === 'consumer' && (t.status === 'CONSUMING' || t.status === 'WAITING'));
}

/** Check if a specific consumer can start consuming (consecutive rule) */
export function canConsumerStart(
  consumerId: string,
  state: SimulationState,
  config: SimulationConfig
): boolean {
  // If no one has the lock, this consumer can start
  if (state.consumerLock === null) return true;
  // If this consumer already has the lock
  if (state.consumerLock === consumerId) return true;
  // Another consumer has the lock - can't start
  return false;
}

/** P operation (wait) on a semaphore - returns true if successful */
export function waitSemaphore(
  state: SimulationState,
  semName: 'mutex' | 'empty' | 'full'
): { success: boolean; newState: SimulationState } {
  if (state.semaphores[semName] > 0) {
    const newSemaphores = { ...state.semaphores, [semName]: state.semaphores[semName] - 1 };
    return {
      success: true,
      newState: { ...state, semaphores: newSemaphores },
    };
  }
  return { success: false, newState: state };
}

/** V operation (signal) on a semaphore */
export function signalSemaphore(
  state: SimulationState,
  semName: 'mutex' | 'empty' | 'full'
): SimulationState {
  return {
    ...state,
    semaphores: {
      ...state.semaphores,
      [semName]: state.semaphores[semName] + 1,
    },
  };
}

/** Execute one simulation step - tries to advance producers and consumers */
export function simulationStep(
  state: SimulationState,
  config: SimulationConfig
): { newState: SimulationState; actions: string[] } {
  let s = { ...state };
  const actions: string[] = [];

  // --- Try to start producers ---
  const idleProducers = getIdleProducers(s.threads);
  for (const producer of idleProducers) {
    // Try P(empty)
    const emptyResult = waitSemaphore(s, 'empty');
    if (!emptyResult.success) {
      s = addLog(s, `Producer ${producer.id} waiting (no empty slots)`, 'warning');
      s = setThreadStatus(s, producer.id, 'WAITING');
      actions.push(`producer-${producer.id}-wait-empty`);
      continue;
    }
    s = emptyResult.newState;

    // Try P(mutex)
    const mutexResult = waitSemaphore(s, 'mutex');
    if (!mutexResult.success) {
      // Release empty since we couldn't get mutex
      s = signalSemaphore(s, 'empty');
      s = addLog(s, `Producer ${producer.id} waiting for mutex`, 'warning');
      s = setThreadStatus(s, producer.id, 'WAITING');
      actions.push(`producer-${producer.id}-wait-mutex`);
      continue;
    }
    s = mutexResult.newState;

    // Find empty slot
    const slotIdx = findEmptySlot(s.buffer);
    if (slotIdx === -1) {
      // Shouldn't happen if empty semaphore was > 0, but handle gracefully
      s = signalSemaphore(s, 'mutex');
      s = signalSemaphore(s, 'empty');
      continue;
    }

    // Start producing
    const itemId = `${producer.id}-${s.itemCounter + 1}`;
    s = addLog(
      s,
      `Producer ${producer.id} P(empty): ${s.semaphores.empty + 1}→${s.semaphores.empty}, P(mutex): ${s.semaphores.mutex + 1}→${s.semaphores.mutex}, producing ${itemId} at slot ${slotIdx}`,
      'semaphore'
    );
    s = setThreadStatus(s, producer.id, 'PRODUCING', slotIdx);
    s = setCellState(s, slotIdx, 'ACTIVE_PRODUCE', itemId);
    s = { ...s, itemCounter: s.itemCounter + 1 };
    actions.push(`producer-${producer.id}-start-${slotIdx}`);
    break; // Only start one producer per step to avoid chaos
  }

  // --- Try to start consumers ---
  const idleConsumers = getIdleConsumers(s.threads);
  for (const consumer of idleConsumers) {
    // Check consecutive consumption rule
    if (!canConsumerStart(consumer.id, s, config)) {
      const lockHolder = s.consumerLock;
      s = addLog(
        s,
        `Consumer ${consumer.id} waiting (needs ${config.consecutiveCount} consecutive, ${lockHolder} has lock)`,
        'warning'
      );
      s = setThreadStatus(s, consumer.id, 'WAITING');
      actions.push(`consumer-${consumer.id}-wait-lock`);
      continue;
    }

    // Try P(full)
    const fullResult = waitSemaphore(s, 'full');
    if (!fullResult.success) {
      s = addLog(s, `Consumer ${consumer.id} waiting (no filled slots)`, 'warning');
      s = setThreadStatus(s, consumer.id, 'WAITING');
      actions.push(`consumer-${consumer.id}-wait-full`);
      continue;
    }
    s = fullResult.newState;

    // Try P(mutex)
    const mutexResult = waitSemaphore(s, 'mutex');
    if (!mutexResult.success) {
      s = signalSemaphore(s, 'full');
      s = addLog(s, `Consumer ${consumer.id} waiting for mutex`, 'warning');
      s = setThreadStatus(s, consumer.id, 'WAITING');
      actions.push(`consumer-${consumer.id}-wait-mutex`);
      continue;
    }
    s = mutexResult.newState;

    // Find filled slot
    const slotIdx = findFullSlot(s.buffer);
    if (slotIdx === -1) {
      s = signalSemaphore(s, 'mutex');
      s = signalSemaphore(s, 'full');
      continue;
    }

    // Grant consumer lock if not held
    if (s.consumerLock === null) {
      s = { ...s, consumerLock: consumer.id, consumerItemsTaken: 0 };
    }

    // Start consuming
    const itemId = s.buffer[slotIdx].itemId;
    s = addLog(
      s,
      `Consumer ${consumer.id} P(full): ${s.semaphores.full + 1}→${s.semaphores.full}, P(mutex): ${s.semaphores.mutex + 1}→${s.semaphores.mutex}, consuming ${itemId} from slot ${slotIdx}`,
      'semaphore'
    );
    s = setThreadStatus(s, consumer.id, 'CONSUMING', slotIdx);
    s = setCellState(s, slotIdx, 'ACTIVE_CONSUME', itemId);
    actions.push(`consumer-${consumer.id}-start-${slotIdx}`);
    break; // Only start one consumer per step
  }

  return { newState: s, actions };
}

/** Update progress of active threads, complete actions when progress reaches 100 */
export function updateProgress(
  state: SimulationState,
  config: SimulationConfig,
  deltaMs: number
): SimulationState {
  let s = { ...state };

  for (let i = 0; i < s.threads.length; i++) {
    const thread = s.threads[i];
    if (thread.status === 'PRODUCING') {
      const progressInc = (deltaMs / config.productionSpeed) * 100;
      const newProgress = Math.min(thread.progress + progressInc, 100);

      if (newProgress >= 100) {
        // Production complete - release mutex, signal full
        const slotIdx = thread.targetSlot;
        s = signalSemaphore(s, 'mutex');
        s = signalSemaphore(s, 'full');
        s = addLog(
          s,
          `Producer ${thread.id} completed item at slot ${slotIdx}, V(mutex): ${s.semaphores.mutex - 1}→${s.semaphores.mutex}, V(full): ${s.semaphores.full - 1}→${s.semaphores.full}`,
          'success'
        );
        s = setCellState(s, slotIdx, 'FULL', s.buffer[slotIdx].itemId);
        s = setThreadStatus(s, thread.id, 'IDLE', -1);
      } else {
        s = updateThreadProgress(s, thread.id, newProgress);
      }
    } else if (thread.status === 'CONSUMING') {
      const progressInc = (deltaMs / config.consumptionSpeed) * 100;
      const newProgress = Math.min(thread.progress + progressInc, 100);

      if (newProgress >= 100) {
        // Consumption complete - release mutex, signal empty
        const slotIdx = thread.targetSlot;
        const itemId = s.buffer[slotIdx].itemId;
        s = signalSemaphore(s, 'mutex');
        s = signalSemaphore(s, 'empty');

        const newItemsTaken = s.consumerItemsTaken + 1;
        let releaseLock = false;

        // Check if consumer has completed its consecutive requirement
        if (newItemsTaken >= config.consecutiveCount) {
          releaseLock = true;
        }

        // Also release lock if no more items to consume
        if (s.semaphores.full - 1 <= 0) {
          releaseLock = true;
        }

        s = addLog(
          s,
          `Consumer ${thread.id} consumed ${itemId} from slot ${slotIdx}, V(mutex): ${s.semaphores.mutex - 1}→${s.semaphores.mutex}, V(empty): ${s.semaphores.empty - 1}→${s.semaphores.empty}`,
          'success'
        );
        s = setCellState(s, slotIdx, 'EMPTY', null);
        s = setThreadStatus(s, thread.id, 'IDLE', -1);

        if (releaseLock) {
          s = {
            ...s,
            consumerLock: null,
            consumerItemsTaken: 0,
          };
          if (newItemsTaken >= config.consecutiveCount) {
            s = addLog(
              s,
              `Consumer ${thread.id} completed ${newItemsTaken} consecutive consumptions, releasing lock`,
              'info'
            );
          }
        } else {
          s = { ...s, consumerItemsTaken: newItemsTaken };
        }
      } else {
        s = updateThreadProgress(s, thread.id, newProgress);
      }
    }
  }

  // Reset waiting threads back to idle so they can retry
  s = resetWaitingProducers(s);
  s = resetWaitingConsumers(s, config);

  return s;
}

/** Reset waiting producers to idle if conditions allow */
function resetWaitingProducers(state: SimulationState): SimulationState {
  const threads = state.threads.map((t) => {
    if (t.type === 'producer' && t.status === 'WAITING' && t.progress === 0) {
      return { ...t, status: 'IDLE' as ThreadStatus };
    }
    return t;
  });
  return { ...state, threads };
}

/** Reset waiting consumers to idle if conditions allow */
function resetWaitingConsumers(
  state: SimulationState,
  config: SimulationConfig
): SimulationState {
  const threads = state.threads.map((t) => {
    if (t.type === 'consumer' && t.status === 'WAITING' && t.progress === 0) {
      // Only reset if this consumer could potentially start
      if (canConsumerStart(t.id, state, config)) {
        return { ...t, status: 'IDLE' as ThreadStatus };
      }
    }
    return t;
  });
  return { ...state, threads };
}

/** Set thread status and target slot */
function setThreadStatus(
  state: SimulationState,
  threadId: string,
  status: ThreadStatus,
  targetSlot: number = -1
): SimulationState {
  return {
    ...state,
    threads: state.threads.map((t) =>
      t.id === threadId ? { ...t, status, targetSlot, progress: status === 'IDLE' ? 0 : t.progress } : t
    ),
  };
}

/** Update thread progress */
function updateThreadProgress(
  state: SimulationState,
  threadId: string,
  progress: number
): SimulationState {
  return {
    ...state,
    threads: state.threads.map((t) =>
      t.id === threadId ? { ...t, progress } : t
    ),
  };
}

/** Set buffer cell state */
function setCellState(
  state: SimulationState,
  slotIdx: number,
  cellState: CellState,
  itemId: string | null
): SimulationState {
  return {
    ...state,
    buffer: state.buffer.map((c) =>
      c.index === slotIdx ? { ...c, state: cellState, itemId } : c
    ),
  };
}
