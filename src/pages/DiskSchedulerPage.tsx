import Layout, {
  ControlPanel,
  VisualizationArea,
  ModuleHeader,
} from '../components/Layout';

/**
 * Disk Scheduling Page — placeholder stub.
 *
 * Full-viewport SSTF/SCAN simulation with dynamic trajectory chart.
 * Coming soon.
 */
export default function DiskSchedulerPage() {
  return (
    <Layout>
      <div className="flex h-[calc(100dvh-40px)]">
        <VisualizationArea>
          <ModuleHeader
            title="Disk Scheduling"
            subtitle="Analyze SSTF and SCAN disk arm scheduling algorithms."
          />
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-cell-border">
            <span className="font-mono text-sm uppercase tracking-[0.1em] text-text-muted">
              Simulation Coming Soon
            </span>
            <p className="mt-2 text-sm text-text-secondary">
              Dynamic trajectory chart and seek time metrics will appear here.
            </p>
          </div>
        </VisualizationArea>
        <ControlPanel>
          <h2 className="mb-4 font-space text-lg font-semibold text-text-primary">
            Parameters
          </h2>
          <p className="text-sm text-text-secondary">
            Disk request queue, initial head position, and algorithm selection
            will appear here.
          </p>
        </ControlPanel>
      </div>
    </Layout>
  );
}
