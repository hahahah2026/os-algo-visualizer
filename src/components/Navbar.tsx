import { useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Cpu,
  Timer,
  ArrowLeftRight,
  Shield,
  Layers,
  HardDrive,
} from 'lucide-react';
import type { ReactNode } from 'react';

/** Navigation module descriptor */
interface NavModule {
  route: string;
  abbr: string;
  name: string;
  icon: ReactNode;
}

/** Five OS algorithm simulation modules */
const MODULES: NavModule[] = [
  {
    route: '/scheduler',
    abbr: 'CPU SCH',
    name: 'CPU Scheduling',
    icon: <Timer size={18} />,
  },
  {
    route: '/producer-consumer',
    abbr: 'P-C SYNC',
    name: 'Producer-Consumer',
    icon: <ArrowLeftRight size={18} />,
  },
  {
    route: '/banker',
    abbr: 'BANKER',
    name: "Banker's Algorithm",
    icon: <Shield size={18} />,
  },
  {
    route: '/page-replacement',
    abbr: 'PAGE REP',
    name: 'Page Replacement',
    icon: <Layers size={18} />,
  },
  {
    route: '/disk-scheduler',
    abbr: 'DISK SCH',
    name: 'Disk Scheduling',
    icon: <HardDrive size={18} />,
  },
];

/** Easing tokens */
const easeOutExpo = [0.16, 1, 0.3, 1] as [number, number, number, number];

/**
 * Fixed left sidebar navigation.
 * 280px wide, full viewport height. Contains logo, nav items, and status footer.
 */
export default function Navbar() {
  const location = useLocation();

  return (
    <nav
      className="fixed left-0 top-0 z-50 flex h-[100dvh] w-[280px] flex-col border-r border-cell-border bg-bg-panel"
      aria-label="Main Navigation"
    >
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

      {/* Navigation Items */}
      <div className="flex flex-1 flex-col gap-1 px-3 py-4">
        {MODULES.map((mod, index) => {
          const isActive = location.pathname === mod.route;
          return (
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
                className="group relative flex items-center gap-3 rounded-lg px-3 py-3 transition-colors duration-200"
                style={{
                  backgroundColor: isActive
                    ? 'rgba(6, 182, 212, 0.08)'
                    : 'transparent',
                }}
              >
                {/* Active left border indicator */}
                {isActive && (
                  <motion.div
                    layoutId="nav-active-indicator"
                    className="absolute left-0 top-0 h-full w-[2px] rounded-full bg-accent-cyan"
                    initial={{ height: 0 }}
                    animate={{ height: '100%' }}
                    transition={{ duration: 0.3, ease: easeOutExpo }}
                  />
                )}

                {/* Icon */}
                <span
                  className="transition-colors duration-200"
                  style={{
                    color: isActive
                      ? 'var(--accent-cyan)'
                      : 'var(--text-secondary)',
                  }}
                >
                  {mod.icon}
                </span>

                {/* Text */}
                <div className="flex flex-col">
                  <span
                    className="font-mono text-[10px] font-medium uppercase tracking-[0.1em]"
                    style={{
                      color: isActive
                        ? 'var(--accent-cyan)'
                        : 'var(--text-muted)',
                    }}
                  >
                    {mod.abbr}
                  </span>
                  <span
                    className="text-[13px] font-medium"
                    style={{
                      color: isActive
                        ? 'var(--text-primary)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    {mod.name}
                  </span>
                </div>
              </Link>
            </motion.div>
          );
        })}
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
