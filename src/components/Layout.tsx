import type { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

/** Easing tokens from design system */
const easeOutExpo = [0.16, 1, 0.3, 1] as [number, number, number, number];

/** Page transition variants for horizontal slide */
const pageVariants = {
  initial: {
    opacity: 0,
    x: '5vw',
  },
  animate: {
    opacity: 1,
    x: 0,
  },
  exit: {
    opacity: 0,
    x: '-5vw',
  },
};

const pageTransition = {
  duration: 0.5,
  ease: easeOutExpo,
};

/**
 * Main layout component.
 * Fixed sidebar (280px) + main content area with page transitions.
 * Each module page is a full-viewport scrollable area.
 */
export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();

  return (
    <div className="flex min-h-[100dvh] w-full bg-bg-base">
      {/* Fixed Sidebar */}
      <Navbar />

      {/* Main Content Area */}
      <div className="ml-[280px] flex min-h-[100dvh] w-[calc(100vw-280px)] flex-col">
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={pageTransition}
            className="flex-1"
          >
            {children}
          </motion.main>
        </AnimatePresence>
        <Footer />
      </div>
    </div>
  );
}

/**
 * ControlPanel wrapper — right side panel for module parameter controls.
 * 1/3 width, bg-panel, border-left separator.
 */
export function ControlPanel({ children }: { children: ReactNode }) {
  return (
    <aside className="flex h-full w-1/3 min-w-[320px] flex-col border-l border-cell-border bg-bg-panel">
      <div className="flex-1 overflow-y-auto p-6">{children}</div>
    </aside>
  );
}

/**
 * VisualizationArea — main workspace for Gantt charts, grids, tables, etc.
 * 2/3 width, with dot grid background pattern.
 */
export function VisualizationArea({ children }: { children: ReactNode }) {
  return (
    <section
      className="relative flex h-full w-2/3 flex-col bg-bg-base p-10"
      style={{
        backgroundImage: 'url(/bg-grid.svg)',
        backgroundRepeat: 'repeat',
      }}
    >
      {children}
    </section>
  );
}

/**
 * ModuleHeader — page title + subtitle for each module page.
 */
export function ModuleHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mb-6">
      <h1
        className="font-space text-[clamp(20px,2.5vw,28px)] font-semibold uppercase tracking-[-0.02em] text-text-primary"
        style={{ letterSpacing: '0.01em' }}
      >
        {title}
      </h1>
      <p className="mt-1 text-sm leading-relaxed tracking-[0.01em] text-text-secondary">
        {subtitle}
      </p>
    </div>
  );
}
