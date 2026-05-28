import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

/* No StrictMode — it causes canvas effects to run twice. */
createRoot(document.getElementById('root')!).render(<App />);
