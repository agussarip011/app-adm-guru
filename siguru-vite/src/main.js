import './styles/tailwind.css';
import './styles/base.css';
import './styles/layout-sidebar.css';
import './styles/dashboard-v35.css';
import './styles/login-theme.css';
import './styles/modals-sheets.css';
import './styles/kaldik.css';
import './styles/print.css';
import './styles/buku-induk.css';

import { installLucideBridge, installQRCodeCompat } from './utils/lazy-vendors.js';
import { createSiguruEngine } from 'virtual:siguru-engine';
import { installAntiLagOptimizations } from './services/perf-runtime.js';

// Pasang adapter ikon & QR lokal sebelum engine dijalankan
installLucideBridge();
installQRCodeCompat();

const engine = createSiguruEngine();

function startApp() {
    if (engine && engine.ready) {
        // Pasang optimasi lazy-load, debounce & memoize setelah createSiguruEngine mengekspos seluruh fungsi ke window
        installAntiLagOptimizations();
        engine.boot();
    }
}

if (document.readyState === 'complete') {
    startApp();
} else {
    window.addEventListener('load', startApp, { once: true });
}
