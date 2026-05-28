import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  RotateCcw,
  SkipForward,
  Trash2,
  Plus,
  ChevronDown,
  Clock,
  Zap,
  Pause,
} from 'lucide-react';
import Layout, {
  ControlPanel,
  VisualizationArea,
  ModuleHeader,
} from '../components/Layout';
import {
  fcfs,
  rr,
  sjf,
  hrrn,
} from '../algorithms/scheduling';
import type {
  ProcessInput,
  SchedulingResult,
  TimelineBlock,
} from '../algorithms/scheduling';

/** Vibe colors for process identification */
const VIBE_COLORS = [
  '#FACC15', // vibe-yellow
  '#FB923C', // vibe-orange
  '#F472B6', // vibe-pink
  '#A78BFA', // vibe-purple
  '#3B82F6', // vibe-blue
  '#4ADE80', // vibe-green
  '#EF4444', // vibe-red
];

/** Algorithm options */
const ALGORITHMS = [
  { key: 'FCFS' as const, label: 'First Come First Serve (FCFS)' },
  { key: 'SJF' as const, label: 'Shortest Job First (SJF)' },
  { key: 'HRRN' as const, label: 'Highest Response Ratio Next (HRRN)' },
  { key: 'RR' as const, label: 'Round Robin (RR)' },
];

type AlgorithmKey = 'FCFS' | 'SJF' | 'HRRN' | 'RR';

/** Default example processes */
const DEFAULT_PROCESSES: ProcessInput[] = [
  { pid: 'P1', arrivalTime: 0, serviceTime: 8 },
  { pid: 'P2', arrivalTime: 1, serviceTime: 4 },
  { pid: 'P3', arrivalTime: 2, serviceTime: 9 },
  { pid: 'P4', arrivalTime: 3, serviceTime: 5 },
  { pid: 'P5', arrivalTime: 4, serviceTime: 2 },
];

/** Preset process sets */
const PRESETS: { label: string; processes: ProcessInput[] }[] = [
  {
    label: 'Example 1: Short Jobs',
    processes: [
      { pid: 'P1', arrivalTime: 0, serviceTime: 6 },
      { pid: 'P2', arrivalTime: 1, serviceTime: 2 },
      { pid: 'P3', arrivalTime: 2, serviceTime: 8 },
      { pid: 'P4', arrivalTime: 3, serviceTime: 3 },
      { pid: 'P5', arrivalTime: 4, serviceTime: 4 },
    ],
  },
  {
    label: 'Example 2: Mixed Arrivals',
    processes: [
      { pid: 'P1', arrivalTime: 0, serviceTime: 8 },
      { pid: 'P2', arrivalTime: 1, serviceTime: 4 },
      { pid: 'P3', arrivalTime: 2, serviceTime: 9 },
      { pid: 'P4', arrivalTime: 3, serviceTime: 5 },
      { pid: 'P5', arrivalTime: 4, serviceTime: 2 },
    ],
  },
  {
    label: 'Example 3: Batch Arrival',
    processes: [
      { pid: 'P1', arrivalTime: 0, serviceTime: 10 },
      { pid: 'P2', arrivalTime: 0, serviceTime: 5 },
      { pid: 'P3', arrivalTime: 0, serviceTime: 2 },
      { pid: 'P4', arrivalTime: 0, serviceTime: 7 },
      { pid: 'P5', arrivalTime: 0, serviceTime: 4 },
    ],
  },
];

/** Get color for a process PID based on its index */
function getPidColor(pid: string, processes: ProcessInput[]): string {
  const index = processes.findIndex((p) => p.pid === pid);
  if (index === -1) return '#27272A';
  return VIBE_COLORS[index % VIBE_COLORS.length];
}

/** Run the selected algorithm and return result */
function runAlgorithm(
  algorithm: AlgorithmKey,
  processes: ProcessInput[],
  quantum: number,
): SchedulingResult {
  switch (algorithm) {
    case 'FCFS':
      return fcfs(processes);
    case 'SJF':
      return sjf(processes);
    case 'HRRN':
      return hrrn(processes);
    case 'RR':
      return rr(processes, quantum);
    default:
      return fcfs(processes);
  }
}

/* ─── Process Table Row Component ─── */
function ProcessTableRow({
  process,
  index,
  onChange,
  onRemove,
  canRemove,
}: {
  process: ProcessInput;
  index: number;
  onChange: (idx: number, field: keyof ProcessInput, value: string | number) => void;
  onRemove: (idx: number) => void;
  canRemove: boolean;
}) {
  return (
    <motion.tr
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.2 }}
      className="group border-b border-cell-border/50"
    >
      <td className="px-2 py-2">
        <div className="flex items-center gap-2">
          <span
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: VIBE_COLORS[index % VIBE_COLORS.length] }}
          />
          <input
            type="text"
            value={process.pid}
            onChange={(e) => onChange(index, 'pid', e.target.value)}
            className="w-16 rounded border border-cell-border bg-bg-input px-2 py-1 font-mono text-xs text-text-primary focus:border-accent-cyan focus:outline-none"
          />
        </div>
      </td>
      <td className="px-2 py-2">
        <input
          type="number"
          min={0}
          value={process.arrivalTime}
          onChange={(e) =>
            onChange(index, 'arrivalTime', parseInt(e.target.value) || 0)
          }
          className="w-20 rounded border border-cell-border bg-bg-input px-2 py-1 font-mono text-xs text-text-primary focus:border-accent-cyan focus:outline-none"
        />
      </td>
      <td className="px-2 py-2">
        <input
          type="number"
          min={1}
          value={process.serviceTime}
          onChange={(e) =>
            onChange(index, 'serviceTime', parseInt(e.target.value) || 1)
          }
          className="w-20 rounded border border-cell-border bg-bg-input px-2 py-1 font-mono text-xs text-text-primary focus:border-accent-cyan focus:outline-none"
        />
      </td>
      <td className="px-2 py-2">
        <button
          onClick={() => onRemove(index)}
          disabled={!canRemove}
          className="rounded p-1 text-text-muted transition-colors hover:bg-vibe-red/20 hover:text-vibe-red disabled:opacity-30"
          title="Remove process"
        >
          <Trash2 size={14} />
        </button>
      </td>
    </motion.tr>
  );
}

/* ─── Main Page Component ─── */
export default function SchedulerPage() {
  const [processes, setProcesses] = useState<ProcessInput[]>(DEFAULT_PROCESSES);
  const [algorithm, setAlgorithm] = useState<AlgorithmKey>('FCFS');
  const [quantum, setQuantum] = useState(2);
  const [result, setResult] = useState<SchedulingResult | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [showPresets, setShowPresets] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /** Run full simulation instantly */
  const handleRun = useCallback(() => {
    const res = runAlgorithm(algorithm, processes, quantum);
    setResult(res);
    setCurrentStep(res.schedule.length);
    setIsRunning(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, [algorithm, processes, quantum]);

  /** Reset simulation state */
  const handleReset = useCallback(() => {
    setResult(null);
    setCurrentStep(0);
    setIsRunning(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  /** Step forward by one block */
  const handleStep = useCallback(() => {
    if (!result) {
      const res = runAlgorithm(algorithm, processes, quantum);
      setResult(res);
      setCurrentStep(1);
      return;
    }
    if (currentStep < result.schedule.length) {
      setCurrentStep((s) => s + 1);
    }
  }, [result, currentStep, algorithm, processes, quantum]);

  /** Auto-play step animation */
  useEffect(() => {
    if (isRunning && result) {
      if (currentStep >= result.schedule.length) {
        setIsRunning(false);
        return;
      }
      const delay = Math.max(200, 1000 / speed);
      intervalRef.current = setInterval(() => {
        setCurrentStep((s) => {
          if (s >= (result?.schedule.length ?? 0)) {
            setIsRunning(false);
            return s;
          }
          return s + 1;
        });
      }, delay);
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isRunning, currentStep, result, speed]);

  /** Stop interval when not running */
  useEffect(() => {
    if (!isRunning && intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, [isRunning]);

  /** Toggle auto-play */
  const togglePlay = useCallback(() => {
    if (!result) {
      const res = runAlgorithm(algorithm, processes, quantum);
      setResult(res);
      setCurrentStep(0);
      setTimeout(() => {
        setCurrentStep(1);
        setIsRunning(true);
      }, 50);
      return;
    }
    if (currentStep >= result.schedule.length) {
      setCurrentStep(0);
    }
    setIsRunning((r) => !r);
  }, [result, algorithm, processes, quantum, currentStep]);

  /** Add a new process */
  const addProcess = useCallback(() => {
    const existingIds = new Set(processes.map((p) => p.pid));
    let nextId = processes.length + 1;
    while (existingIds.has(`P${nextId}`)) {
      nextId++;
    }
    setProcesses((prev) => [
      ...prev,
      { pid: `P${nextId}`, arrivalTime: 0, serviceTime: 1 },
    ]);
  }, [processes]);

  /** Remove a process */
  const removeProcess = useCallback((index: number) => {
    setProcesses((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  /** Update a process field */
  const updateProcess = useCallback(
    (index: number, field: keyof ProcessInput, value: string | number) => {
      setProcesses((prev) =>
        prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)),
      );
    },
    [],
  );

  /** Load a preset */
  const loadPreset = useCallback((presetIndex: number) => {
    setProcesses(PRESETS[presetIndex].processes);
    setResult(null);
    setCurrentStep(0);
    setIsRunning(false);
  }, []);

  /** Visible schedule blocks based on current step */
  const visibleBlocks: TimelineBlock[] = result
    ? result.schedule.slice(0, currentStep)
    : [];

  /** Currently active block (last one shown) */
  const activeBlock = visibleBlocks.length > 0 ? visibleBlocks[visibleBlocks.length - 1] : null;

  /** Current simulation time */
  const currentTime = activeBlock?.end ?? 0;

  /** Currently running process ID */
  const runningPid = activeBlock?.pid ?? '-';

  /** Total time span of schedule */
  const totalTime = result
    ? result.schedule[result.schedule.length - 1]?.end ?? 0
    : 0;

  /** Format number to 2 decimal places */
  const fmt = (n: number) => (Number.isFinite(n) ? n.toFixed(2) : '0.00');

  return (
    <Layout>
      <div className="flex h-[calc(100dvh-40px)]">
        {/* ── Visualization Area ── */}
        <VisualizationArea>
          <ModuleHeader
            title="CPU Scheduling"
            subtitle="Simulate process execution with FCFS, SJF, RR, and HRRN algorithms."
          />

          <div className="flex flex-1 flex-col gap-6 overflow-y-auto pr-2">
            {/* Gantt Chart */}
            <div className="rounded-lg border border-cell-border bg-bg-input p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-space text-sm font-semibold text-text-primary">
                  Gantt Chart
                </h3>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-text-muted">
                    Time:
                  </span>
                  <span className="font-mono text-sm font-bold text-accent-cyan">
                    {currentTime}
                  </span>
                  {runningPid !== '-' && (
                    <span className="font-mono text-[11px] text-text-secondary">
                      Running: <span className="text-vibe-green">{runningPid}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Gantt Chart Bar Container */}
              <div className="relative overflow-x-auto pb-6">
                {visibleBlocks.length === 0 ? (
                  <div className="flex h-[60px] items-center justify-center rounded border border-dashed border-cell-border">
                    <span className="font-mono text-xs uppercase tracking-[0.05em] text-text-muted">
                      Run simulation to see Gantt chart
                    </span>
                  </div>
                ) : (
                  <>
                    {/* Timeline blocks */}
                    <div className="relative flex h-[60px] items-stretch">
                      {visibleBlocks.map((block, i) => {
                        const duration =
                          totalTime > 0 ? block.end - block.start : 0;
                        const widthPercent =
                          totalTime > 0
                            ? (duration / totalTime) * 100
                            : 0;
                        const isIdle = block.pid === '-Idle-';
                        const isActive = i === visibleBlocks.length - 1 && isRunning;

                        return (
                          <motion.div
                            key={`${i}-${block.pid}-${block.start}`}
                            initial={{ width: 0, opacity: 0 }}
                            animate={{ width: `${widthPercent}%`, opacity: 1 }}
                            transition={{
                              duration: 0.4,
                              ease: [0.45, 0.05, 0.55, 0.95] as [
                                number,
                                number,
                                number,
                                number,
                              ],
                            }}
                            className="group relative flex items-center justify-center overflow-visible border-r border-bg-input"
                            style={{
                              backgroundColor: isIdle ? undefined : block.color,
                              backgroundImage: isIdle
                                ? 'repeating-linear-gradient(45deg, transparent, transparent 5px, #333 5px, #333 6px)'
                                : undefined,
                              background: isIdle
                                ? 'repeating-linear-gradient(45deg, #27272A, #27272A 5px, #333 5px, #333 6px)'
                                : block.color,
                            }}
                            title={`${block.pid}: [${block.start} → ${block.end}]`}
                          >
                            {/* Pulse animation for active block */}
                            {isActive && (
                              <motion.div
                                className="absolute inset-0 rounded"
                                animate={{
                                  boxShadow: [
                                    '0 0 15px rgba(6, 182, 212, 0.6)',
                                    '0 0 5px rgba(6, 182, 212, 0.2)',
                                    '0 0 15px rgba(6, 182, 212, 0.6)',
                                  ],
                                }}
                                transition={{
                                  duration: 2,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                }}
                              />
                            )}

                            {/* Process label */}
                            {widthPercent > 5 && (
                              <span
                                className="select-none font-mono text-xs font-bold"
                                style={{
                                  color: isIdle
                                    ? '#52525B'
                                    : '#050507',
                                  textShadow: isIdle
                                    ? undefined
                                    : '0 0 2px rgba(255,255,255,0.3)',
                                }}
                              >
                                {isIdle ? 'IDLE' : block.pid}
                              </span>
                            )}

                            {/* Start time label */}
                            <span className="pointer-events-none absolute -bottom-5 left-0 font-mono text-[9px] text-text-muted">
                              {block.start}
                            </span>
                            {/* End time label for last block */}
                            {i === visibleBlocks.length - 1 && (
                              <span className="pointer-events-none absolute -bottom-5 right-0 font-mono text-[9px] text-text-muted">
                                {block.end}
                              </span>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>

                    {/* Time axis markers */}
                    <div className="relative mt-2 h-4">
                      {totalTime > 0 &&
                        Array.from({ length: Math.min(totalTime + 1, 21) }).map(
                          (_, t) => (
                            <span
                              key={t}
                              className="absolute -translate-x-1/2 font-mono text-[9px] text-text-muted"
                              style={{
                                left: `${(t / totalTime) * 100}%`,
                              }}
                            >
                              {t}
                            </span>
                          ),
                        )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Metrics Table */}
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
                className="rounded-lg border border-cell-border bg-bg-input p-4"
              >
                <h3 className="mb-3 font-space text-sm font-semibold text-text-primary">
                  Performance Metrics
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-cell-border">
                        <th className="px-3 py-2 font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                          PID
                        </th>
                        <th className="px-3 py-2 font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                          Arrival
                        </th>
                        <th className="px-3 py-2 font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                          Burst
                        </th>
                        <th className="px-3 py-2 font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                          Completion
                        </th>
                        <th className="px-3 py-2 font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                          Turnaround
                        </th>
                        <th className="px-3 py-2 font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                          Waiting
                        </th>
                        <th className="px-3 py-2 font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                          W. TAT
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <AnimatePresence>
                        {result.processes.map((p) => (
                          <motion.tr
                            key={p.pid}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="border-b border-cell-border/50 transition-colors hover:bg-surface-hover/50"
                            style={{
                              backgroundColor:
                                runningPid === p.pid && isRunning
                                  ? 'rgba(6, 182, 212, 0.1)'
                                  : undefined,
                            }}
                          >
                            <td className="px-3 py-2 font-mono text-xs font-medium text-text-primary">
                              <div className="flex items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 rounded-full"
                                  style={{
                                    backgroundColor: getPidColor(
                                      p.pid,
                                      processes,
                                    ),
                                  }}
                                />
                                {p.pid}
                              </div>
                            </td>
                            <td className="px-3 py-2 font-mono text-xs text-text-secondary">
                              {p.arrivalTime}
                            </td>
                            <td className="px-3 py-2 font-mono text-xs text-text-secondary">
                              {p.serviceTime}
                            </td>
                            <td className="px-3 py-2 font-mono text-xs text-vibe-green">
                              {p.completionTime}
                            </td>
                            <td className="px-3 py-2 font-mono text-xs text-accent-cyan">
                              {p.turnaroundTime}
                            </td>
                            <td className="px-3 py-2 font-mono text-xs text-vibe-orange">
                              {p.waitingTime}
                            </td>
                            <td className="px-3 py-2 font-mono text-xs text-text-primary">
                              {p.weightedTurnaroundTime.toFixed(2)}
                            </td>
                          </motion.tr>
                        ))}
                      </AnimatePresence>

                      {/* Averages Row */}
                      <tr className="border-t-2 border-cell-border">
                        <td
                          colSpan={4}
                          className="px-3 py-2 text-right font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted"
                        >
                          Average:
                        </td>
                        <td className="px-3 py-2 font-mono text-sm font-bold text-accent-cyan">
                          <AnimatedNumber value={result.avgTurnaround} />
                        </td>
                        <td className="px-3 py-2 font-mono text-sm font-bold text-vibe-orange">
                          <AnimatedNumber value={result.avgWaitingTime} />
                        </td>
                        <td className="px-3 py-2 font-mono text-sm font-bold text-text-primary">
                          <AnimatedNumber value={result.avgWeightedTurnaround} />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {/* Summary Stats */}
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-3 gap-3"
              >
                <MetricCard
                  label="Avg Turnaround"
                  value={fmt(result.avgTurnaround)}
                  color="text-accent-cyan"
                />
                <MetricCard
                  label="Avg Waiting"
                  value={fmt(result.avgWaitingTime)}
                  color="text-vibe-orange"
                />
                <MetricCard
                  label="Avg Weighted TAT"
                  value={fmt(result.avgWeightedTurnaround)}
                  color="text-text-primary"
                />
              </motion.div>
            )}
          </div>
        </VisualizationArea>

        {/* ── Control Panel ── */}
        <ControlPanel>
          <div className="flex flex-col gap-6">
            {/* Algorithm Selection */}
            <div className="rounded-lg border border-cell-border bg-bg-base p-4">
              <h3 className="mb-3 font-space text-sm font-semibold uppercase tracking-[0.05em] text-text-primary">
                Algorithm
              </h3>
              <div className="relative">
                <select
                  value={algorithm}
                  onChange={(e) => {
                    setAlgorithm(e.target.value as AlgorithmKey);
                    handleReset();
                  }}
                  className="w-full appearance-none rounded-lg border border-cell-border bg-bg-input px-3 py-2.5 pr-10 font-mono text-xs text-text-primary focus:border-accent-cyan focus:outline-none"
                >
                  {ALGORITHMS.map((alg) => (
                    <option key={alg.key} value={alg.key}>
                      {alg.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted"
                />
              </div>

              {/* Time Quantum — only for RR */}
              {algorithm === 'RR' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3"
                >
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                    Time Quantum
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={quantum}
                    onChange={(e) =>
                      setQuantum(Math.max(1, parseInt(e.target.value) || 1))
                    }
                    className="w-full rounded-lg border border-cell-border bg-bg-input px-3 py-2 font-mono text-xs text-text-primary focus:border-accent-cyan focus:outline-none"
                  />
                </motion.div>
              )}
            </div>

            {/* Process Table */}
            <div className="rounded-lg border border-cell-border bg-bg-base p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-space text-sm font-semibold uppercase tracking-[0.05em] text-text-primary">
                  Processes
                </h3>
                <span className="font-mono text-[10px] text-text-muted">
                  {processes.length} process{processes.length !== 1 ? 'es' : ''}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-cell-border">
                      <th className="px-1 pb-2 text-left font-mono text-[9px] uppercase tracking-[0.05em] text-text-muted">
                        PID
                      </th>
                      <th className="px-1 pb-2 text-left font-mono text-[9px] uppercase tracking-[0.05em] text-text-muted">
                        Arrival
                      </th>
                      <th className="px-1 pb-2 text-left font-mono text-[9px] uppercase tracking-[0.05em] text-text-muted">
                        Burst
                      </th>
                      <th className="w-8 pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    <AnimatePresence>
                      {processes.map((proc, i) => (
                        <ProcessTableRow
                          key={`${proc.pid}-${i}`}
                          process={proc}
                          index={i}
                          onChange={updateProcess}
                          onRemove={removeProcess}
                          canRemove={processes.length > 1}
                        />
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>

              <button
                onClick={addProcess}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-cell-border py-2 text-text-muted transition-colors hover:border-accent-cyan hover:text-accent-cyan"
              >
                <Plus size={14} />
                <span className="font-mono text-[10px] uppercase tracking-[0.05em]">
                  Add Process
                </span>
              </button>

              {/* Preset selector */}
              <div className="relative mt-3">
                <button
                  onClick={() => setShowPresets(!showPresets)}
                  className="flex w-full items-center justify-between rounded-lg border border-cell-border bg-bg-input px-3 py-2 font-mono text-[10px] uppercase tracking-[0.05em] text-text-secondary transition-colors hover:text-text-primary"
                >
                  <span>Load Preset</span>
                  <ChevronDown
                    size={12}
                    className={`transition-transform ${showPresets ? 'rotate-180' : ''}`}
                  />
                </button>
                <AnimatePresence>
                  {showPresets && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-cell-border bg-bg-panel shadow-lg"
                    >
                      {PRESETS.map((preset, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            loadPreset(i);
                            setShowPresets(false);
                          }}
                          className="block w-full px-3 py-2 text-left font-mono text-[10px] text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Playback Controls */}
            <div className="rounded-lg border border-cell-border bg-bg-base p-4">
              <h3 className="mb-3 font-space text-sm font-semibold uppercase tracking-[0.05em] text-text-primary">
                Playback
              </h3>

              <div className="flex gap-2">
                <button
                  onClick={handleRun}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent-cyan px-4 py-2.5 font-mono text-xs font-semibold text-black transition-all hover:brightness-110"
                >
                  <Play size={14} />
                  Run
                </button>
                <button
                  onClick={togglePlay}
                  className="flex items-center justify-center gap-2 rounded-lg border border-cell-border bg-bg-input px-3 py-2.5 font-mono text-xs text-text-secondary transition-all hover:border-accent-cyan hover:text-text-primary"
                  title={isRunning ? 'Pause' : 'Play step-by-step'}
                >
                  {isRunning ? <Pause size={14} /> : <Zap size={14} />}
                </button>
                <button
                  onClick={handleStep}
                  className="flex items-center justify-center gap-2 rounded-lg border border-cell-border bg-bg-input px-3 py-2.5 font-mono text-xs text-text-secondary transition-all hover:border-accent-cyan hover:text-text-primary"
                  title="Step forward"
                >
                  <SkipForward size={14} />
                </button>
                <button
                  onClick={handleReset}
                  className="flex items-center justify-center gap-2 rounded-lg border border-cell-border bg-bg-input px-3 py-2.5 font-mono text-xs text-text-secondary transition-all hover:border-vibe-red hover:text-vibe-red"
                  title="Reset"
                >
                  <RotateCcw size={14} />
                </button>
              </div>

              {/* Speed Slider */}
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                    <Clock size={12} />
                    Speed
                  </label>
                  <span className="font-mono text-[10px] text-accent-cyan">
                    {speed}x
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={speed}
                  onChange={(e) => setSpeed(parseInt(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-surface-hover accent-accent-cyan"
                  style={{
                    accentColor: '#06B6D4',
                  }}
                />
              </div>

              {/* Progress indicator */}
              {result && (
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-mono text-[10px] text-text-muted">
                      Progress
                    </span>
                    <span className="font-mono text-[10px] text-text-secondary">
                      {currentStep} / {result.schedule.length}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
                    <motion.div
                      className="h-full rounded-full bg-accent-cyan"
                      initial={{ width: 0 }}
                      animate={{
                        width:
                          result.schedule.length > 0
                            ? `${(currentStep / result.schedule.length) * 100}%`
                            : '0%',
                      }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>
              )}

              {/* Status */}
              <div className="mt-3 flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isRunning
                      ? 'animate-pulse bg-vibe-green'
                      : result
                        ? currentStep >= result.schedule.length
                          ? 'bg-vibe-blue'
                          : 'bg-vibe-yellow'
                        : 'bg-text-muted'
                  }`}
                />
                <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                  {isRunning
                    ? 'Running'
                    : result
                      ? currentStep >= result.schedule.length
                        ? 'Completed'
                        : 'Paused'
                      : 'Ready'}
                </span>
              </div>
            </div>
          </div>
        </ControlPanel>
      </div>
    </Layout>
  );
}

/* ─── Animated Number Component ─── */
function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const duration = 800;
    const start = display;
    const end = value;
    const startTime = performance.now();

    function animate(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      setDisplay(start + (end - start) * eased);
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    }

    requestAnimationFrame(animate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <>{display.toFixed(2)}</>;
}

/* ─── Metric Card Component ─── */
function MetricCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="rounded-lg border border-cell-border bg-bg-input p-3">
      <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.05em] text-text-muted">
        {label}
      </p>
      <p className={`font-mono text-lg font-bold ${color}`}>{value}</p>
    </div>
  );
}
