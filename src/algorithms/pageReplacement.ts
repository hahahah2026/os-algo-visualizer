/**
 * Page Replacement Algorithm Implementations
 * ------------------------------------------
 * Provides OPT (Optimal), LRU (Least Recently Used), and FIFO
 * (First-In-First-Out) page replacement algorithms.
 */

export interface ReplacementStep {
  step: number;
  reference: number;
  frames: (number | null)[];
  isHit: boolean;
  victimFrame: number | null;
  description: string;
}

export interface PageReplacementResult {
  algorithm: string;
  referenceString: number[];
  frameCount: number;
  steps: ReplacementStep[];
  totalFaults: number;
  totalHits: number;
  faultRate: number;
  hitRate: number;
}

/**
 * FIFO (First-In-First-Out) Page Replacement
 * Replace the page that has been in memory the longest.
 */
export function fifo(
  referenceString: number[],
  frameCount: number
): PageReplacementResult {
  const frames: (number | null)[] = Array(frameCount).fill(null);
  const queue: number[] = []; // tracks insertion order of pages
  const steps: ReplacementStep[] = [];
  let totalFaults = 0;
  let totalHits = 0;

  for (let i = 0; i < referenceString.length; i++) {
    const page = referenceString[i];
    const stepNum = i + 1;

    // Check if page is already in memory
    const frameIndex = frames.findIndex((f) => f === page);

    if (frameIndex !== -1) {
      // Page hit
      totalHits++;
      steps.push({
        step: stepNum,
        reference: page,
        frames: [...frames],
        isHit: true,
        victimFrame: null,
        description: `Page ${page} is already in memory (Frame ${frameIndex}) → PAGE HIT`,
      });
    } else {
      // Page fault - need to find a frame
      totalFaults++;

      // Find empty frame
      const emptyIndex = frames.findIndex((f) => f === null);

      if (emptyIndex !== -1) {
        // Place in empty frame
        frames[emptyIndex] = page;
        queue.push(page);
        steps.push({
          step: stepNum,
          reference: page,
          frames: [...frames],
          isHit: false,
          victimFrame: emptyIndex,
          description: `Page ${page} → PAGE FAULT. Placed in empty Frame ${emptyIndex}.`,
        });
      } else {
        // Replace oldest page (front of queue)
        const victimPage = queue.shift()!;
        const victimFrame = frames.indexOf(victimPage);
        frames[victimFrame] = page;
        queue.push(page);
        steps.push({
          step: stepNum,
          reference: page,
          frames: [...frames],
          isHit: false,
          victimFrame,
          description: `Page ${page} → PAGE FAULT. Replaced Page ${victimPage} (oldest) in Frame ${victimFrame}.`,
        });
      }
    }
  }

  const total = referenceString.length;
  return {
    algorithm: 'FIFO',
    referenceString: [...referenceString],
    frameCount,
    steps,
    totalFaults,
    totalHits,
    faultRate: total > 0 ? (totalFaults / total) * 100 : 0,
    hitRate: total > 0 ? (totalHits / total) * 100 : 0,
  };
}

/**
 * LRU (Least Recently Used) Page Replacement
 * Replace the page that has not been used for the longest time.
 */
export function lru(
  referenceString: number[],
  frameCount: number
): PageReplacementResult {
  const frames: (number | null)[] = Array(frameCount).fill(null);
  const lastUsed: number[] = Array(frameCount).fill(-1); // timestamp of last use
  const steps: ReplacementStep[] = [];
  let totalFaults = 0;
  let totalHits = 0;

  for (let i = 0; i < referenceString.length; i++) {
    const page = referenceString[i];
    const stepNum = i + 1;

    // Check if page is already in memory
    const frameIndex = frames.findIndex((f) => f === page);

    if (frameIndex !== -1) {
      // Page hit - update last used
      lastUsed[frameIndex] = i;
      totalHits++;
      steps.push({
        step: stepNum,
        reference: page,
        frames: [...frames],
        isHit: true,
        victimFrame: null,
        description: `Page ${page} accessed (Frame ${frameIndex}) → PAGE HIT`,
      });
    } else {
      // Page fault
      totalFaults++;

      // Find empty frame
      const emptyIndex = frames.findIndex((f) => f === null);

      if (emptyIndex !== -1) {
        // Place in empty frame
        frames[emptyIndex] = page;
        lastUsed[emptyIndex] = i;
        steps.push({
          step: stepNum,
          reference: page,
          frames: [...frames],
          isHit: false,
          victimFrame: emptyIndex,
          description: `Page ${page} → PAGE FAULT. Placed in empty Frame ${emptyIndex}.`,
        });
      } else {
        // Find the least recently used frame (smallest lastUsed value)
        let lruFrame = 0;
        for (let j = 1; j < frameCount; j++) {
          if (lastUsed[j] < lastUsed[lruFrame]) {
            lruFrame = j;
          }
        }
        const victimPage = frames[lruFrame];
        frames[lruFrame] = page;
        lastUsed[lruFrame] = i;
        steps.push({
          step: stepNum,
          reference: page,
          frames: [...frames],
          isHit: false,
          victimFrame: lruFrame,
          description: `Page ${page} → PAGE FAULT. Replaced Page ${victimPage} (LRU) in Frame ${lruFrame}.`,
        });
      }
    }
  }

  const total = referenceString.length;
  return {
    algorithm: 'LRU',
    referenceString: [...referenceString],
    frameCount,
    steps,
    totalFaults,
    totalHits,
    faultRate: total > 0 ? (totalFaults / total) * 100 : 0,
    hitRate: total > 0 ? (totalHits / total) * 100 : 0,
  };
}

/**
 * OPT (Optimal) Page Replacement
 * Replace the page that will not be used for the longest period in the future.
 */
export function opt(
  referenceString: number[],
  frameCount: number
): PageReplacementResult {
  const frames: (number | null)[] = Array(frameCount).fill(null);
  const steps: ReplacementStep[] = [];
  let totalFaults = 0;
  let totalHits = 0;

  for (let i = 0; i < referenceString.length; i++) {
    const page = referenceString[i];
    const stepNum = i + 1;

    // Check if page is already in memory
    const frameIndex = frames.findIndex((f) => f === page);

    if (frameIndex !== -1) {
      // Page hit
      totalHits++;
      steps.push({
        step: stepNum,
        reference: page,
        frames: [...frames],
        isHit: true,
        victimFrame: null,
        description: `Page ${page} is already in memory (Frame ${frameIndex}) → PAGE HIT`,
      });
    } else {
      // Page fault
      totalFaults++;

      // Find empty frame
      const emptyIndex = frames.findIndex((f) => f === null);

      if (emptyIndex !== -1) {
        // Place in empty frame
        frames[emptyIndex] = page;
        steps.push({
          step: stepNum,
          reference: page,
          frames: [...frames],
          isHit: false,
          victimFrame: emptyIndex,
          description: `Page ${page} → PAGE FAULT. Placed in empty Frame ${emptyIndex}.`,
        });
      } else {
        // Find the page whose next use is farthest in the future (or never)
        let victimFrame = 0;
        let farthestDistance = -1;

        for (let j = 0; j < frameCount; j++) {
          const currentPage = frames[j];
          // Look ahead to find next use of this page
          let nextUse = Infinity;
          for (let k = i + 1; k < referenceString.length; k++) {
            if (referenceString[k] === currentPage) {
              nextUse = k;
              break;
            }
          }
          const distance = nextUse === Infinity ? Infinity : nextUse - i;
          if (distance > farthestDistance) {
            farthestDistance = distance;
            victimFrame = j;
          }
        }

        const victimPage = frames[victimFrame];
        frames[victimFrame] = page;
        steps.push({
          step: stepNum,
          reference: page,
          frames: [...frames],
          isHit: false,
          victimFrame,
          description: `Page ${page} → PAGE FAULT. Replaced Page ${victimPage} (farthest future use) in Frame ${victimFrame}.`,
        });
      }
    }
  }

  const total = referenceString.length;
  return {
    algorithm: 'OPT',
    referenceString: [...referenceString],
    frameCount,
    steps,
    totalFaults,
    totalHits,
    faultRate: total > 0 ? (totalFaults / total) * 100 : 0,
    hitRate: total > 0 ? (totalHits / total) * 100 : 0,
  };
}

/**
 * Run all selected algorithms and return their results.
 */
export function runAlgorithms(
  referenceString: number[],
  frameCount: number,
  algorithms: string[]
): PageReplacementResult[] {
  const results: PageReplacementResult[] = [];
  if (algorithms.includes('OPT')) {
    results.push(opt(referenceString, frameCount));
  }
  if (algorithms.includes('LRU')) {
    results.push(lru(referenceString, frameCount));
  }
  if (algorithms.includes('FIFO')) {
    results.push(fifo(referenceString, frameCount));
  }
  return results;
}
