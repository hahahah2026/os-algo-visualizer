import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Timer,
  ArrowLeftRight,
  Shield,
  Layers,
  HardDrive,
  Cpu,
} from 'lucide-react';
import type { ReactNode } from 'react';
import ParticleField from '../components/ParticleField';

/** Easing tokens from design system */
const easeOutExpo = [0.16, 1, 0.3, 1] as [number, number, number, number];

/** ------------------------------------------------------------------ */
/** Module card data                                                    */
/** ------------------------------------------------------------------ */

interface ModuleCardData {
  route: string;
  abbr: string;
  title: string;
  description: string;
  icon: ReactNode;
  pills: string[];
  accentColor: string;
}

const MODULES: ModuleCardData[] = [
  {
    route: '/scheduler',
    abbr: 'CPU SCH',
    title: 'CPU Scheduling',
    description:
      'Simulate FCFS, RR, SJF, and HRRN scheduling algorithms with real-time Gantt charts and performance metrics.',
    icon: <Timer size={28} />,
    pills: ['FCFS', 'RR', 'SJF', 'HRRN'],
    accentColor: '#06B6D4',
  },
  {
    route: '/producer-consumer',
    abbr: 'P-C SYNC',
    title: 'Producer-Consumer',
    description:
      'Visualize semaphore-based synchronization with animated buffer grids and thread state transitions.',
    icon: <ArrowLeftRight size={28} />,
    pills: ['Semaphore', 'Mutex', 'Buffer'],
    accentColor: '#FACC15',
  },
  {
    route: '/banker',
    abbr: 'BANKER',
    title: "Banker's Algorithm",
    description:
      'Explore deadlock avoidance through resource allocation matrices and safety sequence detection.',
    icon: <Shield size={28} />,
    pills: ['Safety', 'Allocation', 'Request'],
    accentColor: '#4ADE80',
  },
  {
    route: '/page-replacement',
    abbr: 'PAGE REP',
    title: 'Page Replacement',
    description:
      'Compare OPT, LRU, and FIFO page replacement strategies with matrix memory visualization.',
    icon: <Layers size={28} />,
    pills: ['OPT', 'LRU', 'FIFO'],
    accentColor: '#F472B6',
  },
  {
    route: '/disk-scheduler',
    abbr: 'DISK SCH',
    title: 'Disk Scheduling',
    description:
      'Analyze SSTF and SCAN disk arm scheduling algorithms with dynamic trajectory charts.',
    icon: <HardDrive size={28} />,
    pills: ['SSTF', 'SCAN'],
    accentColor: '#A78BFA',
  },
];

/** ------------------------------------------------------------------ */
/** Navbar for Home Page                                                */
/** ------------------------------------------------------------------ */

function HomeNavbar() {
  return (
    <nav className="fixed left-0 top-0 z-50 flex h-[100dvh] w-[280px] flex-col border-r border-cell-border bg-bg-panel">
      {/* Logo Header */}
      <div className="flex items-center gap-3 border-b border-cell-border px-6 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-cyan-dim">
          <Cpu size={22} className="text-accent-cyan" />
        </div>
        <div className="flex flex-col">
          <span className="font-space text-sm font-bold tracking-[0.05em] text-text-primary">
            OS VISUALIZER
          </span>
          <span className="font-mono text-[10px] tracking-[0.1em] text-text-muted">
            ALGORITHM LAB
          </span>
        </div>
      </div>

      {/* Nav Items */}
      <div className="flex flex-1 flex-col gap-1 px-3 py-4">
        {MODULES.map((mod, index) => (
          <motion.div
            key={mod.route}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              delay: 0.1 + index * 0.05,
              duration: 0.5,
              ease: easeOutExpo,
            }}
          >
            <Link
              to={mod.route}
              className="group flex items-center gap-3 rounded-lg px-3 py-3 transition-colors duration-200 hover:bg-surface-hover"
            >
              <span className="text-text-secondary transition-colors duration-200 group-hover:text-accent-cyan">
                {mod.icon}
              </span>
              <div className="flex flex-col">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-text-muted">
                  {mod.abbr}
                </span>
                <span className="text-[13px] font-medium text-text-secondary transition-colors duration-200 group-hover:text-text-primary">
                  {mod.title}
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Status Footer */}
      <div className="border-t border-cell-border px-6 py-4">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-vibe-green opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-vibe-green" />
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-text-secondary">
            System Active
          </span>
        </div>
      </div>
    </nav>
  );
}

/** ------------------------------------------------------------------ */
/** Hero Section                                                        */
/** ------------------------------------------------------------------ */

function HeroSection() {
  return (
    <section className="relative flex min-h-[50dvh] flex-col items-center justify-center overflow-hidden px-8 py-16">
      {/* Particle background */}
      <ParticleField />

      {/* Hero text content */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <motion.h1
          className="font-space text-[clamp(48px,7vw,96px)] font-bold uppercase leading-none tracking-[-0.02em] text-text-primary"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: easeOutExpo, delay: 0.2 }}
        >
          OS ALGORITHM
          <br />
          VISUALIZER
        </motion.h1>

        <motion.p
          className="mt-6 max-w-[500px] text-base leading-relaxed text-text-secondary"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: easeOutExpo, delay: 0.4 }}
        >
          Interactive simulation and visualization of core operating system
          algorithms. Select a module to begin.
        </motion.p>

        {/* Cyan gradient divider */}
        <motion.div
          className="mt-8 h-[1px] w-[100px]"
          style={{
            background:
              'linear-gradient(90deg, transparent, var(--accent-cyan), transparent)',
          }}
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: easeOutExpo, delay: 0.6 }}
        />
      </div>
    </section>
  );
}

/** ------------------------------------------------------------------ */
/** Module Card                                                         */
/** ------------------------------------------------------------------ */

function ModuleCard({
  module,
  index,
}: {
  module: ModuleCardData;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.6,
        ease: easeOutExpo,
        delay: 0.5 + index * 0.1,
      }}
    >
      <Link
        to={module.route}
        className="group flex h-full flex-col rounded-xl border border-cell-border bg-bg-panel p-8 transition-all duration-300 hover:-translate-y-1 hover:border-accent-cyan hover:shadow-cyan-glow"
      >
        {/* Icon + Abbreviation */}
        <div className="mb-4 flex items-center justify-between">
          <span
            className="transition-colors duration-300 group-hover:text-accent-cyan"
            style={{ color: module.accentColor }}
          >
            {module.icon}
          </span>
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-accent-cyan">
            {module.abbr}
          </span>
        </div>

        {/* Title */}
        <h3 className="font-space text-2xl font-semibold text-text-primary">
          {module.title}
        </h3>

        {/* Description */}
        <p className="mt-2 flex-1 text-sm leading-relaxed tracking-[0.01em] text-text-secondary">
          {module.description}
        </p>

        {/* Pills */}
        <div className="mt-5 flex flex-wrap gap-2">
          {module.pills.map((pill) => (
            <span
              key={pill}
              className="rounded bg-bg-input px-2 py-1 font-mono text-[11px] uppercase tracking-[0.05em] text-text-secondary"
            >
              {pill}
            </span>
          ))}
        </div>
      </Link>
    </motion.div>
  );
}

/** ------------------------------------------------------------------ */
/** Module Grid Section                                                 */
/** ------------------------------------------------------------------ */

function ModuleGrid() {
  return (
    <section className="px-10 pb-16">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-6">
        {MODULES.map((mod, index) => (
          <ModuleCard key={mod.route} module={mod} index={index} />
        ))}
      </div>
    </section>
  );
}

/** ------------------------------------------------------------------ */
/** Home / Dashboard Page                                               */
/** ------------------------------------------------------------------ */

export default function Home() {
  return (
    <div className="flex min-h-[100dvh] w-full bg-bg-base">
      {/* Sidebar */}
      <HomeNavbar />

      {/* Main Content */}
      <div className="ml-[280px] w-[calc(100vw-280px)]">
        <HeroSection />
        <ModuleGrid />
      </div>
    </div>
  );
}
