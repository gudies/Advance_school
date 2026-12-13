import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './app/App.tsx';
import './styles/globals.css';
import { initializeSeedData } from './data/seedData';
import { isCloud } from './services/cloud';

// Sample records are for the demo only, never for the real database
if (!isCloud) initializeSeedData();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
