/**
 * Disk Scheduling Algorithms
 *
 * Implements SSTF (Shortest Seek Time First) and SCAN (Elevator Algorithm)
 * for disk arm scheduling simulation.
 */

/** A single step in the disk head movement */
export interface DiskStep {
  from: number;
  to: number;
  distance: number;
}

/** Full disk scheduling algorithm result */
export interface DiskSchedulingResult {
  sequence: number[];
  totalMovement: number;
  steps: DiskStep[];
}

// ---------------------------------------------------------------------------
// 1. SSTF (Shortest Seek Time First)
//    From current head position, always serve the nearest request.
//    Greedy approach.
// ---------------------------------------------------------------------------
export function sstf(
  requests: number[],
  headPos: number,
  _maxTrack: number,
): DiskSchedulingResult {
  const pending = new Set<number>(requests);
  const sequence: number[] = [];
  const steps: DiskStep[] = [];
  let totalMovement = 0;
  let current = headPos;

  while (pending.size > 0) {
    // Find the nearest request
    let nearest: number | null = null;
    let minDist = Infinity;

    for (const req of pending) {
      const dist = Math.abs(req - current);
      if (dist < minDist) {
        minDist = dist;
        nearest = req;
      }
    }

    if (nearest === null) break;

    const distance = Math.abs(nearest - current);
    steps.push({ from: current, to: nearest, distance });
    totalMovement += distance;
    sequence.push(nearest);
    pending.delete(nearest);
    current = nearest;
  }

  return { sequence, totalMovement, steps };
}

// ---------------------------------------------------------------------------
// 2. SCAN (Elevator Algorithm)
//    Move in one direction, serving all requests along the way.
//    When reaching the end (0 or max track), reverse direction.
// ---------------------------------------------------------------------------
export function scan(
  requests: number[],
  headPos: number,
  maxTrack: number,
  direction: 'left' | 'right',
): DiskSchedulingResult {
  const pending = [...requests].sort((a, b) => a - b);
  const sequence: number[] = [];
  const steps: DiskStep[] = [];
  let totalMovement = 0;
  let current = headPos;

  // Separate requests by direction relative to head
  const left = pending.filter((r) => r < headPos);
  const right = pending.filter((r) => r >= headPos);

  // Sort left in descending order (closest to head first when going left)
  left.sort((a, b) => b - a);
  // Sort right in ascending order (closest to head first when going right)
  right.sort((a, b) => a - b);

  if (direction === 'right') {
    // Go right first: serve right requests (ascending), then left (descending)
    // First, go to max track serving right requests
    for (const req of right) {
      const distance = Math.abs(req - current);
      steps.push({ from: current, to: req, distance });
      totalMovement += distance;
      sequence.push(req);
      current = req;
    }

    // Go to max track if not already there and there are pending left requests
    if (left.length > 0 && current < maxTrack) {
      const distance = Math.abs(maxTrack - current);
      steps.push({ from: current, to: maxTrack, distance });
      totalMovement += distance;
      current = maxTrack;
    }

    // Then go left serving left requests in descending order
    for (const req of left) {
      const distance = Math.abs(current - req);
      steps.push({ from: current, to: req, distance });
      totalMovement += distance;
      sequence.push(req);
      current = req;
    }
  } else {
    // Go left first: serve left requests (descending), then right (ascending)
    for (const req of left) {
      const distance = Math.abs(current - req);
      steps.push({ from: current, to: req, distance });
      totalMovement += distance;
      sequence.push(req);
      current = req;
    }

    // Go to track 0 if not already there and there are pending right requests
    if (right.length > 0 && current > 0) {
      const distance = Math.abs(current - 0);
      steps.push({ from: current, to: 0, distance });
      totalMovement += distance;
      current = 0;
    }

    // Then go right serving right requests in ascending order
    for (const req of right) {
      const distance = Math.abs(req - current);
      steps.push({ from: current, to: req, distance });
      totalMovement += distance;
      sequence.push(req);
      current = req;
    }
  }

  return { sequence, totalMovement, steps };
}
