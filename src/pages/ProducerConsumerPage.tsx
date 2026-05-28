import Layout, {
  ControlPanel,
  VisualizationArea,
  ModuleHeader,
} from '../components/Layout';

/**
 * Producer-Consumer Page — placeholder stub.
 *
 * Full-viewport semaphore simulation with grid-based buffer visualization.
 * Coming soon.
 */
export default function ProducerConsumerPage() {
  return (
    <Layout>
      <div className="flex h-[calc(100dvh-40px)]">
        <VisualizationArea>
          <ModuleHeader
            title="Producer-Consumer"
            subtitle="Visualize semaphore-based synchronization with animated buffer grids."
          />
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-cell-border">
            <span className="font-mono text-sm uppercase tracking-[0.1em] text-text-muted">
              Simulation Coming Soon
            </span>
            <p className="mt-2 text-sm text-text-secondary">
              Buffer grid and thread state transitions will appear here.
            </p>
          </div>
        </VisualizationArea>
        <ControlPanel>
          <h2 className="mb-4 font-space text-lg font-semibold text-text-primary">
            Parameters
          </h2>
          <p className="text-sm text-text-secondary">
            Buffer size, producer/consumer counts, and speed controls will
            appear here.
          </p>
        </ControlPanel>
      </div>
    </Layout>
  );
}
