import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import AdminStandaloneApp from './AdminStandaloneApp';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AdminStandaloneApp />
  </StrictMode>,
);
