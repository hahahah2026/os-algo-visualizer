/**
 * CPU Scheduling Algorithms
 *
 * Implements FCFS, RR (Round Robin), SJF (Preemptive), and HRRN scheduling
 * algorithms. Each function takes a list of process inputs and returns
 * a complete simulation result with Gantt chart timeline and computed metrics.
 */

/** Input process structure (from user input table) */
export interface ProcessInput {
  pid: string;
  arrivalTime: number;
  serviceTime: number;
}

/** A single block in the Gantt chart timeline */
export interface TimelineBlock {
  pid: string;
  start: number;
  end: number;
  color: string;
}

/** Process result with computed timing metrics */
export interface ProcessResult {
  pid: string;
  arrivalTime: number;
  serviceTime: number;
  completionTime: number;
  turnaroundTime: number;
  waitingTime: number;
  weightedTurnaroundTime: number;
}

/** Full scheduling algorithm result */
export interface SchedulingResult {
  schedule: TimelineBlock[];
  processes: ProcessResult[];
  avgTurnaround: number;
  avgWeightedTurnaround: number;
  avgWaitingTime: number;
}

/** Vibe colors for process blocks in Gantt chart */
const VIBE_COLORS = [
  '#FACC15', // vibe-yellow
  '#FB923C', // vibe-orange
  '#F472B6', // vibe-pink
  '#A78BFA', // vibe-purple
  '#3B82F6', // vibe-blue
  '#4ADE80', // vibe-green
  '#EF4444', // vibe-red
];

/** Get a consistent color for a process by its index */
function getProcessColor(index: number): string {
  return VIBE_COLORS[index % VIBE_COLORS.length];
}

/** Compute derived metrics (TAT, WT, weighted TAT) from completion time */
function computeMetrics(
  inputs: ProcessInput[],
  completionMap: Map<string, number>,
): {
  processes: ProcessResult[];
  avgTurnaround: number;
  avgWeightedTurnaround: number;
  avgWaitingTime: number;
} {
  const processes: ProcessResult[] = inputs.map((p) => {
    const ct = completionMap.get(p.pid) ?? 0;
    const tat = ct - p.arrivalTime;
    const wt = tat - p.serviceTime;
    const wtat = p.serviceTime > 0 ? tat / p.serviceTime : 0;
    return {
      pid: p.pid,
      arrivalTime: p.arrivalTime,
      serviceTime: p.serviceTime,
      completionTime: ct,
      turnaroundTime: tat,
      waitingTime: wt,
      weightedTurnaroundTime: wtat,
    };
  });

  const n = processes.length;
  const avgTurnaround =
    n > 0 ? processes.reduce((s, p) => s + p.turnaroundTime, 0) / n : 0;
  const avgWeightedTurnaround =
    n > 0
      ? processes.reduce((s, p) => s + p.weightedTurnaroundTime, 0) / n
      : 0;
  const avgWaitingTime =
    n > 0 ? processes.reduce((s, p) => s + p.waitingTime, 0) / n : 0;

  return { processes, avgTurnaround, avgWeightedTurnaround, avgWaitingTime };
}

// ---------------------------------------------------------------------------
// 1. FCFS (First-Come-First-Served) — Non-preemptive
//    Sort processes by arrival time, execute each to completion in order.
// ---------------------------------------------------------------------------
export function fcfs(inputs: ProcessInput[]): SchedulingResult {
  // Sort by arrival time; tie-break by original PID order
  const sorted = [...inputs].sort(
    (a, b) => a.arrivalTime - b.arrivalTime || a.pid.localeCompare(b.pid),
  );

  const pidIndexMap = new Map(inputs.map((p, i) => [p.pid, i]));
  const schedule: TimelineBlock[] = [];
  const completionMap = new Map<string, number>();

  let currentTime = 0;

  for (const proc of sorted) {
    // If CPU is idle (no process arrived yet), jump to arrival time
    if (currentTime < proc.arrivalTime) {
      // Record idle block
      schedule.push({
        pid: '-Idle-',
        start: currentTime,
        end: proc.arrivalTime,
        color: '#27272A',
      });
      currentTime = proc.arrivalTime;
    }

    const start = currentTime;
    const end = start + proc.serviceTime;
    const colorIndex = pidIndexMap.get(proc.pid) ?? 0;

    schedule.push({
      pid: proc.pid,
      start,
      end,
      color: getProcessColor(colorIndex),
    });

    completionMap.set(proc.pid, end);
    currentTime = end;
  }

  const metrics = computeMetrics(inputs, completionMap);

  return {
    schedule,
    processes: metrics.processes,
    avgTurnaround: metrics.avgTurnaround,
    avgWeightedTurnaround: metrics.avgWeightedTurnaround,
    avgWaitingTime: metrics.avgWaitingTime,
  };
}

// ---------------------------------------------------------------------------
// 2. RR (Round Robin) — Preemptive
//    Each process gets a time quantum. If not finished, goes to back of queue.
// ---------------------------------------------------------------------------
export function rr(
  inputs: ProcessInput[],
  quantum: number,
): SchedulingResult {
  const pidIndexMap = new Map(inputs.map((p, i) => [p.pid, i]));

  // Sort by arrival time to handle initial queue population
  const sorted = [...inputs].sort(
    (a, b) => a.arrivalTime - b.arrivalTime || a.pid.localeCompare(b.pid),
  );

  // Remaining burst times
  const remainingMap = new Map<string, number>();
  sorted.forEach((p) => remainingMap.set(p.pid, p.serviceTime));

  const schedule: TimelineBlock[] = [];
  const completionMap = new Map<string, number>();

  let currentTime = 0;
  let procIndex = 0;
  const readyQueue: string[] = [];

  // Process arrivals and execution until all done
  // We track which processes have arrived and been added to the ready queue
  const arrived = new Set<string>();

  // Add initially arrived processes
  while (
    procIndex < sorted.length &&
    sorted[procIndex].arrivalTime <= currentTime
  ) {
    if (!arrived.has(sorted[procIndex].pid)) {
      readyQueue.push(sorted[procIndex].pid);
      arrived.add(sorted[procIndex].pid);
    }
    procIndex++;
  }

  // If no processes arrived at time 0, jump to first arrival
  if (readyQueue.length === 0 && sorted.length > 0) {
    currentTime = sorted[0].arrivalTime;
    readyQueue.push(sorted[0].pid);
    arrived.add(sorted[0].pid);
    procIndex = 1;
  }

  while (readyQueue.length > 0) {
    const pid = readyQueue.shift()!;
    const proc = sorted.find((p) => p.pid === pid);
    if (!proc) continue;

    const remaining = remainingMap.get(pid) ?? 0;
    const execTime = Math.min(remaining, quantum);

    // Check for idle gap before this process runs
    // Add any newly arrived processes during this time window
    const runStart = currentTime;
    const runEnd = runStart + execTime;

    schedule.push({
      pid,
      start: runStart,
      end: runEnd,
      color: getProcessColor(pidIndexMap.get(pid) ?? 0),
    });

    remainingMap.set(pid, remaining - execTime);
    currentTime = runEnd;

    // Mark newly arrived processes during this execution
    while (
      procIndex < sorted.length &&
      sorted[procIndex].arrivalTime <= currentTime
    ) {
      if (!arrived.has(sorted[procIndex].pid)) {
        readyQueue.push(sorted[procIndex].pid);
        arrived.add(sorted[procIndex].pid);
      }
      procIndex++;
    }

    if ((remainingMap.get(pid) ?? 0) > 0) {
      // Process not finished, push back to ready queue
      readyQueue.push(pid);
    } else {
      // Process completed
      completionMap.set(pid, currentTime);
    }
  }

  // Fill in completion times for processes that completed at time 0 (edge case)
  inputs.forEach((p) => {
    if (!completionMap.has(p.pid)) {
      completionMap.set(p.pid, currentTime);
    }
  });

  const metrics = computeMetrics(inputs, completionMap);

  return {
    schedule,
    processes: metrics.processes,
    avgTurnaround: metrics.avgTurnaround,
    avgWeightedTurnaround: metrics.avgWeightedTurnaround,
    avgWaitingTime: metrics.avgWaitingTime,
  };
}

// ---------------------------------------------------------------------------
// 3. SJF (Shortest Job First) — Preemptive version
//    At each arrival/completion, select process with shortest remaining time.
//    Preempt if newly arrived process has shorter remaining time.
// ---------------------------------------------------------------------------
export function sjf(inputs: ProcessInput[]): SchedulingResult {
  const pidIndexMap = new Map(inputs.map((p, i) => [p.pid, i]));
  const sorted = [...inputs].sort(
    (a, b) => a.arrivalTime - b.arrivalTime || a.pid.localeCompare(b.pid),
  );

  const remainingMap = new Map<string, number>();
  sorted.forEach((p) => remainingMap.set(p.pid, p.serviceTime));

  const schedule: TimelineBlock[] = [];
  const completionMap = new Map<string, number>();

  let currentTime = 0;
  let completedCount = 0;
  const n = sorted.length;

  // Track which processes have arrived
  const arrived = new Set<string>();
  let nextArrivalIndex = 0;

  // Find first arrival time
  if (sorted.length > 0) {
    currentTime = sorted[0].arrivalTime;
  }

  // Add all processes arriving at or before currentTime
  while (
    nextArrivalIndex < sorted.length &&
    sorted[nextArrivalIndex].arrivalTime <= currentTime
  ) {
    arrived.add(sorted[nextArrivalIndex].pid);
    nextArrivalIndex++;
  }

  let currentPid: string | null = null;
  let blockStart = currentTime;

  while (completedCount < n) {
    // Pick the process with shortest remaining time from arrived set
    let shortestPid: string | null = null;
    let shortestRemaining = Infinity;

    for (const pid of arrived) {
      const rem = remainingMap.get(pid) ?? 0;
      if (rem > 0 && rem < shortestRemaining) {
        shortestRemaining = rem;
        shortestPid = pid;
      }
    }

    if (shortestPid === null) {
      // No process ready — jump to next arrival
      if (nextArrivalIndex < sorted.length) {
        // Record idle block
        if (currentTime < sorted[nextArrivalIndex].arrivalTime) {
          schedule.push({
            pid: '-Idle-',
            start: currentTime,
            end: sorted[nextArrivalIndex].arrivalTime,
            color: '#27272A',
          });
        }
        currentTime = sorted[nextArrivalIndex].arrivalTime;
        while (
          nextArrivalIndex < sorted.length &&
          sorted[nextArrivalIndex].arrivalTime <= currentTime
        ) {
          arrived.add(sorted[nextArrivalIndex].pid);
          nextArrivalIndex++;
        }
        blockStart = currentTime;
        continue;
      }
      break;
    }

    // Calculate time until next arrival (potential preemption point)
    let nextArrivalTime = Infinity;
    if (nextArrivalIndex < sorted.length) {
      nextArrivalTime = sorted[nextArrivalIndex].arrivalTime;
    }

    const remaining = remainingMap.get(shortestPid) ?? 0;
    const timeToNextArrival = nextArrivalTime - currentTime;

    // Run until either: process finishes, or next arrival (which might preempt)
    let execTime = remaining;
    if (nextArrivalTime <= currentTime + remaining) {
      // There will be an arrival before this process finishes
      // But only preempt if the new arrival has shorter remaining time
      execTime = timeToNextArrival;
    }

    if (currentPid !== null && currentPid !== shortestPid) {
      // Context switch — finalize previous block
      blockStart = currentTime;
    }
    currentPid = shortestPid;

    const runStart = currentTime;
    const runEnd = runStart + execTime;

    remainingMap.set(shortestPid, remaining - execTime);
    currentTime = runEnd;

    // Check if process completed
    if ((remainingMap.get(shortestPid) ?? 0) === 0) {
      completionMap.set(shortestPid, runEnd);
      completedCount++;

      schedule.push({
        pid: shortestPid,
        start: blockStart,
        end: runEnd,
        color: getProcessColor(pidIndexMap.get(shortestPid) ?? 0),
      });
      currentPid = null;
      blockStart = runEnd;
    } else {
      // Check arrivals to see if we need to preempt
      // Add newly arrived processes
      const preArrivalIndex = nextArrivalIndex;
      while (
        nextArrivalIndex < sorted.length &&
        sorted[nextArrivalIndex].arrivalTime <= currentTime
      ) {
        arrived.add(sorted[nextArrivalIndex].pid);
        nextArrivalIndex++;
      }

      // Check if any newly arrived process has shorter remaining time
      let shouldPreempt = false;
      for (let i = preArrivalIndex; i < nextArrivalIndex; i++) {
        const newPid = sorted[i].pid;
        const newRem = remainingMap.get(newPid) ?? Infinity;
        const currentRem = remainingMap.get(shortestPid) ?? Infinity;
        if (newRem < currentRem) {
          shouldPreempt = true;
        }
      }

      // Also check ALL arrived processes (not just new ones)
      for (const pid of arrived) {
        if (pid === shortestPid) continue;
        const otherRem = remainingMap.get(pid) ?? Infinity;
        const currentRem = remainingMap.get(shortestPid) ?? Infinity;
        if (otherRem > 0 && otherRem < currentRem) {
          shouldPreempt = true;
        }
      }

      if (shouldPreempt) {
        schedule.push({
          pid: shortestPid,
          start: blockStart,
          end: runEnd,
          color: getProcessColor(pidIndexMap.get(shortestPid) ?? 0),
        });
        currentPid = null;
        blockStart = runEnd;
      }
    }

    // Add newly arrived processes at current time
    while (
      nextArrivalIndex < sorted.length &&
      sorted[nextArrivalIndex].arrivalTime <= currentTime
    ) {
      arrived.add(sorted[nextArrivalIndex].pid);
      nextArrivalIndex++;
    }
  }

  const metrics = computeMetrics(inputs, completionMap);

  return {
    schedule,
    processes: metrics.processes,
    avgTurnaround: metrics.avgTurnaround,
    avgWeightedTurnaround: metrics.avgWeightedTurnaround,
    avgWaitingTime: metrics.avgWaitingTime,
  };
}

// ---------------------------------------------------------------------------
// 4. HRRN (Highest Response Ratio Next) — Non-preemptive
//    Response Ratio = (Waiting Time + Service Time) / Service Time
//    Select process with highest response ratio when current completes.
// ---------------------------------------------------------------------------
export function hrrn(inputs: ProcessInput[]): SchedulingResult {
  const pidIndexMap = new Map(inputs.map((p, i) => [p.pid, i]));
  const sorted = [...inputs].sort(
    (a, b) => a.arrivalTime - b.arrivalTime || a.pid.localeCompare(b.pid),
  );

  const remainingSet = new Set<string>(sorted.map((p) => p.pid));
  const serviceMap = new Map<string, number>();
  sorted.forEach((p) => serviceMap.set(p.pid, p.serviceTime));

  const schedule: TimelineBlock[] = [];
  const completionMap = new Map<string, number>();

  let currentTime = 0;
  let completedCount = 0;
  const n = sorted.length;

  // Find first arrival time
  if (sorted.length > 0) {
    currentTime = sorted[0].arrivalTime;
  }

  while (completedCount < n) {
    // Find all processes that have arrived and not yet completed
    const ready = sorted.filter(
      (p) => p.arrivalTime <= currentTime && remainingSet.has(p.pid),
    );

    if (ready.length === 0) {
      // No process ready, jump to next arrival
      const nextProc = sorted.find((p) => remainingSet.has(p.pid));
      if (nextProc) {
        if (currentTime < nextProc.arrivalTime) {
          schedule.push({
            pid: '-Idle-',
            start: currentTime,
            end: nextProc.arrivalTime,
            color: '#27272A',
          });
        }
        currentTime = nextProc.arrivalTime;
      }
      continue;
    }

    // Calculate response ratio for each ready process
    let bestPid: string | null = null;
    let bestRatio = -Infinity;

    for (const proc of ready) {
      const waitingTime = currentTime - proc.arrivalTime;
      const ratio =
        (waitingTime + proc.serviceTime) / proc.serviceTime;
      if (ratio > bestRatio) {
        bestRatio = ratio;
        bestPid = proc.pid;
      }
    }

    if (bestPid) {
      const proc = sorted.find((p) => p.pid === bestPid)!;
      const start = currentTime;
      const end = start + proc.serviceTime;

      schedule.push({
        pid: proc.pid,
        start,
        end,
        color: getProcessColor(pidIndexMap.get(proc.pid) ?? 0),
      });

      completionMap.set(proc.pid, end);
      remainingSet.delete(proc.pid);
      currentTime = end;
      completedCount++;
    }
  }

  const metrics = computeMetrics(inputs, completionMap);

  return {
    schedule,
    processes: metrics.processes,
    avgTurnaround: metrics.avgTurnaround,
    avgWeightedTurnaround: metrics.avgWeightedTurnaround,
    avgWaitingTime: metrics.avgWaitingTime,
  };
}
