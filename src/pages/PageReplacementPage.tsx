/**
 * Page Replacement Algorithm Simulator
 * ------------------------------------
 * Full-viewport OPT/LRU/FIFO simulation with matrix memory visualization.
 * Users provide a page reference string, set the frame count, and observe
 * the memory frames filling, swapping, and faulting over time.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Shuffle,
  ChevronRight,
  Trophy,
  X,
  Check,
  AlertCircle,
} from 'lucide-react';
import Layout, {
  ControlPanel,
  VisualizationArea,
  ModuleHeader,
} from '../components/Layout';
import {
  fifo,
  lru,
  opt,
  type PageReplacementResult,
} from '../algorithms/pageReplacement';

/** ------------------------------------------------------------------ */
/** Preset reference strings                                             */
/** ------------------------------------------------------------------ */
const PRESETS: { name: string; value: string }[] = [
  {
    name: 'Classic (20 refs)',
    value: '7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1',
  },
  {
    name: 'Short (12 refs)',
    value: '1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5',
  },
  {
    name: 'High Locality',
    value: '0, 1, 0, 2, 0, 3, 0, 1, 0, 2, 0, 3, 0, 1, 0',
  },
  {
    name: 'Loop Pattern',
    value: '1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5',
  },
];

/** ------------------------------------------------------------------ */
/** Color mapping per algorithm for comparison view                     */
/** ------------------------------------------------------------------ */
const ALGO_COLORS: Record<string, string> = {
  OPT: '#4ADE80',
  LRU: '#3B82F6',
  FIFO: '#FB923C',
};

/** ------------------------------------------------------------------ */
/** Parse a reference string (comma or space separated)                 */
/** ------------------------------------------------------------------ */
function parseReferenceString(input: string): number[] {
  return input
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter((s) => s !== '')
    .map((s) => parseInt(s, 10))
    .filter((n) => !isNaN(n));
}

/** ------------------------------------------------------------------ */
/** Generate a random reference string                                  */
/** ------------------------------------------------------------------ */
function generateRandomSequence(length: number, maxPage: number): string {
  const nums: number[] = [];
  for (let i = 0; i < length; i++) {
    nums.push(Math.floor(Math.random() * (maxPage + 1)));
  }
  return nums.join(', ');
}

/** ------------------------------------------------------------------ */
/** Easing token                                                         */
/** ------------------------------------------------------------------ */
const easeOutExpo = [0.16, 1, 0.3, 1] as [number, number, number, number];

/** ========================================================================= *
 *  PAGE COMPONENT
 *  ========================================================================= */
export default function PageReplacementPage() {
  // -- Input State -----------------------------------------------------
  const [refStringInput, setRefStringInput] = useState(PRESETS[0].value);
  const [frameCount, setFrameCount] = useState(3);
  const [selectedAlgos, setSelectedAlgos] = useState<string[]>([
    'OPT',
    'LRU',
    'FIFO',
  ]);

  // -- Simulation State ------------------------------------------------
  const [results, setResults] = useState<PageReplacementResult[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isStepMode, setIsStepMode] = useState(false);
  const [speed, setSpeed] = useState(500); // ms per step
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // -- Random Generator Modal ------------------------------------------
  const [showRandomModal, setShowRandomModal] = useState(false);
  const [randomLength, setRandomLength] = useState(20);
  const [randomMaxPage, setRandomMaxPage] = useState(7);

  // -- Error State -----------------------------------------------------
  const [error, setError] = useState<string | null>(null);

  /** Parsed reference string */
  const referenceString = parseReferenceString(refStringInput);

  /** Max steps across all results */
  const maxSteps =
    results.length > 0 ? results[0].referenceString.length : 0;

  /** ------------------------------------------------------------------ */
  /** Run simulation for all selected algorithms                          */
  /** ------------------------------------------------------------------ */
  const runSimulation = useCallback(() => {
    if (referenceString.length === 0) {
      setError('Please enter a valid reference string');
      return;
    }
    if (selectedAlgos.length === 0) {
      setError('Please select at least one algorithm');
      return;
    }
    setError(null);

    const newResults: PageReplacementResult[] = [];
    if (selectedAlgos.includes('OPT')) newResults.push(opt(referenceString, frameCount));
    if (selectedAlgos.includes('LRU')) newResults.push(lru(referenceString, frameCount));
    if (selectedAlgos.includes('FIFO')) newResults.push(fifo(referenceString, frameCount));

    setResults(newResults);
    setCurrentStep(maxSteps);
    setIsStepMode(false);
  }, [referenceString, frameCount, selectedAlgos, maxSteps]);

  /** ------------------------------------------------------------------ */
  /** Start step-by-step mode                                             */
  /** ------------------------------------------------------------------ */
  const startStepMode = useCallback(() => {
    if (referenceString.length === 0) {
      setError('Please enter a valid reference string');
      return;
    }
    if (selectedAlgos.length === 0) {
      setError('Please select at least one algorithm');
      return;
    }
    setError(null);

    const newResults: PageReplacementResult[] = [];
    if (selectedAlgos.includes('OPT')) newResults.push(opt(referenceString, frameCount));
    if (selectedAlgos.includes('LRU')) newResults.push(lru(referenceString, frameCount));
    if (selectedAlgos.includes('FIFO')) newResults.push(fifo(referenceString, frameCount));

    setResults(newResults);
    setCurrentStep(0);
    setIsStepMode(true);
  }, [referenceString, frameCount, selectedAlgos]);

  /** ------------------------------------------------------------------ */
  /** Advance one step in step mode                                       */
  /** ------------------------------------------------------------------ */
  const nextStep = useCallback(() => {
    if (currentStep < maxSteps) {
      setCurrentStep((s) => s + 1);
    }
  }, [currentStep, maxSteps]);

  /** ------------------------------------------------------------------ */
  /** Auto-play step mode                                                 */
  /** ------------------------------------------------------------------ */
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setCurrentStep((s) => {
          if (s >= maxSteps) {
            setIsRunning(false);
            return s;
          }
          return s + 1;
        });
      }, speed);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, maxSteps, speed]);

  /** ------------------------------------------------------------------ */
  /** Reset everything                                                    */
  /** ------------------------------------------------------------------ */
  const reset = useCallback(() => {
    setResults([]);
    setCurrentStep(0);
    setIsRunning(false);
    setIsStepMode(false);
    setError(null);
  }, []);

  /** ------------------------------------------------------------------ */
  /** Toggle algorithm selection                                          */
  /** ------------------------------------------------------------------ */
  const toggleAlgo = (algo: string) => {
    setSelectedAlgos((prev) =>
      prev.includes(algo) ? prev.filter((a) => a !== algo) : [...prev, algo]
    );
  };

  /** ------------------------------------------------------------------ */
  /** Handle random generate                                              */
  /** ------------------------------------------------------------------ */
  const handleRandomGenerate = () => {
    const seq = generateRandomSequence(randomLength, randomMaxPage);
    setRefStringInput(seq);
    setShowRandomModal(false);
  };

  /** ------------------------------------------------------------------ */
  /** Handle preset selection                                             */
  /** ------------------------------------------------------------------ */
  const applyPreset = (value: string) => {
    setRefStringInput(value);
  };

  /** ------------------------------------------------------------------ */
  /** Determine how many steps to show (all if not step mode)             */
  /** ------------------------------------------------------------------ */
  const visibleSteps = isStepMode ? currentStep : maxSteps;

  // =====================================================================
  //  RENDER
  // =====================================================================
  return (
    <Layout>
      <div className="flex h-[calc(100dvh-40px)]">
        {/* ============================================================ */}
        {/*  VISUALIZATION AREA (left 2/3)                               */}
        {/* ============================================================ */}
        <VisualizationArea>
          <ModuleHeader
            title="Page Replacement"
            subtitle="Simulate OPT, LRU, and FIFO page replacement strategies."
          />

          {/* Error Banner */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4 flex items-center gap-2 rounded-lg border border-vibe-red/30 bg-vibe-red/10 px-4 py-3 text-sm text-vibe-red"
              >
                <AlertCircle size={16} />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Visualization Content */}
          <div className="flex flex-1 flex-col gap-4 overflow-hidden">
            {/* Reference String Display */}
            <ReferenceStringDisplay
              referenceString={referenceString}
              visibleSteps={visibleSteps}
              isStepMode={isStepMode}
            />

            {/* Results Area */}
            {results.length > 0 ? (
              <div className="flex flex-1 flex-col gap-4 overflow-hidden">
                {/* Comparison Bar Chart */}
                {results.length > 1 && (
                  <ComparisonChart
                    results={results}
                    visibleSteps={visibleSteps}
                  />
                )}

                {/* Per-Algorithm Matrix */}
                <div className="flex flex-1 flex-col gap-4 overflow-y-auto pr-2">
                  {results.map((result) => (
                    <AlgorithmMatrix
                      key={result.algorithm}
                      result={result}
                      visibleSteps={visibleSteps}
                    />
                  ))}
                </div>

                {/* Step Details (step mode) */}
                {isStepMode && visibleSteps > 0 && visibleSteps <= maxSteps && (
                  <StepDetails
                    results={results}
                    step={visibleSteps}
                  />
                )}
              </div>
            ) : (
              /* Empty State */
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-cell-border">
                <span className="font-mono text-sm uppercase tracking-[0.1em] text-text-muted">
                  Enter parameters and click Run
                </span>
                <p className="mt-2 text-sm text-text-secondary">
                  The frame matrix and fault visualization will appear here.
                </p>
              </div>
            )}
          </div>
        </VisualizationArea>

        {/* ============================================================ */}
        {/*  CONTROL PANEL (right 1/3)                                    */}
        {/* ============================================================ */}
        <ControlPanel>
          <div className="flex flex-col gap-5">
            <h2 className="font-space text-lg font-semibold text-text-primary">
              Parameters
            </h2>

            {/* Reference String Input */}
            <div className="flex flex-col gap-2">
              <label className="font-mono text-[11px] uppercase tracking-[0.05em] text-text-muted">
                Reference String
              </label>
              <textarea
                value={refStringInput}
                onChange={(e) => setRefStringInput(e.target.value)}
                rows={3}
                className="resize-none rounded-md border border-cell-border bg-bg-input px-3 py-2 font-mono text-sm text-text-primary outline-none transition-colors focus:border-accent-cyan"
                placeholder="e.g., 7, 0, 1, 2, 0, 3..."
              />
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setShowRandomModal(true)}
                  className="flex items-center gap-1.5 rounded-md border border-cell-border bg-transparent px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-accent-cyan hover:text-text-primary"
                >
                  <Shuffle size={12} />
                  Random
                </button>
                {PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => applyPreset(preset.value)}
                    className="rounded-md border border-cell-border bg-transparent px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-accent-cyan hover:text-text-primary"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Frame Count */}
            <div className="flex flex-col gap-2">
              <label className="font-mono text-[11px] uppercase tracking-[0.05em] text-text-muted">
                Frame Count ({frameCount})
              </label>
              <input
                type="range"
                min={1}
                max={6}
                value={frameCount}
                onChange={(e) => setFrameCount(parseInt(e.target.value))}
                className="w-full accent-accent-cyan"
              />
              <div className="flex justify-between font-mono text-[10px] text-text-muted">
                <span>1</span>
                <span>2</span>
                <span>3</span>
                <span>4</span>
                <span>5</span>
                <span>6</span>
              </div>
            </div>

            {/* Algorithm Selection */}
            <div className="flex flex-col gap-2">
              <label className="font-mono text-[11px] uppercase tracking-[0.05em] text-text-muted">
                Algorithms
              </label>
              <div className="flex flex-col gap-1.5">
                {['OPT', 'LRU', 'FIFO'].map((algo) => (
                  <button
                    key={algo}
                    onClick={() => toggleAlgo(algo)}
                    className="flex items-center gap-2 rounded-md border px-3 py-2 text-left text-sm transition-all duration-200"
                    style={{
                      borderColor: selectedAlgos.includes(algo)
                        ? ALGO_COLORS[algo]
                        : 'var(--cell-border)',
                      backgroundColor: selectedAlgos.includes(algo)
                        ? `${ALGO_COLORS[algo]}15`
                        : 'transparent',
                      color: selectedAlgos.includes(algo)
                        ? ALGO_COLORS[algo]
                        : 'var(--text-secondary)',
                    }}
                  >
                    {selectedAlgos.includes(algo) ? (
                      <Check size={14} style={{ color: ALGO_COLORS[algo] }} />
                    ) : (
                      <X size={14} className="text-text-muted" />
                    )}
                    <span className="font-mono text-xs font-bold">
                      {algo}
                    </span>
                    <span className="text-xs opacity-70">
                      {algo === 'OPT'
                        ? 'Optimal'
                        : algo === 'LRU'
                          ? 'Least Recently Used'
                          : 'First In First Out'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Playback Controls */}
            <div className="flex flex-col gap-2">
              <label className="font-mono text-[11px] uppercase tracking-[0.05em] text-text-muted">
                Controls
              </label>
              <div className="flex gap-2">
                {/* Run / Resume */}
                <button
                  onClick={() => {
                    if (isStepMode && currentStep > 0) {
                      setIsRunning((r) => !r);
                    } else {
                      runSimulation();
                    }
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-accent-cyan px-4 py-2 text-sm font-semibold text-black transition-all hover:brightness-110"
                >
                  {isRunning ? (
                    <>
                      <Pause size={14} /> Pause
                    </>
                  ) : (
                    <>
                      <Play size={14} /> Run
                    </>
                  )}
                </button>

                {/* Next Step */}
                <button
                  onClick={() => {
                    if (!isStepMode || results.length === 0) {
                      startStepMode();
                    } else {
                      nextStep();
                    }
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-cell-border bg-transparent px-4 py-2 text-sm font-medium text-text-secondary transition-colors hover:border-accent-cyan hover:text-text-primary"
                >
                  <SkipForward size={14} /> Step
                </button>

                {/* Reset */}
                <button
                  onClick={reset}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-cell-border bg-transparent px-4 py-2 text-sm font-medium text-text-secondary transition-colors hover:border-accent-cyan hover:text-text-primary"
                >
                  <RotateCcw size={14} /> Reset
                </button>
              </div>
            </div>

            {/* Speed Slider */}
            <div className="flex flex-col gap-2">
              <label className="font-mono text-[11px] uppercase tracking-[0.05em] text-text-muted">
                Playback Speed ({speed}ms)
              </label>
              <input
                type="range"
                min={100}
                max={2000}
                step={100}
                value={speed}
                onChange={(e) => setSpeed(parseInt(e.target.value))}
                className="w-full accent-accent-cyan"
              />
              <div className="flex justify-between font-mono text-[10px] text-text-muted">
                <span>Fast (100ms)</span>
                <span>Slow (2s)</span>
              </div>
            </div>

            {/* Live Metrics */}
            {results.length > 0 && (
              <div className="flex flex-col gap-3">
                <label className="font-mono text-[11px] uppercase tracking-[0.05em] text-text-muted">
                  Live Metrics
                </label>
                <div className="flex flex-col gap-2">
                  {results.map((result) => (
                    <MetricsCard
                      key={result.algorithm}
                      result={result}
                      visibleSteps={visibleSteps}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </ControlPanel>
      </div>

      {/* ============================================================== */}
      {/*  RANDOM GENERATOR MODAL                                         */}
      {/* ============================================================== */}
      <AnimatePresence>
        {showRandomModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50"
            onClick={() => setShowRandomModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.2, ease: easeOutExpo }}
              onClick={(e) => e.stopPropagation()}
              className="w-[320px] rounded-xl border border-cell-border bg-bg-panel p-5 shadow-xl"
            >
              <h3 className="mb-4 font-space text-base font-semibold text-text-primary">
                Random Sequence
              </h3>
              <div className="mb-4 flex flex-col gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                    Length
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={30}
                    value={randomLength}
                    onChange={(e) =>
                      setRandomLength(
                        Math.max(5, Math.min(30, parseInt(e.target.value) || 5))
                      )
                    }
                    className="w-full rounded-md border border-cell-border bg-bg-input px-3 py-2 font-mono text-sm text-text-primary outline-none focus:border-accent-cyan"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
                    Max Page Number
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={9}
                    value={randomMaxPage}
                    onChange={(e) =>
                      setRandomMaxPage(
                        Math.max(1, Math.min(9, parseInt(e.target.value) || 1))
                      )
                    }
                    className="w-full rounded-md border border-cell-border bg-bg-input px-3 py-2 font-mono text-sm text-text-primary outline-none focus:border-accent-cyan"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowRandomModal(false)}
                  className="flex-1 rounded-md border border-cell-border bg-transparent py-2 text-sm font-medium text-text-secondary transition-colors hover:border-accent-cyan hover:text-text-primary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRandomGenerate}
                  className="flex-1 rounded-md bg-accent-cyan py-2 text-sm font-semibold text-black transition-all hover:brightness-110"
                >
                  Generate
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}

/** ========================================================================= *
 *  REFERENCE STRING DISPLAY (horizontal boxes)
 *  ========================================================================= */
function ReferenceStringDisplay({
  referenceString,
  visibleSteps,
  isStepMode,
}: {
  referenceString: number[];
  visibleSteps: number;
  isStepMode: boolean;
}) {
  if (referenceString.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="font-mono text-[10px] uppercase tracking-[0.05em] text-text-muted">
        Reference Sequence ({referenceString.length} refs)
      </div>
      <div className="flex gap-1 overflow-x-auto pb-1">
        {referenceString.map((page, idx) => {
          const isActive = isStepMode && idx === visibleSteps - 1;
          const isCompleted = !isStepMode || idx < visibleSteps;
          const isPending = isStepMode && idx >= visibleSteps;

          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.02, duration: 0.2, ease: easeOutExpo }}
              className="flex flex-col items-center gap-0.5"
            >
              <div
                className="flex h-8 w-8 items-center justify-center rounded border font-mono text-xs font-bold transition-all duration-200"
                style={{
                  borderColor: isActive
                    ? 'var(--accent-cyan)'
                    : isCompleted
                      ? 'var(--vibe-blue)'
                      : 'var(--cell-border)',
                  backgroundColor: isActive
                    ? 'rgba(6, 182, 212, 0.2)'
                    : isCompleted
                      ? 'rgba(59, 130, 246, 0.15)'
                      : 'var(--cell-empty)',
                  color: isPending
                    ? 'var(--text-muted)'
                    : 'var(--text-primary)',
                  boxShadow: isActive
                    ? '0 0 12px rgba(6, 182, 212, 0.4)'
                    : 'none',
                }}
              >
                {page}
              </div>
              {/* Step number below */}
              <span className="font-mono text-[8px] text-text-muted">
                {idx + 1}
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/** ========================================================================= *
 *  ALGORITHM MATRIX (memory frame grid per algorithm)
 *  ========================================================================= */
function AlgorithmMatrix({
  result,
  visibleSteps,
}: {
  result: PageReplacementResult;
  visibleSteps: number;
}) {
  const { algorithm, frameCount, steps } = result;
  const color = ALGO_COLORS[algorithm];

  // Show only steps up to visibleSteps
  const displaySteps = steps.slice(0, visibleSteps);

  return (
    <div className="rounded-lg border border-cell-border bg-bg-panel p-4">
      {/* Algorithm Header */}
      <div className="mb-3 flex items-center gap-2">
        <div
          className="h-3 w-3 rounded-full"
          style={{ backgroundColor: color }}
        />
        <h3 className="font-space text-sm font-semibold text-text-primary">
          {algorithm}
        </h3>
        {visibleSteps === result.referenceString.length && (
          <span className="ml-auto font-mono text-[10px] text-text-muted">
            {result.totalFaults} faults / {result.totalHits} hits
          </span>
        )}
      </div>

      {/* Matrix Grid */}
      <div className="overflow-x-auto">
        <div className="flex gap-0.5">
          {/* Header row: reference values */}
          <div className="flex flex-col gap-0.5">
            {/* Corner cell */}
            <div className="flex h-[52px] w-[52px] items-center justify-center rounded bg-surface-hover">
              <span className="font-mono text-[9px] uppercase tracking-[0.05em] text-text-muted">
                Ref
              </span>
            </div>
            {/* Frame labels */}
            {Array.from({ length: frameCount }).map((_, i) => (
              <div
                key={i}
                className="flex h-[52px] w-[52px] items-center justify-center rounded bg-surface-hover"
              >
                <span className="font-mono text-[9px] uppercase tracking-[0.05em] text-text-muted">
                  F{i}
                </span>
              </div>
            ))}
          </div>

          {/* Step columns */}
          {displaySteps.map((step, colIdx) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: colIdx < 10 ? colIdx * 0.03 : 0,
                duration: 0.2,
                ease: easeOutExpo,
              }}
              className="flex flex-col gap-0.5"
            >
              {/* Reference value header */}
              <div
                className="relative flex h-[52px] w-[52px] items-center justify-center rounded font-mono text-sm font-bold transition-colors duration-300"
                style={{
                  backgroundColor: 'var(--surface-hover)',
                  color: 'var(--text-primary)',
                  borderBottom: step.isHit
                    ? '2px solid var(--vibe-green)'
                    : '2px solid var(--vibe-red)',
                }}
              >
                {step.reference}
                {/* Hit/Fault indicator */}
                <span
                  className="absolute right-0.5 top-0.5 font-mono text-[8px] font-bold"
                  style={{
                    color: step.isHit
                      ? 'var(--vibe-green)'
                      : 'var(--vibe-red)',
                  }}
                >
                  {step.isHit ? '✓' : 'F'}
                </span>
              </div>

              {/* Frame cells */}
              {step.frames.map((frameContent, frameIdx) => (
                <MatrixCell
                  key={frameIdx}
                  content={frameContent}
                  isVictim={step.victimFrame === frameIdx && !step.isHit}
                  isNew={
                    step.victimFrame === frameIdx && !step.isHit && frameContent !== null
                  }
                  colIdx={colIdx}
                  algoColor={color}
                />
              ))}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** ========================================================================= *
 *  MATRIX CELL (single frame cell with animations)
 *  ========================================================================= */
function MatrixCell({
  content,
  isVictim,
  isNew,
  colIdx,
  algoColor,
}: {
  content: number | null;
  isVictim: boolean;
  isNew: boolean;
  colIdx: number;
  algoColor: string;
}) {
  const isEmpty = content === null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{
        opacity: 1,
        scale: 1,
        backgroundColor: isEmpty
          ? '#18181B'
          : isNew
            ? algoColor
            : `${algoColor}30`,
      }}
      transition={{
        delay: colIdx < 10 ? colIdx * 0.03 : 0,
        duration: 0.25,
        ease: easeOutExpo,
      }}
      className="flex h-[52px] w-[52px] items-center justify-center rounded border border-cell-border font-mono text-sm font-bold"
      style={{
        color: isEmpty ? '#52525B' : '#FFFFFF',
        borderColor: isVictim ? '#EF4444' : '#27272A',
        boxShadow: isNew ? `0 0 10px ${algoColor}50` : 'none',
      }}
    >
      <AnimatePresence mode="wait">
        {isEmpty ? (
          <motion.span
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-text-muted"
          >
            —
          </motion.span>
        ) : (
          <motion.span
            key={content}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ duration: 0.2, ease: easeOutExpo }}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** ========================================================================= *
 *  COMPARISON CHART (bar chart of fault counts)
 *  ========================================================================= */
function ComparisonChart({
  results,
  visibleSteps,
}: {
  results: PageReplacementResult[];
  visibleSteps: number;
}) {
  // Calculate faults up to visibleSteps
  const chartData = results.map((r) => {
    const stepsUpTo = r.steps.slice(0, visibleSteps);
    const faults = stepsUpTo.filter((s) => !s.isHit).length;
    const hits = stepsUpTo.filter((s) => s.isHit).length;
    return { algorithm: r.algorithm, faults, hits, color: ALGO_COLORS[r.algorithm] };
  });

  const maxFaults = Math.max(...chartData.map((d) => d.faults), 1);
  const bestAlgo = chartData.reduce((best, cur) =>
    cur.faults < best.faults ? cur : best
  );

  return (
    <div className="rounded-lg border border-cell-border bg-bg-panel p-4">
      <h3 className="mb-3 font-space text-sm font-semibold text-text-primary">
        Fault Comparison
      </h3>
      <div className="flex gap-6">
        {chartData.map((d) => {
          const barHeight = Math.max((d.faults / maxFaults) * 100, 8);
          const isBest = d.algorithm === bestAlgo.algorithm;

          return (
            <div key={d.algorithm} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex items-end" style={{ height: '80px' }}>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${barHeight}%` }}
                  transition={{ duration: 0.4, ease: easeOutExpo }}
                  className="w-12 rounded-t"
                  style={{
                    backgroundColor: d.color,
                    boxShadow: isBest
                      ? `0 0 15px ${d.color}60`
                      : 'none',
                  }}
                />
              </div>
              <div className="flex items-center gap-1">
                <span
                  className="font-mono text-xs font-bold"
                  style={{ color: d.color }}
                >
                  {d.algorithm}
                </span>
                {isBest && visibleSteps === results[0].referenceString.length && (
                  <Trophy size={12} className="text-vibe-yellow" />
                )}
              </div>
              <span className="font-mono text-[10px] text-text-muted">
                {d.faults}F / {d.hits}H
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** ========================================================================= *
 *  METRICS CARD (per-algorithm stats)
 *  ========================================================================= */
function MetricsCard({
  result,
  visibleSteps,
}: {
  result: PageReplacementResult;
  visibleSteps: number;
}) {
  const stepsUpTo = result.steps.slice(0, visibleSteps);
  const faults = stepsUpTo.filter((s) => !s.isHit).length;
  const hits = stepsUpTo.filter((s) => s.isHit).length;
  const total = stepsUpTo.length;
  const faultRate = total > 0 ? ((faults / total) * 100).toFixed(1) : '0.0';
  const hitRate = total > 0 ? ((hits / total) * 100).toFixed(1) : '0.0';
  const color = ALGO_COLORS[result.algorithm];

  return (
    <div
      className="rounded-md border p-3"
      style={{
        borderColor: `${color}30`,
        backgroundColor: `${color}08`,
      }}
    >
      <div className="mb-2 flex items-center gap-2">
        <div className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.05em]" style={{ color }}>
          {result.algorithm}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.05em] text-text-muted">
            Faults
          </div>
          <motion.div
            key={faults}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.3, ease: easeOutExpo }}
            className="font-mono text-lg font-bold text-vibe-red"
          >
            {faults}
          </motion.div>
        </div>
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.05em] text-text-muted">
            Hits
          </div>
          <div className="font-mono text-lg font-bold text-vibe-green">
            {hits}
          </div>
        </div>
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.05em] text-text-muted">
            Fault %
          </div>
          <div className="font-mono text-sm font-bold text-text-primary">
            {faultRate}%
          </div>
        </div>
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.05em] text-text-muted">
            Hit %
          </div>
          <div className="font-mono text-sm font-bold text-text-primary">
            {hitRate}%
          </div>
        </div>
      </div>
    </div>
  );
}

/** ========================================================================= *
 *  STEP DETAILS (explanation for current step)
 *  ========================================================================= */
function StepDetails({
  results,
  step,
}: {
  results: PageReplacementResult[];
  step: number;
}) {
  return (
    <div className="rounded-lg border border-accent-cyan/30 bg-accent-cyan-dim p-4">
      <div className="mb-2 flex items-center gap-2">
        <ChevronRight size={14} className="text-accent-cyan" />
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.05em] text-accent-cyan">
          Step {step} Details
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        {results.map((result) => {
          const s = result.steps[step - 1];
          if (!s) return null;
          return (
            <div key={result.algorithm} className="text-sm">
              <span
                className="mr-2 font-mono text-xs font-bold"
                style={{ color: ALGO_COLORS[result.algorithm] }}
              >
                {result.algorithm}
              </span>
              <span
                className={
                  s.isHit ? 'text-vibe-green' : 'text-vibe-red'
                }
              >
                {s.isHit ? '✓ HIT' : '✗ FAULT'}
              </span>
              <span className="ml-2 text-text-secondary">
                {s.description}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
