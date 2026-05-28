import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Line,
} from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import {
  Play,
  RotateCcw,
  Shuffle,
  SkipForward,
  ArrowRight,
  ArrowLeft,
  HardDrive,
  Activity,
} from 'lucide-react';
import Layout, {
  ControlPanel,
  VisualizationArea,
  ModuleHeader,
} from '../components/Layout';
import { sstf, scan } from '../algorithms/diskScheduling';
import type { DiskSchedulingResult } from '../algorithms/diskScheduling';

/** Register Chart.js components */
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

type DiskAlgorithm = 'SSTF' | 'SCAN';
type Direction = 'left' | 'right';

/** Parse comma-separated track requests */
function parseRequests(input: string): number[] {
  return input
    .split(',')
    .map((s) => parseInt(s.trim()))
    .filter((n) => !isNaN(n));
}

/** Generate random request queue */
function generateRandomRequests(count: number, maxTrack: number): number[] {
  const requests: number[] = [];
  for (let i = 0; i < count; i++) {
    requests.push(Math.floor(Math.random() * (maxTrack + 1)));
  }
  return requests;
}

/* ─── Main Disk Scheduler Page ─── */
export default function DiskSchedulerPage() {
  const [requestsInput, setRequestsInput] = useState('98, 183, 37, 122, 14, 124, 65, 67');
  const [headPos, setHeadPos] = useState(50);
  const [maxTrack, setMaxTrack] = useState(200);
  const [algorithm, setAlgorithm] = useState<DiskAlgorithm>('SSTF');
  const [direction, setDirection] = useState<Direction>('right');
  const [result, setResult] = useState<DiskSchedulingResult | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [visitedTracks, setVisitedTracks] = useState<Set<number>>(new Set());

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const requests = useMemo(() => parseRequests(requestsInput), [requestsInput]);

  /** Run the selected disk algorithm */
  const handleRun = useCallback(() => {
    const reqs = parseRequests(requestsInput);
    let res: DiskSchedulingResult;
    if (algorithm === 'SSTF') {
      res = sstf(reqs, headPos, maxTrack);
    } else {
      res = scan(reqs, headPos, maxTrack, direction);
    }
    setResult(res);
    setCurrentStep(res.steps.length);
    setVisitedTracks(new Set(res.sequence));
    setIsRunning(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, [algorithm, direction, headPos, maxTrack, requestsInput]);

  /** Reset simulation */
  const handleReset = useCallback(() => {
    setResult(null);
    setCurrentStep(0);
    setIsRunning(false);
    setVisitedTracks(new Set());
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  /** Step forward */
  const handleStep = useCallback(() => {
    if (!result) {
      const reqs = parseRequests(requestsInput);
      let res: DiskSchedulingResult;
      if (algorithm === 'SSTF') {
        res = sstf(reqs, headPos, maxTrack);
      } else {
        res = scan(reqs, headPos, maxTrack, direction);
      }
      setResult(res);
      setCurrentStep(1);
      setVisitedTracks(new Set(res.sequence.slice(0, 1)));
      return;
    }
    if (currentStep < result.steps.length) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      setVisitedTracks(new Set(result.sequence.slice(0, nextStep)));
    }
  }, [result, currentStep, algorithm, direction, headPos, maxTrack, requestsInput]);

  /** Toggle auto-play */
  const togglePlay = useCallback(() => {
    if (!result) {
      const reqs = parseRequests(requestsInput);
      let res: DiskSchedulingResult;
      if (algorithm === 'SSTF') {
        res = sstf(reqs, headPos, maxTrack);
      } else {
        res = scan(reqs, headPos, maxTrack, direction);
      }
      setResult(res);
      setCurrentStep(0);
      setTimeout(() => {
        setCurrentStep(1);
        setVisitedTracks(new Set(res.sequence.slice(0, 1)));
        setIsRunning(true);
      }, 50);
      return;
    }
    if (currentStep >= result.steps.length) {
      setCurrentStep(0);
    }
    setIsRunning((r) => !r);
  }, [result, algorithm, direction, headPos, maxTrack, requestsInput, currentStep]);

  /** Auto-play effect */
  useEffect(() => {
    if (isRunning && result) {
      if (currentStep >= result.steps.length) {
        setIsRunning(false);
        return;
      }
      const delay = Math.max(300, 1200 / speed);
      intervalRef.current = setInterval(() => {
        setCurrentStep((s) => {
          const next = s + 1;
          if (next >= (result?.steps.length ?? 0)) {
            setIsRunning(false);
            setVisitedTracks(new Set(result?.sequence ?? []));
            return next;
          }
          setVisitedTracks(new Set(result?.sequence.slice(0, next) ?? []));
          return next;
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

  /** Randomize requests */
  const handleRandomize = useCallback(() => {
    const newRequests = generateRandomRequests(8, maxTrack);
    setRequestsInput(newRequests.join(', '));
    handleReset();
  }, [maxTrack, handleReset]);

  /** Current head position for visualization */
  const currentHeadPos = result && currentStep > 0
    ? result.steps[Math.min(currentStep - 1, result.steps.length - 1)].to
    : headPos;

  /** Full head position history for trajectory chart */
  const headHistory = useMemo(() => {
    if (!result) return [headPos];
    const history = [headPos];
    for (let i = 0; i < Math.min(currentStep, result.steps.length); i++) {
      history.push(result.steps[i].to);
    }
    return history;
  }, [result, currentStep, headPos]);

  /** Visible steps */
  const visibleSteps = result
    ? result.steps.slice(0, currentStep)
    : [];

  /** Chart data for trajectory */
  const chartData = useMemo(() => {
    const labels = headHistory.map((_, i) => (i + 1).toString());
    return {
      labels,
      datasets: [
        {
          label: 'Head Position',
          data: headHistory,
          borderColor: '#06B6D4',
          backgroundColor: 'rgba(6, 182, 212, 0.05)',
          borderWidth: 2,
          pointBackgroundColor: headHistory.map((_, i) =>
            i === 0 ? '#FB923C' : '#06B6D4',
          ),
          pointBorderColor: headHistory.map((_, i) =>
            i === 0 ? '#FB923C' : '#06B6D4',
          ),
          pointRadius: headHistory.map((_, i) => (i === 0 ? 5 : 4)),
          fill: true,
          tension: 0.1,
          stepped: 'after' as const,
        },
      ],
    };
  }, [headHistory]);

  const chartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 400,
    },
    scales: {
      x: {
        title: {
          display: true,
          text: 'Step',
          color: '#52525B',
          font: { family: 'JetBrains Mono', size: 10 },
        },
        ticks: {
          color: '#52525B',
          font: { family: 'JetBrains Mono', size: 10 },
        },
        grid: {
          color: '#232330',
        },
      },
      y: {
        min: 0,
        max: maxTrack,
        title: {
          display: true,
          text: 'Track',
          color: '#52525B',
          font: { family: 'JetBrains Mono', size: 10 },
        },
        ticks: {
          color: '#52525B',
          font: { family: 'JetBrains Mono', size: 10 },
          stepSize: Math.ceil(maxTrack / 10),
        },
        grid: {
          color: '#232330',
        },
        reverse: false,
      },
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: '#111118',
        titleFont: { family: 'JetBrains Mono', size: 11 },
        bodyFont: { family: 'JetBrains Mono', size: 11 },
        borderColor: '#27272A',
        borderWidth: 1,
        callbacks: {
          label: (ctx: { parsed: { y: number | null } }) => `Track: ${ctx.parsed.y ?? 0}`,
        },
      },
    },
  }), [maxTrack]);

  /** Total movement so far */
  const movementSoFar = visibleSteps.reduce((s, step) => s + step.distance, 0);

  return (
    <Layout>
      <div className="flex h-[calc(100dvh-40px)]">
        {/* ── Visualization Area ── */}
        <VisualizationArea>
          <ModuleHeader
            title="Disk Scheduling"
            subtitle="Visualize disk head movement for SSTF and SCAN algorithms."
          />

          <div className="flex flex-1 flex-col gap-6 overflow-y-auto pr-2">
            {/* Track Bar Visualization */}
            <div className="rounded-lg border border-cell-border bg-bg-input p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-space text-sm font-semibold text-text-primary">
                  <HardDrive size={16} className="text-accent-cyan" />
                  Disk Platter Track Bar
                </h3>
                <div className="flex items-center gap-4">
                  <span className="font-mono text-[11px] text-text-muted">
                    Head:
                  </span>
                  <motion.span
                    className="font-mono text-sm font-bold text-accent-cyan"
                    key={currentHeadPos}
                    initial={{ scale: 1.2 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.2 }}
                  >
                    {currentHeadPos}
                  </motion.span>
                </div>
              </div>

              {/* Track Line */}
              <div className="relative py-8">
                {/* Main track line */}
                <div
                  className="relative h-1 rounded-full"
                  style={{ backgroundColor: '#232330' }}
                >
                  {/* Tick markers */}
                  {Array.from({ length: Math.min(Math.floor(maxTrack / 25) + 1, 9) }).map(
                    (_, i) => {
                      const track = Math.min(i * 25, maxTrack);
                      const leftPercent = (track / maxTrack) * 100;
                      return (
                        <div
                          key={i}
                          className="absolute top-1/2 -translate-y-1/2"
                          style={{ left: `${leftPercent}%` }}
                        >
                          <div className="h-3 w-px bg-text-muted" />
                          <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 font-mono text-[9px] text-text-muted">
                            {track}
                          </span>
                        </div>
                      );
                    },
                  )}

                  {/* Max track tick */}
                  <div
                    className="absolute top-1/2 -translate-y-1/2"
                    style={{ left: '100%' }}
                  >
                    <div className="h-3 w-px bg-text-muted" />
                    <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 font-mono text-[9px] text-text-muted">
                      {maxTrack}
                    </span>
                  </div>

                  {/* Request points */}
                  {requests.map((track, i) => {
                    const leftPercent = Math.min((track / maxTrack) * 100, 100);
                    const isVisited = visitedTracks.has(track);
                    return (
                      <motion.div
                        key={`req-${track}-${i}`}
                        className="absolute top-1/2 -translate-y-1/2"
                        style={{ left: `${leftPercent}%` }}
                        animate={{
                          scale: isVisited ? 1.5 : 1,
                        }}
                        transition={{ duration: 0.3 }}
                      >
                        <div
                          className="h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-bg-base"
                          style={{
                            backgroundColor: isVisited ? '#4ADE80' : '#FB923C',
                          }}
                          title={`Track ${track}`}
                        />
                        <span
                          className="absolute -top-5 left-1/2 -translate-x-1/2 font-mono text-[8px]"
                          style={{
                            color: isVisited ? '#4ADE80' : '#FB923C',
                          }}
                        >
                          {track}
                        </span>
                      </motion.div>
                    );
                  })}

                  {/* Head Indicator */}
                  <motion.div
                    className="absolute top-1/2 z-10 -translate-y-1/2"
                    animate={{
                      left: `${Math.min((currentHeadPos / maxTrack) * 100, 100)}%`,
                    }}
                    transition={{
                      duration: 0.4,
                      ease: [0.45, 0.05, 0.55, 0.95] as [number, number, number, number],
                    }}
                  >
                    {/* Triangle pointer */}
                    <div className="-translate-x-1/2">
                      <div
                        className="h-0 w-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent"
                        style={{ borderTopColor: '#06B6D4' }}
                      />
                      {/* Vertical line */}
                      <div
                        className="mx-auto h-6 w-0.5 -translate-x-px"
                        style={{ backgroundColor: '#06B6D4' }}
                      />
                      {/* Glow effect */}
                      {isRunning && (
                        <motion.div
                          className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full"
                          style={{ backgroundColor: 'rgba(6, 182, 212, 0.3)' }}
                          animate={{
                            scale: [1, 1.8, 1],
                            opacity: [0.6, 0.2, 0.6],
                          }}
                          transition={{
                            duration: 1.5,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                        />
                      )}
                    </div>
                  </motion.div>
                </div>
              </div>
            </div>

            {/* Trajectory Chart */}
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="rounded-lg border border-cell-border bg-bg-input p-4"
              >
                <h3 className="mb-3 flex items-center gap-2 font-space text-sm font-semibold text-text-primary">
                  <Activity size={16} className="text-accent-cyan" />
                  Head Movement Trajectory
                </h3>
                <div className="h-[280px] w-full">
                  <Line data={chartData} options={chartOptions} />
                </div>
              </motion.div>
            )}

            {/* Response Order Table */}
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg border border-cell-border bg-bg-input p-4"
              >
                <h3 className="mb-3 font-space text-sm font-semibold text-text-primary">
                  Seek Sequence
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-cell-border">
                        <th className="px-3 py-2 text-left font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                          Order
                        </th>
                        <th className="px-3 py-2 text-left font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                          From
                        </th>
                        <th className="px-3 py-2 text-left font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                          To
                        </th>
                        <th className="px-3 py-2 text-left font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                          Distance
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <AnimatePresence>
                        {visibleSteps.map((step, i) => (
                          <motion.tr
                            key={`step-${i}`}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.03, duration: 0.2 }}
                            className="border-b border-cell-border/50"
                          >
                            <td className="px-3 py-1.5 font-mono text-xs text-accent-cyan">
                              {i + 1}
                            </td>
                            <td className="px-3 py-1.5 font-mono text-xs text-text-secondary">
                              {step.from}
                            </td>
                            <td className="px-3 py-1.5 font-mono text-xs font-medium text-text-primary">
                              {step.to}
                            </td>
                            <td className="px-3 py-1.5 font-mono text-xs text-vibe-orange">
                              {step.distance}
                            </td>
                          </motion.tr>
                        ))}
                      </AnimatePresence>
                      {/* Total row */}
                      <tr className="border-t-2 border-cell-border">
                        <td
                          colSpan={3}
                          className="px-3 py-2 text-right font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted"
                        >
                          Total Movement:
                        </td>
                        <td className="px-3 py-2 font-mono text-sm font-bold text-vibe-green">
                          <AnimatedNumber value={movementSoFar} />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </div>
        </VisualizationArea>

        {/* ── Control Panel ── */}
        <ControlPanel>
          <div className="flex flex-col gap-6">
            {/* Disk Configuration */}
            <div className="rounded-lg border border-cell-border bg-bg-base p-4">
              <h3 className="mb-3 font-space text-sm font-semibold uppercase tracking-[0.05em] text-text-primary">
                Disk Configuration
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                    Max Track
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={500}
                    value={maxTrack}
                    onChange={(e) => {
                      setMaxTrack(Math.max(1, parseInt(e.target.value) || 200));
                      handleReset();
                    }}
                    className="w-full rounded-lg border border-cell-border bg-bg-input px-3 py-2 font-mono text-xs text-text-primary focus:border-accent-cyan focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                    Initial Head Position
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={maxTrack}
                    value={headPos}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 0;
                      setHeadPos(Math.max(0, Math.min(val, maxTrack)));
                      handleReset();
                    }}
                    className="w-full rounded-lg border border-cell-border bg-bg-input px-3 py-2 font-mono text-xs text-text-primary focus:border-accent-cyan focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Request Queue */}
            <div className="rounded-lg border border-cell-border bg-bg-base p-4">
              <h3 className="mb-3 font-space text-sm font-semibold uppercase tracking-[0.05em] text-text-primary">
                Request Queue
              </h3>

              <textarea
                value={requestsInput}
                onChange={(e) => {
                  setRequestsInput(e.target.value);
                  handleReset();
                }}
                rows={2}
                className="w-full resize-none rounded-lg border border-cell-border bg-bg-input px-3 py-2 font-mono text-xs text-text-primary focus:border-accent-cyan focus:outline-none"
                placeholder="Enter comma-separated track numbers..."
              />

              <div className="mt-2 flex items-center gap-2">
                <button
                  onClick={handleRandomize}
                  className="flex items-center gap-2 rounded-lg border border-cell-border bg-bg-input px-3 py-2 font-mono text-[10px] uppercase tracking-[0.05em] text-text-secondary transition-all hover:border-accent-cyan hover:text-text-primary"
                >
                  <Shuffle size={12} />
                  Random
                </button>
                <span className="font-mono text-[10px] text-text-muted">
                  {requests.length} request{requests.length !== 1 ? 's' : ''}
                </span>
              </div>
            </div>

            {/* Algorithm & Playback */}
            <div className="rounded-lg border border-cell-border bg-bg-base p-4">
              <h3 className="mb-3 font-space text-sm font-semibold uppercase tracking-[0.05em] text-text-primary">
                Algorithm
              </h3>

              {/* Algorithm toggle */}
              <div className="grid grid-cols-2 gap-2">
                {(['SSTF', 'SCAN'] as DiskAlgorithm[]).map((alg) => (
                  <button
                    key={alg}
                    onClick={() => {
                      setAlgorithm(alg);
                      handleReset();
                    }}
                    className={`rounded-lg border px-3 py-2.5 font-mono text-xs font-medium transition-all ${
                      algorithm === alg
                        ? 'border-accent-cyan bg-accent-cyan/10 text-accent-cyan'
                        : 'border-cell-border bg-bg-input text-text-secondary hover:border-text-muted hover:text-text-primary'
                    }`}
                  >
                    {alg}
                  </button>
                ))}
              </div>

              {/* Direction selector for SCAN */}
              {algorithm === 'SCAN' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3"
                >
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                    Initial Direction
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        setDirection('left');
                        handleReset();
                      }}
                      className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 font-mono text-xs transition-all ${
                        direction === 'left'
                          ? 'border-accent-cyan bg-accent-cyan/10 text-accent-cyan'
                          : 'border-cell-border bg-bg-input text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      <ArrowLeft size={12} />
                      Left
                    </button>
                    <button
                      onClick={() => {
                        setDirection('right');
                        handleReset();
                      }}
                      className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 font-mono text-xs transition-all ${
                        direction === 'right'
                          ? 'border-accent-cyan bg-accent-cyan/10 text-accent-cyan'
                          : 'border-cell-border bg-bg-input text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      Right
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Playback controls */}
              <div className="mt-4 flex gap-2">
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
                >
                  {isRunning ? <PauseIcon /> : <PlayIcon />}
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
                >
                  <RotateCcw size={14} />
                </button>
              </div>

              {/* Speed slider */}
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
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
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-surface-hover"
                  style={{ accentColor: '#06B6D4' }}
                />
              </div>

              {/* Progress */}
              {result && (
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-mono text-[10px] text-text-muted">
                      Progress
                    </span>
                    <span className="font-mono text-[10px] text-text-secondary">
                      {currentStep} / {result.steps.length}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
                    <motion.div
                      className="h-full rounded-full bg-accent-cyan"
                      animate={{
                        width:
                          result.steps.length > 0
                            ? `${(currentStep / result.steps.length) * 100}%`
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
                        ? currentStep >= result.steps.length
                          ? 'bg-vibe-blue'
                          : 'bg-vibe-yellow'
                        : 'bg-text-muted'
                  }`}
                />
                <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                  {isRunning
                    ? 'Running'
                    : result
                      ? currentStep >= result.steps.length
                        ? 'Completed'
                        : 'Paused'
                      : 'Ready'}
                </span>
              </div>
            </div>

            {/* Live Metrics */}
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg border border-cell-border bg-bg-base p-4"
              >
                <h3 className="mb-3 font-space text-sm font-semibold uppercase tracking-[0.05em] text-text-primary">
                  Metrics
                </h3>
                <div className="space-y-3">
                  <MetricCard
                    label="Total Head Movement"
                    value={movementSoFar.toString()}
                    color="text-accent-cyan"
                  />
                  <MetricCard
                    label="Average Seek Length"
                    value={
                      visibleSteps.length > 0
                        ? (movementSoFar / visibleSteps.length).toFixed(2)
                        : '0.00'
                    }
                    color="text-vibe-green"
                  />
                  <MetricCard
                    label="Requests Serviced"
                    value={`${Math.min(currentStep, result.sequence.length)} / ${result.sequence.length}`}
                    color="text-vibe-orange"
                  />
                </div>
              </motion.div>
            )}
          </div>
        </ControlPanel>
      </div>
    </Layout>
  );
}

/* ─── Small icon components ─── */
function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="6" y="4" width="4" height="16" />
      <rect x="14" y="4" width="4" height="16" />
    </svg>
  );
}

/* ─── Animated Number Component ─── */
function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const duration = 500;
    const start = display;
    const end = value;
    const startTime = performance.now();

    function animate(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + (end - start) * eased);
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    }

    requestAnimationFrame(animate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <>{Math.round(display)}</>;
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
