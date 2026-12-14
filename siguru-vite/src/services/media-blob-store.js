/**
 * Store IndexedDB Khusus Media & Monitoring Kuota Penyimpanan:
 * Menyediakan ruang penyimpanan besar (~ratusan MB) untuk aset foto/logo/background
 * agar localStorage utama tidak cepat penuh atau mengalami QuotaExceededError.
 */

const MEDIA_DB_NAME = 'siguru_media_blobs_v1';
const MEDIA_STORE_NAME = 'assets';
let _mediaDbPromise = null;

function openMediaDb() {
    if (_mediaDbPromise) return _mediaDbPromise;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);

    _mediaDbPromise = new Promise((resolve) => {
        try {
            const req = indexedDB.open(MEDIA_DB_NAME, 1);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(MEDIA_STORE_NAME)) {
                    db.createObjectStore(MEDIA_STORE_NAME, { keyPath: 'id' });
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
        } catch {
            resolve(null);
        }
    });
    return _mediaDbPromise;
}

export const SiGuruMediaBlobStore = {
    async saveBlob(id, dataUrlOrBlob, meta = {}) {
        const db = await openMediaDb();
        if (!db || !id) return false;
        return new Promise((resolve) => {
            try {
                const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
                tx.objectStore(MEDIA_STORE_NAME).put({
                    id: String(id),
                    payload: dataUrlOrBlob,
                    meta,
                    updatedAt: Date.now()
                });
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            } catch {
                resolve(false);
            }
        });
    },

    async getBlob(id) {
        const db = await openMediaDb();
        if (!db || !id) return null;
        return new Promise((resolve) => {
            try {
                const tx = db.transaction(MEDIA_STORE_NAME, 'readonly');
                const req = tx.objectStore(MEDIA_STORE_NAME).get(String(id));
                req.onsuccess = () => resolve(req.result ? req.result.payload : null);
                req.onerror = () => resolve(null);
            } catch {
                resolve(null);
            }
        });
    },

    async deleteBlob(id) {
        const db = await openMediaDb();
        if (!db || !id) return false;
        return new Promise((resolve) => {
            try {
                const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
                tx.objectStore(MEDIA_STORE_NAME).delete(String(id));
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            } catch {
                resolve(false);
            }
        });
    },

    estimateLocalStorageUsageBytes() {
        try {
            let totalChars = 0;
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                const v = k ? localStorage.getItem(k) : '';
                totalChars += (k ? k.length : 0) + (v ? v.length : 0);
            }
            return totalChars * 2;
        } catch {
            return 0;
        }
    }
};
