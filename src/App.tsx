import { HashRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import SchedulerPage from './pages/SchedulerPage';
import ProducerConsumerPage from './pages/ProducerConsumerPage';
import BankerPage from './pages/BankerPage';
import PageReplacementPage from './pages/PageReplacementPage';
import DiskSchedulerPage from './pages/DiskSchedulerPage';

/**
 * App — root component with HashRouter.
 *
 * Routes:
 *   /                    → Home Dashboard
 *   /scheduler           → CPU Scheduling
 *   /producer-consumer   → Producer-Consumer
 *   /banker              → Banker's Algorithm
 *   /page-replacement    → Page Replacement
 *   /disk-scheduler      → Disk Scheduling
 *
 * Using HashRouter for static file deployment compatibility.
 */
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/scheduler" element={<SchedulerPage />} />
        <Route path="/producer-consumer" element={<ProducerConsumerPage />} />
        <Route path="/banker" element={<BankerPage />} />
        <Route path="/page-replacement" element={<PageReplacementPage />} />
        <Route path="/disk-scheduler" element={<DiskSchedulerPage />} />
      </Routes>
    </HashRouter>
  );
}
