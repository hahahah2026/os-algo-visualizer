/**
 * Banker's Algorithm for Deadlock Avoidance
 *
 * Implements Dijkstra's Banker's Algorithm with:
 * - Safety check: Determines if system is in a safe state
 * - Resource request: Checks if a request can be safely granted
 *
 * Resource types: A, B, C (3 types)
 * Processes: P0, P1, P2, ... Pn
 */

/** A resource vector has 3 components: A, B, C */
export type ResourceVector = [number, number, number];

/** Process information */
export interface Process {
  id: string;
  max: ResourceVector;
  allocation: ResourceVector;
  need: ResourceVector; // computed: Max - Allocation
}

/** A step in the safety algorithm */
export interface SafetyStep {
  step: number;
  processId: string;
  work: ResourceVector;
  need: ResourceVector;
  canFinish: boolean;
  reason: string;
}

/** Safety check result */
export interface SafetyResult {
  isSafe: boolean;
  safeSequence: string[];
  steps: SafetyStep[];
  work: ResourceVector;
}

/** Resource request result */
export interface RequestResult {
  granted: boolean;
  message: string;
  newState?: {
    available: ResourceVector;
    allocation: ResourceVector[];
    need: ResourceVector[];
  };
  safetyResult?: SafetyResult;
}

/** Create a process with computed Need */
export function createProcess(
  id: string,
  max: ResourceVector,
  allocation: ResourceVector
): Process {
  return {
    id,
    max: [...max],
    allocation: [...allocation],
    need: [
      max[0] - allocation[0],
      max[1] - allocation[1],
      max[2] - allocation[2],
    ],
  };
}

/** Clone a process (deep copy) */
export function cloneProcess(p: Process): Process {
  return createProcess(p.id, p.max, p.allocation);
}

/** Vector addition: a + b */
export function addVectors(a: ResourceVector, b: ResourceVector): ResourceVector {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

/** Vector subtraction: a - b */
export function subtractVectors(a: ResourceVector, b: ResourceVector): ResourceVector {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

/** Check if vector a <= vector b (component-wise) */
export function lessThanOrEqual(a: ResourceVector, b: ResourceVector): boolean {
  return a[0] <= b[0] && a[1] <= b[1] && a[2] <= b[2];
}

/** Check if all components of a vector are zero */
export function isZeroVector(a: ResourceVector): boolean {
  return a[0] === 0 && a[1] === 0 && a[2] === 0;
}

/** Compute available resources: Total - sum(All Allocations) */
export function computeAvailable(
  total: ResourceVector,
  allocations: ResourceVector[]
): ResourceVector {
  const sumAlloc: ResourceVector = allocations.reduce(
    (sum, alloc) => [sum[0] + alloc[0], sum[1] + alloc[1], sum[2] + alloc[2]],
    [0, 0, 0] as ResourceVector
  );
  return subtractVectors(total, sumAlloc);
}

/** Compute need vector: Max - Allocation */
export function computeNeed(
  max: ResourceVector,
  allocation: ResourceVector
): ResourceVector {
  return subtractVectors(max, allocation);
}

/** Run the Banker's Safety Algorithm
 *
 * Algorithm:
 * 1. Work = Available, Finish[i] = false for all i
 * 2. Find a process i where Finish[i] == false AND Need[i] <= Work
 * 3. If found: Work = Work + Allocation[i], Finish[i] = true, go to step 2
 * 4. If no such process exists, check if all Finish[i] == true
 *    - If yes: safe state, safe sequence exists
 *    - If no: unsafe state
 */
export function checkSafety(
  available: ResourceVector,
  allocation: ResourceVector[],
  max: ResourceVector[],
  processIds: string[]
): SafetyResult {
  const n = processIds.length;
  const work: ResourceVector = [...available];
  const finish: boolean[] = new Array(n).fill(false);
  const safeSequence: string[] = [];
  const steps: SafetyStep[] = [];

  // Compute needs
  const needs: ResourceVector[] = max.map((m, i) =>
    computeNeed(m, allocation[i])
  );

  let changed = true;
  let stepCount = 0;

  while (changed && safeSequence.length < n) {
    changed = false;

    for (let i = 0; i < n; i++) {
      if (finish[i]) continue;

      const need = needs[i];
      const canFinish = lessThanOrEqual(need, work);

      stepCount++;

      if (canFinish) {
        // Process can finish - simulate resource release
        const oldWork = [...work] as ResourceVector;
        work[0] += allocation[i][0];
        work[1] += allocation[i][1];
        work[2] += allocation[i][2];

        finish[i] = true;
        safeSequence.push(processIds[i]);
        changed = true;

        steps.push({
          step: stepCount,
          processId: processIds[i],
          work: oldWork,
          need,
          canFinish: true,
          reason: `Work(${oldWork.join(',')}) >= Need(${need.join(',')}) ✓ — ${processIds[i]} can finish, Work becomes (${work.join(',')})`,
        });
      } else {
        steps.push({
          step: stepCount,
          processId: processIds[i],
          work: [...work] as ResourceVector,
          need,
          canFinish: false,
          reason: `Work(${work.join(',')}) < Need(${need.join(',')}) ✗ — ${processIds[i]} must wait`,
        });
      }
    }
  }

  const isSafe = safeSequence.length === n;

  if (!isSafe) {
    // Add info about remaining unfinished processes
    const remaining = processIds.filter((_, i) => !finish[i]);
    steps.push({
      step: stepCount + 1,
      processId: 'SYSTEM',
      work: [...work] as ResourceVector,
      need: [0, 0, 0],
      canFinish: false,
      reason: `No safe sequence found. Remaining processes: ${remaining.join(', ')}`,
    });
  }

  return { isSafe, safeSequence, steps, work: [...work] as ResourceVector };
}

/** Check if a resource request can be safely granted
 *
 * Steps:
 * 1. If Request[i] > Need[i], error (process exceeded max claim)
 * 2. If Request[i] > Available, process must wait
 * 3. Pretend to allocate: Available -= Request, Allocation[i] += Request
 * 4. Run safety check on new state
 * 5. If safe: grant request; else: deny and restore state
 */
export function requestResources(
  processIndex: number,
  request: ResourceVector,
  available: ResourceVector,
  allocation: ResourceVector[],
  max: ResourceVector[],
  processIds: string[]
): RequestResult {
  const need = computeNeed(max[processIndex], allocation[processIndex]);

  // Check 1: Request <= Need
  if (!lessThanOrEqual(request, need)) {
    return {
      granted: false,
      message: `Request Denied. Request (${request.join(',')}) exceeds Need (${need.join(',')}). Process has exceeded its maximum claim.`,
    };
  }

  // Check 2: Request <= Available
  if (!lessThanOrEqual(request, available)) {
    return {
      granted: false,
      message: `Request Denied. Request (${request.join(',')}) exceeds Available (${available.join(',')}). Process must wait.`,
    };
  }

  // Step 3: Pretend to allocate
  const newAvailable = subtractVectors(available, request);
  const newAllocation = allocation.map((a, i) =>
    i === processIndex ? addVectors(a, request) : [...a] as ResourceVector
  );

  // Step 4: Run safety check
  const safetyResult = checkSafety(
    newAvailable,
    newAllocation,
    max,
    processIds
  );

  // Step 5: Determine result
  if (safetyResult.isSafe) {
    const newNeed = newAllocation.map((a, i) =>
      computeNeed(max[i], a)
    );
    return {
      granted: true,
      message: `Request Granted. System remains in safe state. Safe sequence: ${safetyResult.safeSequence.join(' → ')}`,
      newState: {
        available: newAvailable,
        allocation: newAllocation,
        need: newNeed,
      },
      safetyResult,
    };
  } else {
    return {
      granted: false,
      message: `Request Denied. Would lead to unsafe state. No safe sequence exists after granting.`,
      safetyResult,
    };
  }
}

/** Load the classic Banker's algorithm example (Dijkstra, 1965) */
export function loadClassicExample(): {
  processes: Process[];
  total: ResourceVector;
} {
  const total: ResourceVector = [10, 5, 7];

  const processes: Process[] = [
    createProcess('P0', [7, 5, 3], [0, 1, 0]),
    createProcess('P1', [3, 2, 2], [2, 0, 0]),
    createProcess('P2', [9, 0, 2], [3, 0, 2]),
    createProcess('P3', [2, 2, 2], [2, 1, 1]),
    createProcess('P4', [4, 3, 3], [0, 0, 2]),
  ];

  return { processes, total };
}

/** Create empty processes array */
export function createEmptyProcesses(count: number): Process[] {
  return Array.from({ length: count }, (_, i) =>
    createProcess(`P${i}`, [0, 0, 0], [0, 0, 0])
  );
}

/** Get status label for a process during safety check */
export function getProcessStatus(
  processId: string,
  safeSequence: string[],
  isSafe: boolean
): 'waiting' | 'completed' | 'unsafe' {
  if (safeSequence.includes(processId)) return 'completed';
  if (isSafe) return 'waiting';
  return 'unsafe';
}
