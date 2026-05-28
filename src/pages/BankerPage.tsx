import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Play,
  RotateCcw,
  ArrowRight,
  Database,
  Users,
  GitPullRequest,
  BookOpen,
} from 'lucide-react';
import Layout, {
  ControlPanel,
  VisualizationArea,
  ModuleHeader,
} from '../components/Layout';
import {
  loadClassicExample,
  createEmptyProcesses,
  computeAvailable,
  computeNeed,
  checkSafety,
  requestResources,
  addVectors,
  subtractVectors,
  lessThanOrEqual,
} from '../algorithms/banker';
import type {
  Process,
  ResourceVector,
  SafetyResult,
  SafetyStep,
  RequestResult,
} from '../algorithms/banker';

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */
const easeOutExpo = [0.16, 1, 0.3, 1] as [number, number, number, number];

const RES_LABELS = ['A', 'B', 'C'] as const;
const RES_COLORS = [
  'text-vibe-blue',
  'text-vibe-green',
  'text-vibe-purple',
];

/* ------------------------------------------------------------------ */
/*  Number input (compact)                                            */
/* ------------------------------------------------------------------ */
function MiniInput({
  value,
  min,
  max,
  onChange,
  colorClass,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  colorClass?: string;
}) {
  return (
    <input
      type="number"
      min={min}
      max={max}
      value={value}
      onChange={(e) => {
        const v = parseInt(e.target.value, 10);
        if (!isNaN(v)) onChange(Math.max(min, Math.min(max, v)));
      }}
      className={`h-7 w-12 rounded border border-cell-border bg-bg-base text-center font-mono text-xs outline-none transition-colors focus:border-accent-cyan ${
        colorClass || 'text-text-primary'
      }`}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                         */
/* ------------------------------------------------------------------ */
export default function BankerPage() {
  /* ---- State ---- */
  const [total, setTotal] = useState<ResourceVector>([10, 5, 7]);
  const [processes, setProcesses] = useState<Process[]>(() =>
    loadClassicExample().processes
  );

  // Request state
  const [requestProcessIdx, setRequestProcessIdx] = useState<number>(0);
  const [requestVector, setRequestVector] = useState<ResourceVector>([1, 0, 2]);

  // Results
  const [safetyResult, setSafetyResult] = useState<SafetyResult | null>(null);
  const [requestResult, setRequestResult] = useState<RequestResult | null>(null);
  const [highlightedRow, setHighlightedRow] = useState<string | null>(null);
  const [animatingSteps, setAnimatingSteps] = useState<boolean>(false);

  /* ---- Derived ---- */
  const allocations = useMemo(
    () => processes.map((p) => p.allocation),
    [processes]
  );
  const maxes = useMemo(() => processes.map((p) => p.max), [processes]);
  const processIds = useMemo(() => processes.map((p) => p.id), [processes]);

  const available = useMemo(
    () => computeAvailable(total, allocations),
    [total, allocations]
  );

  /* ---- Handlers ---- */

  const updateTotal = useCallback((idx: number, val: number) => {
    setTotal((prev) => {
      const next: ResourceVector = [...prev];
      next[idx] = Math.max(0, val);
      return next;
    });
    setSafetyResult(null);
    setRequestResult(null);
  }, []);

  const updateProcessMax = useCallback(
    (pIdx: number, rIdx: number, val: number) => {
      setProcesses((prev) => {
        const next = [...prev];
        const p = { ...next[pIdx] };
        p.max = [...p.max] as ResourceVector;
        p.max[rIdx] = Math.max(0, val);
        p.need = computeNeed(p.max, p.allocation);
        next[pIdx] = p;
        return next;
      });
      setSafetyResult(null);
      setRequestResult(null);
    },
    []
  );

  const updateProcessAlloc = useCallback(
    (pIdx: number, rIdx: number, val: number) => {
      setProcesses((prev) => {
        const next = [...prev];
        const p = { ...next[pIdx] };
        p.allocation = [...p.allocation] as ResourceVector;
        p.allocation[rIdx] = Math.max(0, val);
        // Allocation can't exceed max
        if (p.allocation[rIdx] > p.max[rIdx]) {
          p.allocation[rIdx] = p.max[rIdx];
        }
        p.need = computeNeed(p.max, p.allocation);
        next[pIdx] = p;
        return next;
      });
      setSafetyResult(null);
      setRequestResult(null);
    },
    []
  );

  const addProcess = useCallback(() => {
    if (processes.length >= 8) return;
    setProcesses((prev) => [
      ...prev,
      {
        id: `P${prev.length}`,
        max: [0, 0, 0] as ResourceVector,
        allocation: [0, 0, 0] as ResourceVector,
        need: [0, 0, 0] as ResourceVector,
      },
    ]);
    setSafetyResult(null);
    setRequestResult(null);
  }, [processes.length]);

  const removeProcess = useCallback((idx: number) => {
    setProcesses((prev) => prev.filter((_, i) => i !== idx));
    setSafetyResult(null);
    setRequestResult(null);
  }, []);

  const loadClassic = useCallback(() => {
    const example = loadClassicExample();
    setTotal(example.total);
    setProcesses(example.processes);
    setSafetyResult(null);
    setRequestResult(null);
    setHighlightedRow(null);
  }, []);

  const handleCheckSafety = useCallback(() => {
    const result = checkSafety(available, allocations, maxes, processIds);
    setSafetyResult(result);
    setRequestResult(null);

    // Animate through steps
    if (result.steps.length > 0) {
      setAnimatingSteps(true);
      let stepIdx = 0;
      const interval = setInterval(() => {
        if (stepIdx < result.steps.length) {
          const step = result.steps[stepIdx];
          if (step.canFinish) {
            setHighlightedRow(step.processId);
          }
          stepIdx++;
        } else {
          clearInterval(interval);
          setAnimatingSteps(false);
          setHighlightedRow(null);
        }
      }, 400);
    }
  }, [available, allocations, maxes, processIds]);

  const handleRequest = useCallback(() => {
    const result = requestResources(
      requestProcessIdx,
      requestVector,
      available,
      allocations,
      maxes,
      processIds
    );
    setRequestResult(result);
    if (result.safetyResult) {
      setSafetyResult(result.safetyResult);
    }
  }, [
    requestProcessIdx,
    requestVector,
    available,
    allocations,
    maxes,
    processIds,
  ]);

  const handleReset = useCallback(() => {
    const example = loadClassicExample();
    setTotal(example.total);
    setProcesses(example.processes);
    setSafetyResult(null);
    setRequestResult(null);
    setHighlightedRow(null);
    setRequestVector([1, 0, 2]);
    setRequestProcessIdx(0);
  }, []);

  /* ---- Safety status badge ---- */
  const safetyStatus = safetyResult
    ? safetyResult.isSafe
      ? 'safe'
      : 'unsafe'
    : null;

  return (
    <Layout>
      <div className="flex h-[calc(100dvh-40px)]">
        {/* ============================================= */}
        {/*  VISUALIZATION AREA                         */}
        {/* ============================================= */}
        <VisualizationArea>
          <ModuleHeader
            title="Banker's Algorithm"
            subtitle="Deadlock avoidance via resource allocation and safety sequence detection."
          />

          <div className="flex flex-1 flex-col gap-4 overflow-hidden">
            {/* ---- Status Badge ---- */}
            <div className="flex items-center gap-3">
              {safetyStatus && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 ${
                    safetyStatus === 'safe'
                      ? 'border border-vibe-green bg-vibe-green/10'
                      : 'border border-vibe-red bg-vibe-red/10'
                  }`}
                >
                  {safetyStatus === 'safe' ? (
                    <>
                      <CheckCircle2 size={18} className="text-vibe-green" />
                      <span className="font-mono text-sm font-bold text-vibe-green">
                        SAFE
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle size={18} className="text-vibe-red" />
                      <span className="font-mono text-sm font-bold text-vibe-red">
                        UNSAFE
                      </span>
                    </>
                  )}
                </motion.div>
              )}

              {/* Available resources badge */}
              <div className="flex items-center gap-2 rounded-lg border border-cell-border bg-bg-input px-3 py-2">
                <Database size={12} className="text-text-muted" />
                <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-text-muted">
                  Available:
                </span>
                <span className="font-mono text-xs text-text-primary">
                  [{available.join(', ')}]
                </span>
              </div>
            </div>

            {/* ---- Resource Allocation Matrix ---- */}
            <div className="flex-1 overflow-auto rounded-lg border border-cell-border bg-bg-input">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-cell-border bg-surface-hover">
                    <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-text-muted">
                      Process
                    </th>
                    <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-text-muted">
                      Allocation (A,B,C)
                    </th>
                    <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-text-muted">
                      Max (A,B,C)
                    </th>
                    <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-text-muted">
                      Need (A,B,C)
                    </th>
                    <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-text-muted">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {processes.map((p, idx) => {
                      const status = safetyResult
                        ? safetyResult.safeSequence.includes(p.id)
                          ? 'completed'
                          : safetyResult.isSafe
                          ? 'waiting'
                          : 'unsafe'
                        : null;

                      const isHighlighted = highlightedRow === p.id;

                      return (
                        <motion.tr
                          key={p.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className={`border-b border-cell-border/50 transition-colors ${
                            isHighlighted
                              ? 'bg-accent-cyan-dim border-l-2 border-l-accent-cyan'
                              : status === 'completed'
                              ? 'bg-vibe-green/5'
                              : status === 'unsafe'
                              ? 'bg-vibe-red/5'
                              : ''
                          }`}
                        >
                          <td className="px-3 py-2 font-mono text-sm font-medium text-text-primary">
                            {p.id}
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-vibe-blue">
                            [{p.allocation.join(', ')}]
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-vibe-orange">
                            [{p.max.join(', ')}]
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-text-secondary">
                            [{p.need.join(', ')}]
                          </td>
                          <td className="px-3 py-2">
                            {status === 'completed' && (
                              <span className="flex items-center gap-1 text-[11px] text-vibe-green">
                                <CheckCircle2 size={12} />
                                Safe
                              </span>
                            )}
                            {status === 'waiting' && (
                              <span className="flex items-center gap-1 text-[11px] text-vibe-yellow">
                                <AlertTriangle size={12} />
                                Waiting
                              </span>
                            )}
                            {status === 'unsafe' && (
                              <span className="flex items-center gap-1 text-[11px] text-vibe-red">
                                <XCircle size={12} />
                                Unsafe
                              </span>
                            )}
                            {!status && (
                              <span className="text-[11px] text-text-muted">
                                —
                              </span>
                            )}
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>

            {/* ---- Safety Sequence Flow ---- */}
            {safetyResult && safetyResult.isSafe && (
              <SafetySequenceFlow
                sequence={safetyResult.safeSequence}
                steps={safetyResult.steps}
              />
            )}

            {/* ---- Request Result ---- */}
            {requestResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-lg border p-3 ${
                  requestResult.granted
                    ? 'border-vibe-green bg-vibe-green/10'
                    : 'border-vibe-red bg-vibe-red/10'
                }`}
              >
                <div className="flex items-center gap-2">
                  {requestResult.granted ? (
                    <CheckCircle2 size={16} className="text-vibe-green" />
                  ) : (
                    <XCircle size={16} className="text-vibe-red" />
                  )}
                  <span
                    className={`text-sm font-medium ${
                      requestResult.granted
                        ? 'text-vibe-green'
                        : 'text-vibe-red'
                    }`}
                  >
                    {requestResult.message}
                  </span>
                </div>
              </motion.div>
            )}

            {/* ---- Safety Step Details ---- */}
            {safetyResult && safetyResult.steps.length > 0 && (
              <SafetyStepsList steps={safetyResult.steps} />
            )}
          </div>
        </VisualizationArea>

        {/* ============================================= */}
        {/*  CONTROL PANEL                              */}
        {/* ============================================= */}
        <ControlPanel>
          {/* --- Resource Configuration --- */}
          <div className="mb-5">
            <h2 className="mb-3 flex items-center gap-2 font-space text-lg font-semibold text-text-primary">
              <Database size={16} className="text-accent-cyan" />
              Total Resources
            </h2>
            <div className="flex gap-3">
              {RES_LABELS.map((label, idx) => (
                <div key={label} className="flex-1">
                  <label
                    className={`mb-1 block text-center text-[10px] font-bold uppercase tracking-[0.1em] ${RES_COLORS[idx]}`}
                  >
                    {label}
                  </label>
                  <MiniInput
                    value={total[idx]}
                    min={1}
                    max={30}
                    onChange={(v) => updateTotal(idx, v)}
                    colorClass={RES_COLORS[idx]}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* --- Process Configuration --- */}
          <div className="mb-5 border-t border-cell-border pt-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-space text-lg font-semibold text-text-primary">
                <Users size={16} className="text-accent-cyan" />
                Processes
              </h2>
              <div className="flex gap-1">
                <button
                  onClick={loadClassic}
                  className="flex items-center gap-1 rounded-md border border-cell-border bg-bg-input px-2 py-1 text-[10px] font-medium text-text-secondary transition-colors hover:border-accent-cyan hover:text-accent-cyan"
                >
                  <BookOpen size={10} />
                  Classic
                </button>
                <button
                  onClick={addProcess}
                  disabled={processes.length >= 8}
                  className="flex h-6 w-6 items-center justify-center rounded-md border border-cell-border bg-bg-input text-text-secondary transition-colors hover:border-accent-cyan hover:text-accent-cyan disabled:opacity-30"
                >
                  <Plus size={12} />
                </button>
              </div>
            </div>

            <div className="max-h-[240px] space-y-2 overflow-y-auto pr-1">
              {processes.map((p, pIdx) => (
                <motion.div
                  key={p.id}
                  layout
                  className="rounded-md border border-cell-border bg-bg-base p-2"
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-mono text-xs font-medium text-text-primary">
                      {p.id}
                    </span>
                    <button
                      onClick={() => removeProcess(pIdx)}
                      className="text-text-muted transition-colors hover:text-vibe-red"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  {/* Max row */}
                  <div className="mb-1 flex items-center gap-1.5">
                    <span className="w-8 text-[9px] font-medium uppercase tracking-[0.05em] text-vibe-orange">
                      Max
                    </span>
                    {RES_LABELS.map((_, rIdx) => (
                      <MiniInput
                        key={`max-${rIdx}`}
                        value={p.max[rIdx]}
                        min={0}
                        max={30}
                        onChange={(v) => updateProcessMax(pIdx, rIdx, v)}
                      />
                    ))}
                  </div>

                  {/* Alloc row */}
                  <div className="flex items-center gap-1.5">
                    <span className="w-8 text-[9px] font-medium uppercase tracking-[0.05em] text-vibe-blue">
                      Alloc
                    </span>
                    {RES_LABELS.map((_, rIdx) => (
                      <MiniInput
                        key={`alloc-${rIdx}`}
                        value={p.allocation[rIdx]}
                        min={0}
                        max={p.max[rIdx]}
                        onChange={(v) => updateProcessAlloc(pIdx, rIdx, v)}
                      />
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* --- Resource Request --- */}
          <div className="mb-5 border-t border-cell-border pt-4">
            <h2 className="mb-3 flex items-center gap-2 font-space text-lg font-semibold text-text-primary">
              <GitPullRequest size={16} className="text-accent-cyan" />
              Resource Request
            </h2>

            {/* Process selector */}
            <div className="mb-2">
              <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.1em] text-text-muted">
                Requesting Process
              </label>
              <select
                value={requestProcessIdx}
                onChange={(e) =>
                  setRequestProcessIdx(parseInt(e.target.value, 10))
                }
                className="h-8 w-full rounded-md border border-cell-border bg-bg-base px-2 font-mono text-xs text-text-primary outline-none focus:border-accent-cyan"
              >
                {processes.map((p, idx) => (
                  <option key={p.id} value={idx}>
                    {p.id} — Need: [{p.need.join(',')}]
                  </option>
                ))}
              </select>
            </div>

            {/* Request vector */}
            <div className="mb-3 flex gap-3">
              {RES_LABELS.map((label, idx) => (
                <div key={label} className="flex-1">
                  <label
                    className={`mb-1 block text-center text-[10px] font-bold uppercase tracking-[0.1em] ${RES_COLORS[idx]}`}
                  >
                    Req {label}
                  </label>
                  <MiniInput
                    value={requestVector[idx]}
                    min={0}
                    max={30}
                    onChange={(v) => {
                      setRequestVector((prev) => {
                        const next: ResourceVector = [...prev];
                        next[idx] = v;
                        return next;
                      });
                    }}
                    colorClass={RES_COLORS[idx]}
                  />
                </div>
              ))}
            </div>

            <button
              onClick={handleRequest}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-accent-cyan px-4 py-2 text-sm font-semibold text-black transition-all hover:brightness-110"
            >
              <GitPullRequest size={14} />
              Check & Request
            </button>
          </div>

          {/* --- Actions --- */}
          <div className="mb-4 border-t border-cell-border pt-4">
            <div className="flex gap-2">
              <button
                onClick={handleCheckSafety}
                disabled={animatingSteps}
                className="flex flex-1 items-center justify-center gap-2 rounded-md border border-accent-cyan bg-accent-cyan/10 px-4 py-2 text-sm font-medium text-accent-cyan transition-all hover:bg-accent-cyan/20 disabled:opacity-50"
              >
                <Play size={14} />
                {animatingSteps ? 'Checking...' : 'Check Safety'}
              </button>
              <button
                onClick={handleReset}
                className="flex items-center justify-center gap-2 rounded-md border border-cell-border bg-transparent px-3 py-2 text-sm font-medium text-text-secondary transition-all hover:border-vibe-red hover:text-vibe-red"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>

          {/* --- Legend --- */}
          <div className="border-t border-cell-border pt-3">
            <h3 className="mb-2 text-[10px] font-medium uppercase tracking-[0.1em] text-text-muted">
              Legend
            </h3>
            <div className="space-y-1 text-[10px] text-text-secondary">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-vibe-blue" />
                Allocation
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-vibe-orange" />
                Max Demand
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-text-secondary" />
                Need = Max - Alloc
              </div>
            </div>
          </div>
        </ControlPanel>
      </div>
    </Layout>
  );
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                    */
/* ------------------------------------------------------------------ */

/** Safety Sequence Flow - animated nodes connected by arrows */
function SafetySequenceFlow({
  sequence,
  steps,
}: {
  sequence: string[];
  steps: SafetyStep[];
}) {
  return (
    <div className="rounded-lg border border-cell-border bg-bg-input p-4">
      <div className="mb-2 flex items-center gap-2">
        <Shield size={12} className="text-vibe-green" />
        <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-text-muted">
          Safe Sequence
        </span>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto">
        <AnimatePresence>
          {sequence.map((pid, idx) => (
            <motion.div
              key={`${pid}-${idx}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.15, duration: 0.3, ease: easeOutExpo }}
              className="flex items-center gap-1"
            >
              <motion.div
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-vibe-green bg-bg-base font-mono text-xs font-bold text-vibe-green"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: idx * 0.15 + 0.1, duration: 0.2 }}
              >
                {pid}
              </motion.div>
              {idx < sequence.length - 1 && (
                <motion.div
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 24, opacity: 1 }}
                  transition={{ delay: idx * 0.15 + 0.2, duration: 0.2 }}
                  className="flex items-center"
                >
                  <ArrowRight size={14} className="text-vibe-green" />
                </motion.div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Work vector progression */}
      {steps.filter((s) => s.canFinish).length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {steps
            .filter((s) => s.canFinish && s.processId !== 'SYSTEM')
            .map((s, idx) => (
              <span
                key={idx}
                className="font-mono text-[10px] text-text-muted"
              >
                {s.processId}: Work({s.work.join(',')}) →{' '}
                {
                  (
                    steps.filter(
                      (st) => st.canFinish && st.processId !== 'SYSTEM'
                    )[idx + 1] || { work: s.work }
                  ).work.join(',')
                }
              </span>
            ))}
        </div>
      )}
    </div>
  );
}

/** Safety Steps List - detailed step-by-step breakdown */
function SafetyStepsList({ steps }: { steps: SafetyStep[] }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-cell-border bg-bg-input">
      <button
        onClick={() => setExpanded((p) => !p)}
        className="flex w-full items-center justify-between px-3 py-2"
      >
        <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-text-muted">
          Safety Algorithm Steps ({steps.length})
        </span>
        <span className="text-xs text-text-muted">
          {expanded ? '−' : '+'}
        </span>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="max-h-[200px] space-y-1 overflow-y-auto border-t border-cell-border px-3 py-2">
              {steps.map((step) => (
                <div
                  key={step.step}
                  className={`text-[11px] ${
                    step.canFinish ? 'text-vibe-green' : 'text-text-secondary'
                  }`}
                >
                  <span className="font-mono text-[9px] text-text-muted">
                    Step {step.step}:
                  </span>{' '}
                  {step.reason}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
