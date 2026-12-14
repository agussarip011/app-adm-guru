/**
 * Utilitas Debounce, Throttle & Idle Scheduling untuk mencegah lag main-thread.
 */

export function debounce(fn, waitMs = 180) {
    let timerId = null;
    const debounced = function (...args) {
        const ctx = this;
        if (timerId !== null) clearTimeout(timerId);
        timerId = setTimeout(() => {
            timerId = null;
            fn.apply(ctx, args);
        }, waitMs);
    };
    debounced.cancel = () => {
        if (timerId !== null) {
            clearTimeout(timerId);
            timerId = null;
        }
    };
    return debounced;
}

export function throttle(fn, limitMs = 100) {
    let inThrottle = false;
    let lastArgs = null;
    let lastCtx = null;
    return function (...args) {
        if (!inThrottle) {
            fn.apply(this, args);
            inThrottle = true;
            setTimeout(() => {
                inThrottle = false;
                if (lastArgs) {
                    const a = lastArgs;
                    const c = lastCtx;
                    lastArgs = null;
                    lastCtx = null;
                    fn.apply(c, a);
                }
            }, limitMs);
        } else {
            lastArgs = args;
            lastCtx = this;
        }
    };
}

export function rafBatch(fn) {
    let scheduled = false;
    let lastArgs = [];
    return function (...args) {
        lastArgs = args;
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(() => {
            scheduled = false;
            fn(...lastArgs);
        });
    };
}

export function runWhenIdle(fn, timeout = 1200) {
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
        return window.requestIdleCallback(fn, { timeout });
    }
    return setTimeout(fn, 60);
}
