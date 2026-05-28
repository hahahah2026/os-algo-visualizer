import Layout, {
  ControlPanel,
  VisualizationArea,
  ModuleHeader,
} from '../components/Layout';

/**
 * CPU Scheduling Page — placeholder stub.
 *
 * Full-viewport FCFS/RR/SJF/HRRN simulation with Gantt chart
 * and metric panels. Coming soon.
 */
export default function SchedulerPage() {
  return (
    <Layout>
      <div className="flex h-[calc(100dvh-40px)]">
        <VisualizationArea>
          <ModuleHeader
            title="CPU Scheduling"
            subtitle="Simulate FCFS, RR, SJF, and HRRN scheduling algorithms."
          />
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-cell-border">
            <span className="font-mono text-sm uppercase tracking-[0.1em] text-text-muted">
              Simulation Coming Soon
            </span>
            <p className="mt-2 text-sm text-text-secondary">
              Gantt chart and metrics panel will appear here.
            </p>
          </div>
        </VisualizationArea>
        <ControlPanel>
          <h2 className="mb-4 font-space text-lg font-semibold text-text-primary">
            Parameters
          </h2>
          <p className="text-sm text-text-secondary">
            Process list, time quantum, and algorithm selection controls will
            appear here.
          </p>
        </ControlPanel>
      </div>
    </Layout>
  );
}
