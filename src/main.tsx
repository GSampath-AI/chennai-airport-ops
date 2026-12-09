import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { initNativeShell } from './platform/nativeShell';
import './styles/index.css';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Root element #root not found');
}

void initNativeShell();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
