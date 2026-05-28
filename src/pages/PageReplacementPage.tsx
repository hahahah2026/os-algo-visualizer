import Layout, {
  ControlPanel,
  VisualizationArea,
  ModuleHeader,
} from '../components/Layout';

/**
 * Page Replacement Page — placeholder stub.
 *
 * Full-viewport OPT/LRU/FIFO simulation with matrix memory visualization.
 * Coming soon.
 */
export default function PageReplacementPage() {
  return (
    <Layout>
      <div className="flex h-[calc(100dvh-40px)]">
        <VisualizationArea>
          <ModuleHeader
            title="Page Replacement"
            subtitle="Compare OPT, LRU, and FIFO page replacement strategies."
          />
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-cell-border">
            <span className="font-mono text-sm uppercase tracking-[0.1em] text-text-muted">
              Simulation Coming Soon
            </span>
            <p className="mt-2 text-sm text-text-secondary">
              Page frame matrix and fault visualization will appear here.
            </p>
          </div>
        </VisualizationArea>
        <ControlPanel>
          <h2 className="mb-4 font-space text-lg font-semibold text-text-primary">
            Parameters
          </h2>
          <p className="text-sm text-text-secondary">
            Reference string, frame count, and algorithm selector will appear
            here.
          </p>
        </ControlPanel>
      </div>
    </Layout>
  );
}
