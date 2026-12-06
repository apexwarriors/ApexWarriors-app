import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { startServiceWorker } from './lib/updates.js';
import { initSync } from './lib/sync.js';

initSync();
startServiceWorker();
createRoot(document.getElementById('root')).render(<App />);
