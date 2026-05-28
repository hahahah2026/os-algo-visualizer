import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Plus,
  Minus,
  Box,
  Lock,
  Unlock,
  CircleDot,
  Activity,
  Timer,
  Gauge,
} from 'lucide-react';
import Layout, {
  ControlPanel,
  VisualizationArea,
  ModuleHeader,
} from '../components/Layout';
import {
  createDefaultConfig,
  initializeState,
  simulationStep,
  updateProgress,
  addLog,
} from '../algorithms/producerConsumer';
import type {
  SimulationConfig,
  SimulationState,
  BufferCell,
  Thread,
  SemaphoreState,
  LogEvent,
} from '../algorithms/producerConsumer';

/* ------------------------------------------------------------------ */
/*  Helper: ease as tuple                                             */
/* ------------------------------------------------------------------ */
const easeOutExpo = [0.16, 1, 0.3, 1] as [number, number, number, number];

/* ------------------------------------------------------------------ */
/*  Status helpers                                                    */
/* ------------------------------------------------------------------ */
function threadStatusColor(status: Thread['status'], type: Thread['type']) {
  switch (status) {
    case 'IDLE':
      return 'bg-text-muted/20 border-text-muted/40 text-text-muted';
    case 'PRODUCING':
      return 'bg-accent-cyan/20 border-accent-cyan text-accent-cyan';
    case 'CONSUMING':
      return 'bg-accent-magenta/20 border-accent-magenta text-accent-magenta';
    case 'WAITING':
      return 'bg-vibe-yellow/20 border-vibe-yellow text-vibe-yellow';
    default:
      return '';
  }
}

function threadStatusLabel(status: Thread['status']) {
  return status;
}

function cellBackground(cell: BufferCell) {
  switch (cell.state) {
    case 'EMPTY':
      return 'bg-cell-empty';
    case 'FULL':
      return 'bg-vibe-green/30';
    case 'ACTIVE_PRODUCE':
      return 'bg-vibe-yellow/40';
    case 'ACTIVE_CONSUME':
      return 'bg-vibe-orange/40';
    default:
      return 'bg-cell-empty';
  }
}

function cellBorder(cell: BufferCell) {
  switch (cell.state) {
    case 'EMPTY':
      return 'border-cell-border';
    case 'FULL':
      return 'border-vibe-green';
    case 'ACTIVE_PRODUCE':
      return 'border-vibe-yellow';
    case 'ACTIVE_CONSUME':
      return 'border-vibe-orange';
    default:
      return 'border-cell-border';
  }
}

function logEventColor(type: LogEvent['type']) {
  switch (type) {
    case 'success':
      return 'text-vibe-green';
    case 'warning':
      return 'text-vibe-yellow';
    case 'error':
      return 'text-vibe-red';
    case 'semaphore':
      return 'text-accent-cyan';
    default:
      return 'text-text-secondary';
  }
}

/* ------------------------------------------------------------------ */
/*  Number input component                                            */
/* ------------------------------------------------------------------ */
function NumberInput({
  label,
  value,
  min,
  max,
  onChange,
  icon,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  icon: React.ReactNode;
}) {
  return (
    <div className="mb-3">
      <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-text-muted">
        {icon}
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onChange(Math.max(min, value - 1))}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-cell-border bg-bg-input text-text-secondary transition-colors hover:border-accent-cyan hover:text-accent-cyan"
        >
          <Minus size={14} />
        </button>
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => {
            const v = parseInt(e.target.value, 10);
            if (!isNaN(v)) onChange(Math.max(min, Math.min(max, v)));
          }}
          className="h-8 w-16 rounded-md border border-cell-border bg-bg-input text-center font-mono text-sm text-text-primary outline-none transition-colors focus:border-accent-cyan"
        />
        <button
          onClick={() => onChange(Math.min(max, value + 1))}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-cell-border bg-bg-input text-text-secondary transition-colors hover:border-accent-cyan hover:text-accent-cyan"
        >
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Slider component                                                  */
/* ------------------------------------------------------------------ */
function SpeedSlider({
  label,
  value,
  min,
  max,
  onChange,
  icon,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  icon: React.ReactNode;
}) {
  return (
    <div className="mb-3">
      <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-text-muted">
        {icon}
        {label}
      </label>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(parseInt(e.target.value, 10))}
          className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-surface-hover accent-accent-cyan"
        />
        <span className="w-14 text-right font-mono text-xs text-text-secondary">
          {value}ms
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main page component                                               */
/* ------------------------------------------------------------------ */
export default function ProducerConsumerPage() {
  const [config, setConfig] = useState<SimulationConfig>(createDefaultConfig());
  const [state, setState] = useState<SimulationState>(() =>
    initializeState(config)
  );

  // Animation frame ref for progress updates
  const lastFrameRef = useRef<number>(Date.now());
  const animFrameRef = useRef<number | null>(null);

  /* ---- Reset simulation ---- */
  const handleReset = useCallback(() => {
    setState(initializeState(config));
    lastFrameRef.current = Date.now();
  }, [config]);

  /* ---- Config change handlers with auto-reset ---- */
  const updateConfig = useCallback(
    (updates: Partial<SimulationConfig>) => {
      setConfig((prev) => {
        const next = { ...prev, ...updates };
        setState(initializeState(next));
        lastFrameRef.current = Date.now();
        return next;
      });
    },
    []
  );

  /* ---- Start / Pause ---- */
  const handleStartPause = useCallback(() => {
    setState((prev) => {
      if (!prev.isRunning) {
        // Start
        lastFrameRef.current = Date.now();
        return { ...prev, isRunning: true, isPaused: false };
      }
      // Pause
      return { ...prev, isPaused: !prev.isPaused };
    });
  }, []);

  /* ---- Step (single step in step mode) ---- */
  const handleStep = useCallback(() => {
    setState((prev) => {
      const { newState } = simulationStep(prev, config);
      return newState;
    });
  }, [config]);

  /* ---- Toggle step mode ---- */
  const toggleStepMode = useCallback(() => {
    setConfig((prev) => ({ ...prev, stepMode: !prev.stepMode }));
  }, []);

  /* ---- Main simulation loop ---- */
  useEffect(() => {
    if (!state.isRunning || state.isPaused) return;

    let running = true;

    const tick = () => {
      if (!running) return;

      const now = Date.now();
      const delta = now - lastFrameRef.current;
      lastFrameRef.current = now;

      setState((prev) => {
        let s = { ...prev };

        // Update progress of active threads
        s = updateProgress(s, config, delta);

        // Try to start new threads if not in step mode
        if (!config.stepMode) {
          const { newState } = simulationStep(s, config);
          s = newState;
        }

        return s;
      });

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      running = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [state.isRunning, state.isPaused, config]);

  /* ---- Cleanup on unmount ---- */
  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  /* ---- Re-initialize when config changes ---- */
  useEffect(() => {
    setState(initializeState(config));
  }, [config.bufferSize, config.producerCount, config.consumerCount]);

  /* ---- Buffer grid columns calculation ---- */
  const gridCols = config.bufferSize <= 4 ? 2 : config.bufferSize <= 9 ? 3 : 4;

  /* ---- Derived values ---- */
  const producers = state.threads.filter((t) => t.type === 'producer');
  const consumers = state.threads.filter((t) => t.type === 'consumer');

  return (
    <Layout>
      <div className="flex h-[calc(100dvh-40px)]">
        {/* ============================================== */}
        {/*  VISUALIZATION AREA (left 2/3)               */}
        {/* ============================================== */}
        <VisualizationArea>
          <ModuleHeader
            title="Producer-Consumer Sync"
            subtitle="Semaphore-based buffer management with continuous consumption constraints."
          />

          <div className="flex flex-1 flex-col gap-5 overflow-hidden">
            {/* ---- Semaphore Display ---- */}
            <SemaphoreDisplay semaphores={state.semaphores} />

            {/* ---- Buffer Grid ---- */}
            <div className="flex flex-1 flex-col items-center justify-center">
              <div className="mb-2 flex items-center gap-2">
                <Box size={14} className="text-text-muted" />
                <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-text-muted">
                  Buffer ({config.bufferSize} slots)
                </span>
                {state.consumerLock && (
                  <span className="ml-2 rounded-full bg-vibe-orange/20 px-2 py-0.5 text-[10px] font-medium text-vibe-orange">
                    Lock: {state.consumerLock} ({state.consumerItemsTaken}/{config.consecutiveCount})
                  </span>
                )}
              </div>
              <div
                className="grid gap-3"
                style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}
              >
                {state.buffer.map((cell) => (
                  <BufferCellView key={cell.index} cell={cell} />
                ))}
              </div>
            </div>

            {/* ---- Thread Status Cards ---- */}
            <div className="grid grid-cols-2 gap-3">
              {/* Producers */}
              <div>
                <span className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.1em] text-accent-cyan">
                  Producers
                </span>
                <div className="space-y-1.5">
                  {producers.map((t) => (
                    <ThreadCard key={t.id} thread={t} />
                  ))}
                </div>
              </div>
              {/* Consumers */}
              <div>
                <span className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.1em] text-accent-magenta">
                  Consumers
                </span>
                <div className="space-y-1.5">
                  {consumers.map((t) => (
                    <ThreadCard key={t.id} thread={t} />
                  ))}
                </div>
              </div>
            </div>

            {/* ---- Event Log ---- */}
            <EventLog logs={state.logs} />
          </div>
        </VisualizationArea>

        {/* ============================================== */}
        {/*  CONTROL PANEL (right 1/3)                     */}
        {/* ============================================== */}
        <ControlPanel>
          {/* --- System Parameters --- */}
          <div className="mb-6">
            <h2 className="mb-3 font-space text-lg font-semibold text-text-primary">
              System Parameters
            </h2>
            <NumberInput
              label="Buffer Size"
              value={config.bufferSize}
              min={4}
              max={16}
              onChange={(v) => updateConfig({ bufferSize: v })}
              icon={<Box size={12} />}
            />
            <NumberInput
              label="Producers"
              value={config.producerCount}
              min={1}
              max={5}
              onChange={(v) => updateConfig({ producerCount: v })}
              icon={<Activity size={12} />}
            />
            <NumberInput
              label="Consumers"
              value={config.consumerCount}
              min={1}
              max={5}
              onChange={(v) => updateConfig({ consumerCount: v })}
              icon={<Activity size={12} />}
            />
            <NumberInput
              label="Consecutive Consumption (n)"
              value={config.consecutiveCount}
              min={1}
              max={8}
              onChange={(v) => updateConfig({ consecutiveCount: v })}
              icon={<CircleDot size={12} />}
            />
          </div>

          {/* --- Speed Controls --- */}
          <div className="mb-6 border-t border-cell-border pt-4">
            <h2 className="mb-3 font-space text-lg font-semibold text-text-primary">
              Speed Controls
            </h2>
            <SpeedSlider
              label="Production Speed"
              value={config.productionSpeed}
              min={200}
              max={3000}
              onChange={(v) => updateConfig({ productionSpeed: v })}
              icon={<Timer size={12} />}
            />
            <SpeedSlider
              label="Consumption Speed"
              value={config.consumptionSpeed}
              min={200}
              max={3000}
              onChange={(v) => updateConfig({ consumptionSpeed: v })}
              icon={<Gauge size={12} />}
            />
          </div>

          {/* --- Simulation Controls --- */}
          <div className="mb-6 border-t border-cell-border pt-4">
            <h2 className="mb-3 font-space text-lg font-semibold text-text-primary">
              Simulation
            </h2>

            {/* Step mode toggle */}
            <button
              onClick={toggleStepMode}
              className={`mb-3 flex w-full items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-all ${
                config.stepMode
                  ? 'border-accent-cyan bg-accent-cyan/10 text-accent-cyan'
                  : 'border-cell-border bg-transparent text-text-secondary hover:border-accent-cyan hover:text-text-primary'
              }`}
            >
              <SkipForward size={14} />
              {config.stepMode ? 'Step Mode: ON' : 'Step Mode: OFF'}
            </button>

            {/* Start / Pause */}
            <button
              onClick={handleStartPause}
              className="mb-2 flex w-full items-center justify-center gap-2 rounded-md bg-accent-cyan px-4 py-2.5 text-sm font-semibold text-black transition-all hover:brightness-110"
            >
              {state.isRunning && !state.isPaused ? (
                <>
                  <Pause size={16} />
                  Pause
                </>
              ) : (
                <>
                  <Play size={16} />
                  {state.isRunning && state.isPaused ? 'Resume' : 'Start'}
                </>
              )}
            </button>

            {/* Step (only in step mode or when paused) */}
            {(config.stepMode || state.isPaused) && (
              <motion.button
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                onClick={handleStep}
                className="mb-2 flex w-full items-center justify-center gap-2 rounded-md border border-accent-cyan/50 bg-accent-cyan/10 px-4 py-2 text-sm font-medium text-accent-cyan transition-all hover:bg-accent-cyan/20"
              >
                <SkipForward size={16} />
                Step Forward
              </motion.button>
            )}

            {/* Reset */}
            <button
              onClick={handleReset}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-cell-border bg-transparent px-4 py-2 text-sm font-medium text-text-secondary transition-all hover:border-vibe-red hover:text-vibe-red"
            >
              <RotateCcw size={16} />
              Reset
            </button>
          </div>

          {/* --- Legend --- */}
          <div className="border-t border-cell-border pt-4">
            <h2 className="mb-2 font-space text-sm font-semibold text-text-primary">
              Legend
            </h2>
            <div className="space-y-1.5 text-[11px] text-text-secondary">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-cell-empty border border-cell-border" />
                Empty Slot
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-vibe-green/30 border border-vibe-green" />
                Filled Slot
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-vibe-yellow/40 border border-vibe-yellow" />
                Producing
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-vibe-orange/40 border border-vibe-orange" />
                Consuming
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

/** Buffer cell with animation */
function BufferCellView({ cell }: { cell: BufferCell }) {
  const isActive =
    cell.state === 'ACTIVE_PRODUCE' || cell.state === 'ACTIVE_CONSUME';

  return (
    <motion.div
      layout
      initial={false}
      animate={{
        scale: isActive ? [1, 1.05, 1] : 1,
      }}
      transition={{
        scale: {
          duration: 0.6,
          repeat: isActive ? Infinity : 0,
          ease: easeOutExpo,
        },
      }}
      className={`relative flex h-20 w-20 items-center justify-center rounded-lg border-2 transition-colors duration-300 ${cellBackground(cell)} ${cellBorder(cell)}`}
    >
      {/* Slot index */}
      <span className="absolute left-1.5 top-1 font-mono text-[9px] text-text-muted">
        {cell.index}
      </span>

      {/* Cell content */}
      {cell.state === 'FULL' && cell.itemId && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.3, ease: easeOutExpo }}
          className="flex flex-col items-center gap-0.5"
        >
          <span className="h-4 w-4 rounded-full bg-vibe-green shadow-[0_0_8px_rgba(74,222,128,0.5)]" />
          <span className="font-mono text-[8px] text-vibe-green">
            {cell.itemId}
          </span>
        </motion.div>
      )}

      {cell.state === 'ACTIVE_PRODUCE' && (
        <motion.div
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 0.8, repeat: Infinity }}
        >
          <Plus size={20} className="text-vibe-yellow" />
        </motion.div>
      )}

      {cell.state === 'ACTIVE_CONSUME' && (
        <motion.div
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 0.8, repeat: Infinity }}
        >
          <Minus size={20} className="text-vibe-orange" />
        </motion.div>
      )}

      {cell.state === 'EMPTY' && (
        <span className="text-[10px] text-text-muted">—</span>
      )}
    </motion.div>
  );
}

/** Semaphore display cards */
function SemaphoreDisplay({
  semaphores,
}: {
  semaphores: SemaphoreState;
}) {
  return (
    <div className="flex gap-3">
      {/* mutex */}
      <motion.div
        animate={semaphores.mutex === 0 ? { scale: [1, 1.1, 1] } : {}}
        transition={{ duration: 0.3 }}
        className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
          semaphores.mutex === 0
            ? 'border-vibe-red bg-vibe-red/10'
            : 'border-vibe-green bg-vibe-green/10'
        }`}
      >
        {semaphores.mutex === 0 ? (
          <Lock size={14} className="text-vibe-red" />
        ) : (
          <Unlock size={14} className="text-vibe-green" />
        )}
        <div className="flex flex-col">
          <span className="text-[9px] font-medium uppercase tracking-[0.1em] text-text-muted">
            mutex
          </span>
          <span
            className={`font-mono text-lg font-bold leading-none ${
              semaphores.mutex === 0 ? 'text-vibe-red' : 'text-vibe-green'
            }`}
          >
            {semaphores.mutex}
          </span>
        </div>
      </motion.div>

      {/* empty */}
      <div className="flex items-center gap-2 rounded-lg border border-cell-border bg-bg-input px-3 py-2">
        <Box size={14} className="text-accent-cyan" />
        <div className="flex flex-col">
          <span className="text-[9px] font-medium uppercase tracking-[0.1em] text-text-muted">
            empty
          </span>
          <motion.span
            key={semaphores.empty}
            initial={{ scale: 1.3 }}
            animate={{ scale: 1 }}
            className="font-mono text-lg font-bold leading-none text-accent-cyan"
          >
            {semaphores.empty}
          </motion.span>
        </div>
      </div>

      {/* full */}
      <div className="flex items-center gap-2 rounded-lg border border-cell-border bg-bg-input px-3 py-2">
        <CircleDot size={14} className="text-vibe-green" />
        <div className="flex flex-col">
          <span className="text-[9px] font-medium uppercase tracking-[0.1em] text-text-muted">
            full
          </span>
          <motion.span
            key={semaphores.full}
            initial={{ scale: 1.3 }}
            animate={{ scale: 1 }}
            className="font-mono text-lg font-bold leading-none text-vibe-green"
          >
            {semaphores.full}
          </motion.span>
        </div>
      </div>
    </div>
  );
}

/** Thread status card with progress bar */
function ThreadCard({ thread }: { thread: Thread }) {
  const isActive = thread.status === 'PRODUCING' || thread.status === 'CONSUMING';

  return (
    <motion.div
      layout
      className={`rounded-md border p-2 transition-colors ${threadStatusColor(thread.status, thread.type)}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              thread.status === 'IDLE'
                ? 'bg-text-muted'
                : thread.status === 'PRODUCING'
                ? 'bg-accent-cyan'
                : thread.status === 'CONSUMING'
                ? 'bg-accent-magenta'
                : 'bg-vibe-yellow'
            }`}
          />
          <span className="font-mono text-[11px] font-medium">{thread.id}</span>
        </div>
        <span className="text-[10px] font-medium uppercase">
          {threadStatusLabel(thread.status)}
        </span>
      </div>

      {/* Progress bar for active threads */}
      <AnimatePresence>
        {isActive && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mt-1.5"
          >
            <div className="h-1 w-full overflow-hidden rounded-full bg-black/30">
              <motion.div
                className={`h-full rounded-full ${
                  thread.type === 'producer' ? 'bg-accent-cyan' : 'bg-accent-magenta'
                }`}
                style={{ width: `${thread.progress}%` }}
                transition={{ duration: 0.05 }}
              />
            </div>
            <div className="mt-0.5 text-right font-mono text-[8px]">
              {Math.round(thread.progress)}%
              {thread.targetSlot >= 0 && ` · slot ${thread.targetSlot}`}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** Event log panel */
function EventLog({ logs }: { logs: LogEvent[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to top (newest events)
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [logs.length]);

  return (
    <div className="flex h-[180px] flex-col rounded-lg border border-cell-border bg-bg-input">
      <div className="flex items-center gap-2 border-b border-cell-border px-3 py-2">
        <Activity size={12} className="text-text-muted" />
        <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-text-muted">
          Event Log
        </span>
        <span className="ml-auto font-mono text-[9px] text-text-muted">
          {logs.length} events
        </span>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-2">
        <AnimatePresence initial={false}>
          {logs.length === 0 ? (
            <p className="py-4 text-center text-xs text-text-muted">
              Events will appear here when the simulation starts.
            </p>
          ) : (
            logs.map((log) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: easeOutExpo }}
                className={`mb-1 font-mono text-[11px] leading-tight ${logEventColor(log.type)}`}
              >
                {log.message}
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
