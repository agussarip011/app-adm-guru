    const STORAGE_KEY = 'siguru_mapel_kelas_v3';
    const BACKUP_GOOD_KEY = 'siguru_mapel_kelas_v3_backup_good';
    const API_KEY_VAULT_KEY = 'siguru_isolated_apikey_v1';
    const ERROR_LOG_KEY = 'siguru_error_logs_v1';
    const LEGACY_STORAGE_KEY_V2 = 'siguru_mapel_kelas_v2';

    // =========================================================================
    // LAPIS 3 & 4: INDEXEDDB ASYNC ENGINE, ATOMIC ANTI-CORRUPT & VAULT API KEY
    // =========================================================================
    const SiGuruIndexedDB = {
        dbName: 'siguru_db_v1',
        storeName: 'app_state',
        _dbPromise: null,
        open() {
            if (this._dbPromise) return this._dbPromise;
            this._dbPromise = new Promise((resolve) => {
                if (typeof indexedDB === 'undefined') return resolve(null);
                try {
                    const req = indexedDB.open(this.dbName, 1);
                    req.onupgradeneeded = (ev) => {
                        const db = ev.target.result;
                        if (!db.objectStoreNames.contains(this.storeName)) {
                            db.createObjectStore(this.storeName);
                        }
                    };
                    req.onsuccess = (ev) => resolve(ev.target.result);
                    req.onerror = () => resolve(null);
                } catch (e) {
                    resolve(null);
                }
            });
            return this._dbPromise;
        },
        async setItem(key, valueObj) {
            const db = await this.open();
            if (!db) return false;
            return new Promise((resolve) => {
                try {
                    const tx = db.transaction(this.storeName, 'readwrite');
                    tx.objectStore(this.storeName).put(valueObj, key);
                    tx.oncomplete = () => resolve(true);
                    tx.onerror = () => resolve(false);
                } catch (e) {
                    resolve(false);
                }
            });
        },
        async getItem(key) {
            const db = await this.open();
            if (!db) return null;
            return new Promise((resolve) => {
                try {
                    const tx = db.transaction(this.storeName, 'readonly');
                    const req = tx.objectStore(this.storeName).get(key);
                    req.onsuccess = () => resolve(req.result || null);
                    req.onerror = () => resolve(null);
                } catch (e) {
                    resolve(null);
                }
            });
        }
    };

    function getIsolatedGeminiApiKey() {
        const envKey = (window.SIGURU_ENV && typeof window.SIGURU_ENV.GEMINI_API_KEY === 'string')
            ? window.SIGURU_ENV.GEMINI_API_KEY.trim() : '';
        if (envKey) return envKey;
        try {
            const vaultVal = localStorage.getItem(API_KEY_VAULT_KEY);
            if (vaultVal && vaultVal.trim()) return vaultVal.trim();
        } catch (e) {}
        return (teacherProfile && teacherProfile.geminiApiKey) ? String(teacherProfile.geminiApiKey).trim() : '';
    }

    function saveIsolatedGeminiApiKey(keyStr) {
        const clean = String(keyStr || '').trim();
        try {
            if (clean) localStorage.setItem(API_KEY_VAULT_KEY, clean);
            else localStorage.removeItem(API_KEY_VAULT_KEY);
        } catch (e) {}
        if (teacherProfile) teacherProfile.geminiApiKey = clean;
    }

    function computeStateChecksum(payload) {
        const stuCnt = Object.values(payload.studentsByClass || {}).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0);
        const docCnt = Array.isArray(payload.savedDocuments) ? payload.savedDocuments.length : 0;
        const gradCnt = Array.isArray(payload.graduatedStudents) ? payload.graduatedStudents.length : 0;
        return `${stuCnt}:${docCnt}:${gradCnt}`;
    }

    const CURRENT_SCHEMA_VERSION = 4;
    const PRE_MIGRATION_BACKUP_KEY = 'siguru_pre_migration_backup_v1';
    let _isDefaultSeedState = false;
    let _knownCloudRevision = 0;
    let _cloudHydrationDone = false;
    let _activeSchoolTenantId = '';

    function ensureSchoolTenantId() {
        const existing = String(
            (typeof adminData !== 'undefined' && adminData && adminData.schoolTenantId)
            || _activeSchoolTenantId
            || ''
        ).trim();
        if (existing) {
            _activeSchoolTenantId = existing;
            if (typeof adminData !== 'undefined' && adminData) adminData.schoolTenantId = existing;
            return existing;
        }
        const npsnClean = String((typeof adminData !== 'undefined' && adminData && adminData.schoolMeta && adminData.schoolMeta.npsn) || '').replace(/\D/g, '');
        const generated = npsnClean ? ('SCH-' + npsnClean) : '';
        if (generated) {
            _activeSchoolTenantId = generated;
            if (typeof adminData !== 'undefined' && adminData) adminData.schoolTenantId = generated;
        }
        return generated;
    }

    function buildSanitizedPersistPayload(includeApiKey = false) {
        const profileClone = { ...teacherProfile };
        if (!includeApiKey) {
            // Lapis 4: Jangan pernah menulis API Key ke state/file umum agar tidak bocor
            delete profileClone.geminiApiKey;
        }
        const tenantId = ensureSchoolTenantId();
        const payload = {
            _schemaVersion: CURRENT_SCHEMA_VERSION,
            _revision: Number(_knownCloudRevision || 0),
            _baseRevision: Number(_knownCloudRevision || 0),
            _isDefaultSeedData: Boolean(_isDefaultSeedState),
            _schoolTenantId: tenantId,
            _savedAt: Date.now(),
            teacherProfile: profileClone,
            studentsByClass,
            graduatedStudents,
            jurnalGuru,
            konselingSiswa,
            scheduleRows,
            rapatGuru,
            kaldikEvents,
            savedDocuments,
            dailyAssessmentLogs,
            attendanceSessionRecords,
            adminData
        };
        if ((typeof _hadLocalAccountsOnBoot !== 'undefined' && _hadLocalAccountsOnBoot) || (typeof _accountsDirtyInSession !== 'undefined' && _accountsDirtyInSession)) {
            if (Array.isArray(teacherAccounts) && teacherAccounts.length > 0) {
                payload.teacherAccountsBackup = teacherAccounts;
                payload._accountsSavedAt = typeof getLocalAccountsSavedAt === 'function' ? getLocalAccountsSavedAt() : Date.now();
            }
        }
        return payload;
    }

    function isValidParsedState(parsed) {
        return Boolean(
            parsed &&
            typeof parsed === 'object' &&
            parsed.studentsByClass &&
            typeof parsed.studentsByClass === 'object' &&
            parsed.teacherProfile &&
            typeof parsed.teacherProfile === 'object'
        );
    }

    // =========================================================================
    // 1. DEFAULT DATA (AKUN GURU KELAS, GURU MAPEL, ADMIN + DATA KELAS 1–6)
    // =========================================================================
    const defaultTeacherAccounts = [
        {
            username: 'admin',
            password: '123',
            role: 'ADMIN', // Akses penuh + Reset Semua Akun Guru
            assignedClass: 'ALL',
            empStatus: 'PNS',
            extraTask: 'Kepala / Operator Sekolah',
            teacherRoleLabel: 'Administrator Sekolah (Super Admin)',
            shortSubject: 'Semua Mapel',
            subjectName: 'Administrasi Akademik & Manajemen Guru',
            teacherName: 'Drs. H. Ahmad Fauzi, M.Pd. (Admin)',
            teacherNip: '19720415 199802 1 002'
        },
        {
            username: 'pjok',
            password: '123',
            role: 'GURU_MAPEL', // Mengajar semua kelas 1-6
            assignedClass: 'ALL',
            empStatus: 'PNS',
            extraTask: 'Koordinator Ekstrakurikuler & UKS',
            teacherRoleLabel: 'Guru Mapel (Kelas 1–6)',
            shortSubject: 'PJOK',
            subjectName: 'PJOK (Pendidikan Jasmani, Olahraga & Kesehatan)',
            teacherName: 'Agus Santoso, S.Pd., Gr.',
            teacherNip: '19880512 201903 1 005'
        },
        {
            username: 'kelas1',
            password: '123',
            role: 'GURU_KELAS', // Hanya mengajar Kelas 1 saja
            assignedClass: '1',
            empStatus: 'PNS',
            extraTask: 'Wali Kelas 1 & Pembina Siaga',
            teacherRoleLabel: 'Guru Kelas 1 (Wali Kelas 1)',
            shortSubject: 'Guru Kelas 1',
            subjectName: 'Tematik / Mapel Guru Kelas 1 (Fase A)',
            teacherName: 'Siti Aminah, S.Pd.SD.',
            teacherNip: '19850210 201406 2 001'
        },
        {
            username: 'kelas2',
            password: '123',
            role: 'GURU_KELAS', // Hanya mengajar Kelas 2 saja
            assignedClass: '2',
            empStatus: 'PPPK',
            extraTask: 'Wali Kelas 2 & Tim Literasi',
            teacherRoleLabel: 'Guru Kelas 2 (Wali Kelas 2)',
            shortSubject: 'Guru Kelas 2',
            subjectName: 'Tematik / Mapel Guru Kelas 2 (Fase A)',
            teacherName: 'Budi Raharjo, S.Pd.',
            teacherNip: '19860719 201503 1 004'
        },
        {
            username: 'kelas3',
            password: '123',
            role: 'GURU_KELAS', // Hanya mengajar Kelas 3 saja
            assignedClass: '3',
            empStatus: 'PPPK',
            extraTask: 'Wali Kelas 3 & Koordinator P5 Fase B',
            teacherRoleLabel: 'Guru Kelas 3 (Wali Kelas 3)',
            shortSubject: 'Guru Kelas 3',
            subjectName: 'Tematik / Mapel Guru Kelas 3 (Fase B)',
            teacherName: 'Dewi Sartika, S.Pd.',
            teacherNip: '19891104 201903 2 008'
        },
        {
            username: 'kelas4',
            password: '123',
            role: 'GURU_KELAS', // Hanya mengajar Kelas 4 saja
            assignedClass: '4',
            empStatus: 'Honorer',
            extraTask: 'Wali Kelas 4 & Bendahara BOS',
            teacherRoleLabel: 'Guru Kelas 4 (Wali Kelas 4)',
            shortSubject: 'Guru Kelas 4',
            subjectName: 'Tematik / Mapel Guru Kelas 4 (Fase B)',
            teacherName: 'Rina Marlina, S.Pd.',
            teacherNip: '19900322 202012 2 003'
        },
        {
            username: 'kelas5',
            password: '123',
            role: 'GURU_KELAS', // Hanya mengajar Kelas 5 saja
            assignedClass: '5',
            empStatus: 'PNS',
            extraTask: 'Wali Kelas 5 & Ketua Kombel Sekolah',
            teacherRoleLabel: 'Guru Kelas 5 (Wali Kelas 5)',
            shortSubject: 'Guru Kelas 5',
            subjectName: 'Tematik / Mapel Guru Kelas 5 (Fase C)',
            teacherName: 'Hendra Wijaya, S.Pd.',
            teacherNip: '19870815 201801 1 002'
        },
        {
            username: 'kelas6',
            password: '123',
            role: 'GURU_KELAS', // Hanya mengajar Kelas 6 saja
            assignedClass: '6',
            empStatus: 'PNS',
            extraTask: 'Wali Kelas 6 & Koordinator Kurikulum',
            teacherRoleLabel: 'Guru Kelas 6 (Wali Kelas 6)',
            shortSubject: 'Guru Kelas 6',
            subjectName: 'Tematik / Mapel Guru Kelas 6 (Fase C)',
            teacherName: 'Nurul Hidayah, S.Pd., M.Pd.',
            teacherNip: '19841201 201101 2 005'
        }
    ];

    const defaultTeacherProfile = {
        teacherRole: 'Guru Mapel (Kelas 1–6)',
        subjectName: 'PJOK (Pendidikan Jasmani, Olahraga & Kesehatan)',
        shortSubject: 'PJOK',
        teacherName: 'Guru Sekolah, S.Pd.',
        teacherNip: '-',
        schoolName: 'SD Negeri Contoh Nusantara',
        principalName: 'Kepala Sekolah, S.Pd.',
        principalNip: '-',
        academicYear: '2026/2027 • Semester Ganjil',
        kktp: 75,
        geminiApiKey: '',
        geminiModel: 'gemini-4-hydrogen'
    };

    const defaultAdminData = {
        schoolMeta: {
            npsn: '',
            district: 'PEMERINTAH KABUPATEN / KOTA',
            kecamatanHeader: 'DINAS PENDIDIKAN',
            address: 'Jl. Pendidikan No. 1, Kecamatan, Kabupaten/Kota',
            postalCode: '-',
            phone: '-',
            email: 'sekolah@contoh.sch.id',
            signCity: 'Kota/Kabupaten',
            brandSubtitle: 'DASHBOARD',
            wakaEnabled: false,
            wakaName: 'Wakil Kurikulum, S.Pd.',
            wakaNip: '-',
            logoLeft: '',
            logoRight: '',
            principalSignatureUrl: '',
            masterSubjects: 'PJOK, Pendidikan Pancasila, B. Indonesia, Matematika, IPAS, Seni Budaya, PAI'
        },
        broadcastMessage: 'Batas akhir pengumpulan & verifikasi Modul Ajar Deep Learning (Rumus 8-3-3-4) Semester Ganjil tinggal 3 hari lagi. Pastikan status dokumen Anda sudah Disetujui (Hijau).',
        adminDocumentsQueue: [
            {
                id: 'admdoc-1',
                guruUsername: 'pjok',
                guruName: 'Agus Santoso, S.Pd., Gr.',
                subject: 'PJOK (Kelas 1–6)',
                docType: 'MODUL_AJAR',
                title: 'Modul Ajar Deep Learning: Kombinasi Gerak Dasar Bola Kasti (Fase B)',
                submittedAt: '17 Nov 2026 • 07:45 WIB',
                status: 'PENDING',
                note: '',
                verifiedBy: '',
                previewHtml: '<p><b>Komponen Rumus 8-3-3-4:</b> Memuat 8 Dimensi Profil Lulusan (tabel ringkas), Pemetaan Kesiapan Siswa, Aktivitas Memahami-Mengaplikasi-Merefleksi, LKPD Kelompok, serta Rubrik KKTP ≥ 75.</p>'
            },
            {
                id: 'admdoc-2',
                guruUsername: 'kelas4',
                guruName: 'Rina Marlina, S.Pd.',
                subject: 'Guru Kelas 4',
                docType: 'PROTA_PROMES',
                title: 'Prota, Promes & Rincian Minggu Efektif IPAS & Matematika Kelas 4',
                submittedAt: '16 Nov 2026 • 14:20 WIB',
                status: 'PENDING',
                note: '',
                verifiedBy: '',
                previewHtml: '<p><b>Pemetaan Waktu Semester Ganjil:</b> 19 Minggu Efektif belajar, sinkronisasi dengan Kalender Pendidikan Sekolah serta jadwal SAS Ganjil Desember 2026.</p>'
            },
            {
                id: 'admdoc-3',
                guruUsername: 'kelas2',
                guruName: 'Budi Raharjo, S.Pd.',
                subject: 'Guru Kelas 2',
                docType: 'MODUL_AJAR',
                title: 'Modul Ajar Tematik Fase A: Literasi & Numerasi Kontekstual',
                submittedAt: '16 Nov 2026 • 10:15 WIB',
                status: 'REVISI',
                note: 'Mohon tambahkan diferensiasi untuk siswa kategori Perlu Bimbingan dan rubrik asesmen formatif.',
                verifiedBy: 'Waka Kurikulum',
                previewHtml: '<p><b>Draf Modul Fase A:</b> Fokus keterampilan membaca pemahaman dan berhitung berbasis benda konkret di kelas.</p>'
            },
            {
                id: 'admdoc-4',
                guruUsername: 'kelas6',
                guruName: 'Nurul Hidayah, S.Pd., M.Pd.',
                subject: 'Guru Kelas 6',
                docType: 'CP_TP_ATP',
                title: 'Analisis CP → TP (3 Level Deep Learning) → ATP Fase C Lengkap',
                submittedAt: '15 Nov 2026 • 09:00 WIB',
                status: 'APPROVED',
                note: 'Sangat lengkap dan selaras dengan alur Pembelajaran Mendalam.',
                verifiedBy: 'Drs. H. Ahmad Fauzi, M.Pd. (QR Digital)',
                previewHtml: '<p><b>Pemetaan Fase C:</b> Mencakup Level Memahami, Mengaplikasi, dan Merefleksi beserta Indikator Ketercapaian (IKTP).</p>'
            },
            {
                id: 'admdoc-5',
                guruUsername: 'kelas1',
                guruName: 'Siti Aminah, S.Pd.SD.',
                subject: 'Guru Kelas 1',
                docType: 'KKTP_LKPD',
                title: 'KKTP, Bahan Ajar & LKPD Awal Tahun Kelas 1 (Fase A)',
                submittedAt: '14 Nov 2026 • 13:10 WIB',
                status: 'APPROVED',
                note: 'Sudah diverifikasi Waka Kurikulum.',
                verifiedBy: 'Sri Wahyuni, M.Pd. (QR Digital)',
                previewHtml: '<p><b>Perangkat Fase A:</b> Dilengkapi instrumen asesmen diagnostik awal kelas 1 dan lembar aktivitas bergambar.</p>'
            },
            {
                id: 'admdoc-6',
                guruUsername: 'kelas5',
                guruName: 'Hendra Wijaya, S.Pd.',
                subject: 'Guru Kelas 5',
                docType: 'MODUL_AJAR',
                title: 'Modul Ajar Deep Learning Matematika Pecahan & Desimal Kelas 5',
                submittedAt: '17 Nov 2026 • 08:10 WIB',
                status: 'PENDING',
                note: '',
                verifiedBy: '',
                previewHtml: '<p><b>Model PBL:</b> Menggunakan studi kasus pembagian takaran bahan koperasi siswa untuk menerapkan operasi pecahan.</p>'
            }
        ],
        supervisiRecords: [
            {
                id: 'sup-1',
                guruUsername: 'pjok',
                guruName: 'Agus Santoso, S.Pd., Gr.',
                subject: 'PJOK (Kelas 1–6)',
                date: '2026-11-12',
                supervisor: 'Drs. H. Ahmad Fauzi, M.Pd.',
                scoreDoc: 94,
                scoreKbm: 92,
                note: 'Integrasi Deep Learning dan absensi QR siswa di lapangan berjalan sangat tertib dan menyenangkan.'
            },
            {
                id: 'sup-2',
                guruUsername: 'kelas6',
                guruName: 'Nurul Hidayah, S.Pd., M.Pd.',
                subject: 'Guru Kelas 6',
                date: '2026-11-10',
                supervisor: 'Drs. H. Ahmad Fauzi, M.Pd.',
                scoreDoc: 96,
                scoreKbm: 95,
                note: 'Perangkat ajar lengkap dan manajemen diskusi kelompok Fase C sangat aktif.'
            },
            {
                id: 'sup-3',
                guruUsername: 'kelas3',
                guruName: 'Dewi Sartika, S.Pd.',
                subject: 'Guru Kelas 3',
                date: '2026-11-19',
                supervisor: 'Sri Wahyuni, M.Pd.',
                scoreDoc: 86,
                scoreKbm: 85,
                note: 'Terjadwal supervisi lanjutan pada penguatan asesmen formatif diferensiasi.'
            }
        ],
        p5Projects: [
            {
                id: 'p5-1',
                fase: 'Fase A (Kelas 1–2)',
                tema: 'Gaya Hidup Berkelanjutan',
                judul: 'Kebun Mini & Pemilahan Sampah Sekolahku',
                koordinator: 'Siti Aminah, S.Pd.SD.',
                progress: 85,
                status: 'Berjalan Baik'
            },
            {
                id: 'p5-2',
                fase: 'Fase B (Kelas 3–4)',
                tema: 'Bangunlah Jiwa dan Raganya',
                judul: 'Permainan Tradisional Sehat & Anti-Perundungan',
                koordinator: 'Agus Santoso, S.Pd., Gr.',
                progress: 90,
                status: 'Siap Panen Karya'
            },
            {
                id: 'p5-3',
                fase: 'Fase C (Kelas 5–6)',
                tema: 'Kewirausahaan & Kearifan Lokal',
                judul: 'Kreasi Kuliner Sehat Nusantara Berbasis Gizi Seimbang',
                koordinator: 'Hendra Wijaya, S.Pd.',
                progress: 72,
                status: 'Tahap Aksi Nyata'
            }
        ],
        activityLogs: [
            { time: '17 Nov • 08:10', actor: 'Hendra Wijaya, S.Pd.', action: 'Mengunggah Modul Ajar Deep Learning Matematika Kelas 5 untuk direview Admin.' },
            { time: '17 Nov • 07:45', actor: 'Agus Santoso, S.Pd., Gr.', action: 'Menghasilkan Modul Ajar Deep Learning Bola Kasti & mengisi Jurnal Kelas 2.' },
            { time: '16 Nov • 14:20', actor: 'Rina Marlina, S.Pd.', action: 'Mengunggah Prota, Promes & Minggu Efektif Kelas 4.' },
            { time: '15 Nov • 09:30', actor: 'Admin / Kepsek', action: 'Menyetujui (QR Digital) Analisis CP → TP → ATP Kelas 6 milik Nurul Hidayah, M.Pd.' }
        ],
        meetingSchedules: [],
        mobileApkUrl: '',
        schoolTenantId: '',
        licenseInfo: null
    };

    const defaultStudentsByClass = {
        '1': [
            { id: 's-101', barcode: 'K1-101', nis: '1001', nisn: '0191001001', name: 'Adelia Putri Ramadhani', gender: 'P', birthPlace: 'Nusantara', birthDate: '12/03/2019', motherName: 'Siti Rahayu', fatherName: 'Budi Santoso', heightCm: '116', weightKg: '21', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-102', barcode: 'K1-102', nis: '1002', nisn: '0191001002', name: 'Ahmad Farhan Alfarizi', gender: 'L', birthPlace: 'Nusantara', birthDate: '05/06/2019', motherName: 'Rina Wati', fatherName: 'Heri Kurniawan', heightCm: '118', weightKg: '22', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-103', barcode: 'K1-103', nis: '1003', nisn: '0191001003', name: 'Aisyah Ayudia Inara', gender: 'P', birthPlace: 'Nusantara', birthDate: '21/08/2019', motherName: 'Dewi Lestari', fatherName: 'Ahmad Yani', heightCm: '115', weightKg: '20', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-104', barcode: 'K1-104', nis: '1004', nisn: '0191001004', name: 'Bagas Pratama Wijaya', gender: 'L', birthPlace: 'Nusantara', birthDate: '14/01/2019', motherName: 'Sri Mulyani', fatherName: 'Slamet Wijaya', heightCm: '119', weightKg: '23', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-105', barcode: 'K1-105', nis: '1005', nisn: '0191001005', name: 'Citra Kirana Larasati', gender: 'P', birthPlace: 'Nusantara', birthDate: '09/11/2019', motherName: 'Yuniarti', fatherName: 'Eko Prasetyo', heightCm: '117', weightKg: '21', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' }
        ],
        '2': [
            { id: 's-201', barcode: 'K2-201', nis: '2001', nisn: '0182002001', name: 'ALZAM RAYYAN FAIZ', gender: 'L', birthPlace: 'Nusantara', birthDate: '10/02/2018', motherName: 'Nadia Putri', fatherName: 'Rizky Fauzan', heightCm: '122', weightKg: '24', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-202', barcode: 'K2-202', nis: '2002', nisn: '0182002002', name: 'AQILLA NABISYA PUTRI', gender: 'P', birthPlace: 'Nusantara', birthDate: '17/04/2018', motherName: 'Ratna Sari', fatherName: 'Dian Permana', heightCm: '120', weightKg: '23', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-203', barcode: 'K2-203', nis: '2003', nisn: '0182002003', name: 'ARKA NAUFHAL MAULANA', gender: 'L', birthPlace: 'Nusantara', birthDate: '25/05/2018', motherName: 'Lina Marlina', fatherName: 'Hendra Maulana', heightCm: '124', weightKg: '25', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-204', barcode: 'K2-204', nis: '2004', nisn: '0182002004', name: 'ATHAFARIZ RADEYA MULYANA', gender: 'L', birthPlace: 'Nusantara', birthDate: '03/07/2018', motherName: 'Wulan Dari', fatherName: 'Asep Mulyana', heightCm: '123', weightKg: '24', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-205', barcode: 'K2-205', nis: '2005', nisn: '0182002005', name: 'AZKIA NURRAHMA OKTAVIANI', gender: 'P', birthPlace: 'Nusantara', birthDate: '19/10/2018', motherName: 'Fitriani', fatherName: 'Taufik Hidayat', heightCm: '121', weightKg: '22', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-206', barcode: 'K2-206', nis: '2006', nisn: '0182002006', name: 'AZKYA PUTRI NUR AZIZAH', gender: 'P', birthPlace: 'Nusantara', birthDate: '08/09/2018', motherName: 'Maya Indah', fatherName: 'Dedi Supriyadi', heightCm: '120', weightKg: '23', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-207', barcode: 'K2-207', nis: '2007', nisn: '0182002007', name: 'AZRIEL RAFIQ SYAHPUTRA', gender: 'L', birthPlace: 'Nusantara', birthDate: '29/12/2018', motherName: 'Ningsih', fatherName: 'Wahyu Syahputra', heightCm: '123', weightKg: '25', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' }
        ],
        '3': [
            { id: 's-301', barcode: 'K3-301', nis: '3001', nisn: '0173003001', name: 'Indra Lesmana Putra', gender: 'L', birthPlace: 'Nusantara', birthDate: '11/03/2017', motherName: 'Sari Dewi', fatherName: 'Joko Lesmana', heightCm: '127', weightKg: '27', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-302', barcode: 'K3-302', nis: '3002', nisn: '0173003002', name: 'Jihan Fahira Azzahra', gender: 'P', birthPlace: 'Nusantara', birthDate: '22/06/2017', motherName: 'Nurul Huda', fatherName: 'Fajar Sidik', heightCm: '125', weightKg: '25', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-303', barcode: 'K3-303', nis: '3003', nisn: '0173003003', name: 'Kevin Sanjaya Sukamuljo', gender: 'L', birthPlace: 'Nusantara', birthDate: '02/08/2017', motherName: 'Amelia', fatherName: 'Surya Sukamuljo', heightCm: '129', weightKg: '28', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-304', barcode: 'K3-304', nis: '3004', nisn: '0173003004', name: 'Laila Nurjanah Putri', gender: 'P', birthPlace: 'Nusantara', birthDate: '15/09/2017', motherName: 'Kartini', fatherName: 'Mulyono', heightCm: '126', weightKg: '26', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-305', barcode: 'K3-305', nis: '3005', nisn: '0173003005', name: 'Muhammad Zaki Algifari', gender: 'L', birthPlace: 'Nusantara', birthDate: '27/11/2017', motherName: 'Halimah', fatherName: 'Ridwan Kamil', heightCm: '128', weightKg: '27', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' }
        ],
        '4': [
            { id: 's-401', barcode: 'K4-401', nis: '4001', nisn: '0164004001', name: 'Nabila Syakieb Humaira', gender: 'P', birthPlace: 'Nusantara', birthDate: '14/02/2016', motherName: 'Fatimah', fatherName: 'Hasan Basri', heightCm: '133', weightKg: '30', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-402', barcode: 'K4-402', nis: '4002', nisn: '0164004002', name: 'Naufal Azka Ramadhan', gender: 'L', birthPlace: 'Nusantara', birthDate: '20/05/2016', motherName: 'Endang', fatherName: 'Bambang Tri', heightCm: '135', weightKg: '31', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-403', barcode: 'K4-403', nis: '4003', nisn: '0164004003', name: 'Olivia Zalianty Permata', gender: 'P', birthPlace: 'Nusantara', birthDate: '07/07/2016', motherName: 'Mawar Melati', fatherName: 'Darmawan', heightCm: '132', weightKg: '29', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-404', barcode: 'K4-404', nis: '4004', nisn: '0164004004', name: 'Pratama Arhan Alif', gender: 'L', birthPlace: 'Nusantara', birthDate: '18/10/2016', motherName: 'Surti', fatherName: 'Sutrisno', heightCm: '136', weightKg: '32', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-405', barcode: 'K4-405', nis: '4005', nisn: '0164004005', name: 'Qonita Alya Zahra', gender: 'P', birthPlace: 'Nusantara', birthDate: '25/12/2016', motherName: 'Amina', fatherName: 'Yusuf Mansur', heightCm: '131', weightKg: '28', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' }
        ],
        '5': [
            { id: 's-501', barcode: 'K5-501', nis: '5001', nisn: '0155005001', name: 'Raffi Ahmad Syahputra', gender: 'L', birthPlace: 'Nusantara', birthDate: '03/01/2015', motherName: 'Amy Qanita', fatherName: 'Munawar', heightCm: '139', weightKg: '34', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-502', barcode: 'K5-502', nis: '5002', nisn: '0155005002', name: 'Raisa Andriana Kusuma', gender: 'P', birthPlace: 'Nusantara', birthDate: '16/04/2015', motherName: 'Ria Mariaty', fatherName: 'Allan N', heightCm: '138', weightKg: '33', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-503', barcode: 'K5-503', nis: '5003', nisn: '0155005003', name: 'Satria Baja Hitam Pratama', gender: 'L', birthPlace: 'Nusantara', birthDate: '22/07/2015', motherName: 'Rini S', fatherName: 'Bagus Pratama', heightCm: '141', weightKg: '36', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-504', barcode: 'K5-504', nis: '5004', nisn: '0155005004', name: 'Syifa Hadju Maharani', gender: 'P', birthPlace: 'Nusantara', birthDate: '13/09/2015', motherName: 'Shendy', fatherName: 'Andre Mo', heightCm: '137', weightKg: '32', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-505', barcode: 'K5-505', nis: '5005', nisn: '0155005005', name: 'Tegar Septian Nugroho', gender: 'L', birthPlace: 'Nusantara', birthDate: '28/11/2015', motherName: 'Ratna', fatherName: 'Agung Nugroho', heightCm: '140', weightKg: '35', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' }
        ],
        '6': [
            { id: 's-601', barcode: 'K6-601', nis: '6001', nisn: '0146006001', name: 'Umar Bin Khattab Alfaruq', gender: 'L', birthPlace: 'Nusantara', birthDate: '04/02/2014', motherName: 'Khadijah', fatherName: 'Zainal Abidin', heightCm: '145', weightKg: '39', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-602', barcode: 'K6-602', nis: '6002', nisn: '0146006002', name: 'Vanesha Prescilla Putri', gender: 'P', birthPlace: 'Nusantara', birthDate: '19/05/2014', motherName: 'Ida Farida', fatherName: 'Iwan Setiawan', heightCm: '143', weightKg: '37', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-603', barcode: 'K6-603', nis: '6003', nisn: '0146006003', name: 'Witan Sulaeman Hadi', gender: 'L', birthPlace: 'Nusantara', birthDate: '08/08/2014', motherName: 'Nurhayati', fatherName: 'Humaidi', heightCm: '146', weightKg: '40', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-604', barcode: 'K6-604', nis: '6004', nisn: '0146006004', name: 'Yasmine Wildblood Safitri', gender: 'P', birthPlace: 'Nusantara', birthDate: '24/10/2014', motherName: 'Anita Siregar', fatherName: 'Rahmat Hadi', heightCm: '144', weightKg: '38', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' },
            { id: 's-605', barcode: 'K6-605', nis: '6005', nisn: '0146006005', name: 'Zinedine Zidane Ramadhan', gender: 'L', birthPlace: 'Nusantara', birthDate: '30/12/2014', motherName: 'Siska', fatherName: 'Firdaus Ramadhan', heightCm: '147', weightKg: '41', attendance: '-', scanTime: '-', tp1: null, tp2: null, tp3: null, tp4: null, praktik: null, sts: null, sas: null, desc: '' }
        ]
    };

    const defaultJurnalGuru = [
        {
            id: 'jg-1',
            date: '2026-11-17',
            kelas: 'Kelas 4',
            jam: 'Jam 1–4 (07.00–09.20)',
            mapel: 'PJOK',
            absen: 'Hadir 100% (Via Scan Barcode)',
            materi: 'Kombinasi Gerak Dasar Melempar, Menangkap, dan Memukul Bola dalam Permainan Kasti',
            refleksi: 'Siswa men-scan kartu barcode saat masuk kelas dengan tertib tanpa membuang waktu. 95% siswa telah mampu melakukan lemparan melambung tepat sasaran.'
        },
        {
            id: 'jg-2',
            date: '2026-11-16',
            kelas: 'Kelas 1',
            jam: 'Jam 1–4 (07.00–09.20)',
            mapel: 'PJOK',
            absen: '1 Sakit (Bagas Pratama)',
            materi: 'Gerak Dasar Lokomotor: Melompat dan Meloncat Melewati Rintangan Kardus Aman',
            refleksi: 'Pembelajaran berbasis permainan "Kelinci Melompat" membuat murid Kelas 1 gembira dan aktif bergerak.'
        }
    ];

    const defaultKonselingSiswa = [
        {
            id: 'kon-1',
            date: '2026-11-16',
            kelas: '3',
            studentName: 'Muhammad Zaki Algifari',
            category: 'Emosi & Kepercayaan Diri',
            status: 'Tuntas / Perubahan Positif',
            problem: 'Siswa tampak ragu-ragu dan malu saat diminta memimpin pemanasan di depan teman-teman Kelas 3.',
            action: 'Dilakukan pendekatan personal ramah anak (Segitiga Restitusi): memvalidasi perasaan siswa dan menunjuknya berpasangan dengan teman akrab (Kevin) saat pemanasan.'
        },
        {
            id: 'kon-2',
            date: '2026-11-12',
            kelas: '5',
            studentName: 'Tegar Septian Nugroho',
            category: 'Sosial / Konflik Teman Sebaya',
            status: 'Dibina & Dalam Pantauan',
            problem: 'Terjadi adu argumen saat pembagian regu permainan bola voli mini.',
            action: 'Guru mengajak siswa berdialog tenang mengenai nilai sportivitas dan menghargai semua teman. Siswa meminta maaf dan sepakat menerima pembagian regu secara adil.'
        }
    ];

    const defaultScheduleRows = [
        {
            jamLabel: 'Jam 1 (07.00–07.35)',
            Senin: { kelas: 'Upacara Bendera', info: 'Lapangan Utama' },
            Selasa: { kelas: 'Kelas 2', info: 'PJOK • Lapangan' },
            Rabu: { kelas: 'Kelas 3', info: 'PJOK • Lapangan' },
            Kamis: { kelas: 'Kelas 4', info: 'PJOK • Lapangan' },
            Jumat: { kelas: 'Senam / P5', info: 'Senam Bugar Bersama' },
            Sabtu: { kelas: 'Kelas 6', info: 'PJOK • Lapangan' }
        },
        {
            jamLabel: 'Jam 2 (07.35–08.10)',
            Senin: { kelas: 'Kelas 1', info: 'PJOK • Lapangan' },
            Selasa: { kelas: 'Kelas 2', info: 'PJOK • Lapangan' },
            Rabu: { kelas: 'Kelas 3', info: 'PJOK • Lapangan' },
            Kamis: { kelas: 'Kelas 4', info: 'PJOK • Lapangan' },
            Jumat: { kelas: 'Kelas 5', info: 'PJOK • Lapangan' },
            Sabtu: { kelas: 'Kelas 6', info: 'PJOK • Lapangan' }
        },
        {
            jamLabel: 'Jam 3 (08.10–08.45)',
            Senin: { kelas: 'Kelas 1', info: 'PJOK • Ruang Kelas 1' },
            Selasa: { kelas: 'Kelas 2', info: 'PJOK • Ruang Kelas 2' },
            Rabu: { kelas: 'Kelas 3', info: 'PJOK • Ruang Kelas 3' },
            Kamis: { kelas: 'Kelas 4', info: 'PJOK • Ruang Kelas 4' },
            Jumat: { kelas: 'Kelas 5', info: 'PJOK • Lapangan' },
            Sabtu: { kelas: 'Kelas 6', info: 'PJOK • Ruang Kelas 6' }
        },
        {
            jamLabel: 'Jam 4 (08.45–09.20)',
            Senin: { kelas: 'Kelas 1', info: 'PJOK • Ruang Kelas 1' },
            Selasa: { kelas: 'Kelas 2', info: 'PJOK • Ruang Kelas 2' },
            Rabu: { kelas: 'Kelas 3', info: 'PJOK • Ruang Kelas 3' },
            Kamis: { kelas: 'Kelas 4', info: 'PJOK • Ruang Kelas 4' },
            Jumat: { kelas: 'Kelas 5', info: 'PJOK • Ruang Kelas 5' },
            Sabtu: { kelas: 'Kelas 6', info: 'PJOK • Ruang Kelas 6' }
        },
        {
            jamLabel: '09.20–09.40',
            isBreak: true,
            breakTitle: 'ISTIRAHAT PERTAMA (20 MENIT)'
        },
        {
            jamLabel: 'Jam 5 (09.40–10.15)',
            Senin: { kelas: 'Kelas 1', info: 'Penguatan Materi' },
            Selasa: { kelas: 'KOSONG', info: '-' },
            Rabu: { kelas: 'KOSONG', info: '-' },
            Kamis: { kelas: 'Kelas 5', info: 'PJOK • Ruang Kelas 5' },
            Jumat: { kelas: 'KKG / Kombel', info: 'Komunitas Belajar Guru' },
            Sabtu: { kelas: 'Senam / P5', info: 'Ekstrakurikuler & Pramuka' }
        },
        {
            jamLabel: 'Jam 6 (10.15–10.50)',
            Senin: { kelas: 'KOSONG', info: '-' },
            Selasa: { kelas: 'KOSONG', info: '-' },
            Rabu: { kelas: 'KOSONG', info: '-' },
            Kamis: { kelas: 'KOSONG', info: '-' },
            Jumat: { kelas: 'KKG / Kombel', info: 'Diskusi Modul Ajar' },
            Sabtu: { kelas: 'Senam / P5', info: 'Pembinaan Prestasi Siswa' }
        },
        {
            jamLabel: 'Jam 7 (10.50–11.25)',
            Senin: { kelas: 'KOSONG', info: '-' },
            Selasa: { kelas: 'KOSONG', info: '-' },
            Rabu: { kelas: 'KOSONG', info: '-' },
            Kamis: { kelas: 'KOSONG', info: '-' },
            Jumat: { kelas: 'KOSONG', info: '-' },
            Sabtu: { kelas: 'KOSONG', info: '-' }
        },
        {
            jamLabel: 'Jam 8 (11.25–12.00)',
            Senin: { kelas: 'KOSONG', info: '-' },
            Selasa: { kelas: 'KOSONG', info: '-' },
            Rabu: { kelas: 'KOSONG', info: '-' },
            Kamis: { kelas: 'KOSONG', info: '-' },
            Jumat: { kelas: 'KOSONG', info: '-' },
            Sabtu: { kelas: 'KOSONG', info: '-' }
        }
    ];

    const defaultRapatGuru = [
        {
            id: 'rg-1',
            date: '2026-11-14',
            type: 'Rapat Dewan Guru Sekolah',
            title: 'Rapat Persiapan Sumatif Akhir Semester (SAS) Ganjil & Pengolahan Nilai Rapor',
            leader: 'Kepala Sekolah (Drs. H. Ahmad Fauzi, M.Pd.) • Ruang Dewan Guru',
            summary: '1. Pelaksanaan Sumatif Akhir Semester (SAS) Ganjil dijadwalkan pada minggu pertama Desember 2026.\n2. Setiap Guru Mapel dan Guru Kelas wajib menuntaskan nilai formatif (TP 1–4) dan nilai praktik paling lambat 30 November 2026.\n3. Deskripsi capaian kompetensi rapor disusun berdasarkan Tujuan Pembelajaran (TP).'
        },
        {
            id: 'rg-2',
            date: '2026-11-07',
            type: 'Komunitas Belajar (Kombel)',
            title: 'Berbagi Praktik Baik: Absensi Barcode Kelas & Pembelajaran Berdiferensiasi',
            leader: 'Koordinator Kombel & Guru Penggerak • Perpustakaan Sekolah',
            summary: '1. Pemanfaatan Kartu Barcode Absensi Siswa untuk menghemat waktu presensi di awal jam pelajaran.\n2. Kolaborasi Guru Mapel dan Guru Kelas dalam memantau perkembangan sosial-emosional siswa Kelas 1–6.'
        }
    ];

    const defaultKaldikEvents = [
        { id: 'kal-1', date: '2026-07-13', category: 'AGENDA_SEKOLAH', title: 'Hari Pertama Masuk Sekolah & MPLS Tahun Ajaran 2026/2027', desc: 'Pengenalan lingkungan sekolah bagi siswa baru Kelas 1 dan orientasi Kelas 2–6.' },
        { id: 'kal-2', date: '2026-07-23', category: 'HARI_PENDIDIKAN', title: 'Hari Anak Nasional (HAN)', desc: 'Kegiatan Senam Anak Indonesia Hebat dan Kampanye Sekolah Ramah Anak.' },
        { id: 'kal-3', date: '2026-08-14', category: 'HARI_PENDIDIKAN', title: 'Hari Pramuka Nasional ke-65', desc: 'Upacara Hari Pramuka dan kegiatan ketangkasan Siaga & Penggalang.' },
        { id: 'kal-4', date: '2026-08-17', category: 'LIBUR_NASIONAL', title: 'Hari Kemerdekaan Republik Indonesia (HUT RI ke-81)', desc: 'Libur Nasional & Upacara Peringatan Detik-Detik Proklamasi.' },
        { id: 'kal-6', date: '2026-09-09', category: 'HARI_PENDIDIKAN', title: 'Hari Olahraga Nasional (HAORNAS)', desc: 'Senam bersama, jalan sehat, dan lomba ketangkasan olahraga antar-kelas.' },
        { id: 'kal-7', date: '2026-09-21', category: 'ASESMEN', title: 'Pekan Sumatif Tengah Semester (STS) Ganjil Kelas 1–6', desc: 'Pelaksanaan asesmen tertulis dan praktik tengah semester ganjil.' },
        { id: 'kal-9', date: '2026-10-28', category: 'HARI_PENDIDIKAN', title: 'Hari Sumpah Pemuda & Bulan Bahasa', desc: 'Upacara Sumpah Pemuda dan apresiasi karya siswa.' },
        { id: 'kal-10', date: '2026-11-10', category: 'HARI_PENDIDIKAN', title: 'Hari Pahlawan Nasional', desc: 'Upacara bendera dan penanaman karakter keteladanan pahlawan.' },
        { id: 'kal-11', date: '2026-11-25', category: 'HARI_PENDIDIKAN', title: 'Hari Guru Nasional (HGN) & HUT PGRI', desc: 'Upacara Hari Guru Nasional dan apresiasi dedikasi pendidik.' },
        { id: 'kal-12', date: '2026-12-01', category: 'ASESMEN', title: 'Pelaksanaan Sumatif Akhir Semester (SAS) Ganjil (1–8 Des)', desc: 'Ujian tulis dan praktik akhir semester ganjil Kelas 1–6.' },
        { id: 'kal-13', date: '2026-12-19', category: 'AGENDA_SEKOLAH', title: 'Pembagian Rapor Hasil Belajar Semester Ganjil', desc: 'Penyerahan buku laporan capaian kompetensi siswa kepada orang tua.' },
        { id: 'kal-14', date: '2026-12-21', category: 'LIBUR_SEMESTER', title: 'Libur Akhir Semester Ganjil (21 Des 2026 – 2 Jan 2027)', desc: 'Libur semester ganjil bagi peserta didik.' },
        { id: 'kal-15', date: '2026-12-25', category: 'LIBUR_NASIONAL', title: 'Hari Raya Natal & Cuti Bersama', desc: 'Hari Libur Nasional.' },
        { id: 'kal-16', date: '2027-01-01', category: 'LIBUR_NASIONAL', title: 'Libur Tahun Baru Masehi 2027', desc: 'Hari Libur Nasional.' },
        { id: 'kal-17', date: '2027-01-04', category: 'AGENDA_SEKOLAH', title: 'Hari Pertama Masuk Sekolah Semester Genap', desc: 'Awal kegiatan pembelajaran efektif Semester Genap 2026/2027.' },
        { id: 'kal-21', date: '2027-05-02', category: 'HARI_PENDIDIKAN', title: 'Hari Pendidikan Nasional (HARDIKNAS)', desc: 'Upacara Hardiknas ("Tut Wuri Handayani") dan Gelar Karya Siswa.' },
        { id: 'kal-25', date: '2027-06-07', category: 'ASESMEN', title: 'Sumatif Akhir Tahun (SAT / Kenaikan Kelas) Kelas 1–5', desc: 'Asesmen sumatif akhir tahun ajaran.' },
        { id: 'kal-27', date: '2027-06-21', category: 'LIBUR_SEMESTER', title: 'Libur Akhir Tahun Ajaran / Kenaikan Kelas', desc: 'Libur akhir tahun pelajaran 2026/2027.' }
    ];

    const cpDefaultTemplates = {
        'Fase A (Kelas 1–2)': 'Pada akhir Fase A, peserta didik dapat menunjukkan berbagai aktivitas pola gerak dasar (lokomotor, non-lokomotor, dan manipulatif) dan keterampilan gerak secara mandiri (tanpa meniru contoh) sebagai hasil pemahaman pengetahuan yang benar, menerapkan prosedur aktivitas jasmani untuk kebugaran, memahami perilaku hidup sehat, serta menunjukkan perilaku tanggung jawab personal dan sosial.',
        'Fase B (Kelas 3–4)': 'Pada akhir Fase B, peserta didik dapat menunjukkan kemampuan dalam memvariasikan dan mengombinasikan berbagai aktivitas pola gerak dasar dan keterampilan gerak secara mandiri dilandasi pemahaman konsep gerak yang benar, menerapkan prosedur aktivitas jasmani dan kebugaran untuk kesehatan, serta menunjukkan perilaku gotong royong dan sportivitas.',
        'Fase C (Kelas 5–6)': 'Pada akhir Fase C, peserta didik dapat menunjukkan kemampuan dalam mempraktikkan modifikasi berbagai aktivitas pola gerak dasar dan keterampilan gerak dalam permainan invasi, net, dan lapangan, mengukur status kebugaran jasmani pribadi, memahami pemeliharaan kesehatan diri dan bahaya NAPZA, serta menampilkan kepemimpinan, kolaborasi, dan fair play.'
    };

    const defaultSavedDocuments = [
        {
            id: 'doc-1',
            type: 'MODUL_AJAR',
            title: 'Modul Ajar: Kombinasi Gerak Dasar dalam Permainan Kasti (Kelas 4 • Fase B)',
            faseKelas: 'Kelas 4 (Fase B)',
            subject: 'PJOK',
            createdAt: '17 Nov 2026',
            contentHtml: `
                <div class="space-y-4">
                    <div class="text-center border-b-2 border-slate-800 pb-3">
                        <p class="text-[11px] font-bold uppercase text-emerald-700">DOKUMEN PERANGKAT AJAR KURIKULUM MERDEKA</p>
                        <h2 class="text-base font-extrabold uppercase text-slate-900">MODUL AJAR: KOMBINASI GERAK DASAR PERMAINAN BOLA KECIL (KASTI)</h2>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                        <p><b>Penyusun:</b> Agus Santoso, S.Pd., Gr.</p>
                        <p><b>Kelas / Fase:</b> Kelas 4 (Fase B)</p>
                        <p><b>Mata Pelajaran:</b> PJOK</p>
                        <p><b>Alokasi Waktu:</b> 2 x 35 Menit (1 Pertemuan)</p>
                        <p><b>Model Pembelajaran:</b> Problem Based Learning & Game-Based</p>
                        <p><b>Dimensi Profil Lulusan:</b> Kesehatan, Kemandirian, Kolaborasi (Gotong Royong)</p>
                    </div>
                    <div class="space-y-2">
                        <h4 class="font-extrabold text-slate-900 uppercase">A. Capaian & Tujuan Pembelajaran (TP)</h4>
                        <ul class="list-disc pl-5 space-y-1">
                            <li><b>TP 1:</b> Peserta didik mampu menganalisis prosedur kombinasi gerak melempar, menangkap, dan memukul bola kasti dengan benar.</li>
                            <li><b>TP 2:</b> Peserta didik mampu mempraktikkan kombinasi gerak melempar, menangkap, dan memukul bola dalam permainan kasti modifikasi secara sportif.</li>
                        </ul>
                    </div>
                    <div class="space-y-2">
                        <h4 class="font-extrabold text-slate-900 uppercase">B. Langkah-Langkah Kegiatan Pembelajaran</h4>
                        <div class="p-3 rounded-xl border border-slate-200 space-y-1.5">
                            <p><b>1. Pendahuluan (10 Menit):</b> Presensi cepat via Scan Barcode Siswa, doa, apersepsi, dan pemanasan permainan "Lempar Tangkap Bintang".</p>
                            <p><b>2. Kegiatan Inti (50 Menit):</b> Latihan berdiferensiasi dalam 3 pos (Pos Lempar Tangkap, Pos Sasaran, Pos Memukul Bola) dilanjutkan permainan Kasti Modifikasi.</p>
                            <p><b>3. Penutup (10 Menit):</b> Pendinginan, refleksi capaian belajar, apresiasi siswa paling sportif, dan doa penutup.</p>
                        </div>
                    </div>
                </div>
            `
        }
    ];

    // =========================================================================
    // 2. STATE LOADING & PERSISTENCE
    // =========================================================================
    let teacherProfile = { ...defaultTeacherProfile };
    let studentsByClass = {};
    let jurnalGuru = [];
    let konselingSiswa = [];
    let scheduleRows = [];
    let rapatGuru = [];
    let kaldikEvents = [];
    let savedDocuments = [];
    let adminData = JSON.parse(JSON.stringify(defaultAdminData));
    let activeAdminReviewDocId = null;

    let activeClass = '2';
    let activeDocId = 'doc-1';
    let lastAiInteractionId = null;
    let html5QrScanner = null;
    let isCameraScanning = false;
    let dailyAssessmentLogs = [];
    let activeDailySessionId = null;
    let attendanceSessionRecords = {};
    let parsedExcelImportRows = [];
    let lastQrCooldownMap = {};
    let editingProfileUsername = null;
    let pgSigPadInitialized = false;
    let graduatedStudents = [];
    let activeKlaperLetter = 'ALL';

    function ensureStudentPromotionDates(s) {
        if (!s.promotionDates || typeof s.promotionDates !== 'object') {
            s.promotionDates = { '1': '', '2': '', '3': '', '4': '', '5': '', '6': '' };
        } else {
            for (let k = 1; k <= 6; k++) {
                if (s.promotionDates[String(k)] === undefined || s.promotionDates[String(k)] === null) {
                    s.promotionDates[String(k)] = '';
                }
            }
        }
        return s.promotionDates;
    }

    function migrateLoadedStateSafely(parsed) {
        if (!parsed || typeof parsed !== 'object') return parsed;
        const incomingVersion = Number(parsed._schemaVersion || 0);
        if (incomingVersion > 0 && incomingVersion < CURRENT_SCHEMA_VERSION) {
            try {
                const snapJson = JSON.stringify(parsed);
                localStorage.setItem(PRE_MIGRATION_BACKUP_KEY, snapJson);
                if (typeof SiGuruIndexedDB !== 'undefined' && typeof SiGuruIndexedDB.setItem === 'function') {
                    SiGuruIndexedDB.setItem(PRE_MIGRATION_BACKUP_KEY, parsed);
                }
            } catch (eMig) {}
        }
        if (parsed._revision !== undefined) {
            _knownCloudRevision = Math.max(_knownCloudRevision, Number(parsed._revision || 0));
        }
        const loadedTenant = String(parsed._schoolTenantId || (parsed.adminData && parsed.adminData.schoolTenantId) || '').trim();
        if (loadedTenant) _activeSchoolTenantId = loadedTenant;
        _isDefaultSeedState = Boolean(parsed._isDefaultSeedData);
        parsed._schemaVersion = CURRENT_SCHEMA_VERSION;
        return parsed;
    }

    function applyLoadedParsedState(parsed) {
        migrateLoadedStateSafely(parsed);
        teacherProfile = { ...defaultTeacherProfile, ...(parsed.teacherProfile || {}) };
        studentsByClass = parsed.studentsByClass || JSON.parse(JSON.stringify(defaultStudentsByClass));
        jurnalGuru = parsed.jurnalGuru || JSON.parse(JSON.stringify(defaultJurnalGuru));
        konselingSiswa = parsed.konselingSiswa || JSON.parse(JSON.stringify(defaultKonselingSiswa));
        scheduleRows = parsed.scheduleRows || JSON.parse(JSON.stringify(defaultScheduleRows));
        rapatGuru = parsed.rapatGuru || JSON.parse(JSON.stringify(defaultRapatGuru));
        kaldikEvents = parsed.kaldikEvents || JSON.parse(JSON.stringify(defaultKaldikEvents));
        savedDocuments = parsed.savedDocuments || JSON.parse(JSON.stringify(defaultSavedDocuments));
        adminData = parsed.adminData ? {
            ...JSON.parse(JSON.stringify(defaultAdminData)),
            ...parsed.adminData,
            schoolMeta: { ...defaultAdminData.schoolMeta, ...(parsed.adminData.schoolMeta || {}) }
        } : JSON.parse(JSON.stringify(defaultAdminData));
        if (!Array.isArray(adminData.meetingSchedules)) adminData.meetingSchedules = [];
        adminData.mobileApkUrl = String(adminData.mobileApkUrl || '').trim();
        adminData.schoolTenantId = String(adminData.schoolTenantId || parsed._schoolTenantId || ensureSchoolTenantId() || '').trim();
        if (typeof cpDefaultTemplates !== 'undefined' && adminData.cpTemplates) {
            Object.assign(cpDefaultTemplates, adminData.cpTemplates);
        }
        dailyAssessmentLogs = Array.isArray(parsed.dailyAssessmentLogs) ? parsed.dailyAssessmentLogs : [];
        attendanceSessionRecords = parsed.attendanceSessionRecords || {};
        graduatedStudents = Array.isArray(parsed.graduatedStudents) ? parsed.graduatedStudents : [];
        if (adminData && adminData.loginBgConfig && typeof adminData.loginBgConfig === 'object') {
            try { localStorage.setItem(LOGIN_BG_STORAGE_KEY, JSON.stringify(adminData.loginBgConfig)); } catch (e) {}
        }
        if (typeof applyLoginBackgroundTheme === 'function') applyLoginBackgroundTheme();
        if (typeof updateAndroidApkDownloadButtons === 'function') updateAndroidApkDownloadButtons();
        if (typeof updateCloudSafetyBadgeUI === 'function') updateCloudSafetyBadgeUI();
        if (typeof updateLicenseBadgeUI === 'function') updateLicenseBadgeUI();
    }

    function normalizeLoadedStudentsSchema() {
        for (let c = 1; c <= 6; c++) {
            const key = String(c);
            if (!Array.isArray(studentsByClass[key])) studentsByClass[key] = [];
            studentsByClass[key].forEach((s, idx) => {
                if (!s.barcode) s.barcode = `K${c}-${c}${String(idx + 1).padStart(2, '0')}`;
                if (!s.attendance) s.attendance = '-';
                if (!s.scanTime) s.scanTime = '-';
                if (!s.gender) {
                    const defStu = (defaultStudentsByClass[key] || []).find(d => d.id === s.id || d.name === s.name);
                    s.gender = defStu ? defStu.gender : '';
                }
                ensureStudentPromotionDates(s);
            });
        }
        if (!Array.isArray(graduatedStudents)) graduatedStudents = [];
        graduatedStudents.forEach(s => ensureStudentPromotionDates(s));
        // Lapis 4: Muat API Key dari Brankas Terisolasi / Environment Variable (bukan hardcoded)
        teacherProfile.geminiApiKey = getIsolatedGeminiApiKey();
    }

    let _hadLocalStateOnBoot = false;

    function loadTeacherState() {
        let loadedOk = false;
        _hadLocalStateOnBoot = false;
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (isValidParsedState(parsed)) {
                    applyLoadedParsedState(parsed);
                    loadedOk = true;
                    _hadLocalStateOnBoot = true;
                }
            }
            // Lapis 3 Anti-Corrupt: Jika slot utama rusak/corrupt, otomatis pulihkan dari slot cadangan sehat
            if (!loadedOk) {
                const backupRaw = localStorage.getItem(BACKUP_GOOD_KEY);
                if (backupRaw) {
                    const backupParsed = JSON.parse(backupRaw);
                    if (isValidParsedState(backupParsed)) {
                        applyLoadedParsedState(backupParsed);
                        loadedOk = true;
                        _hadLocalStateOnBoot = true;
                        console.warn('[Anti-Corrupt] Data utama dipulihkan otomatis dari cadangan sehat terakhir.');
                    }
                }
            }
            if (!loadedOk) {
                resetStateToDefaults();
                const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY_V2);
                if (legacyRaw) {
                    const leg = JSON.parse(legacyRaw);
                    if (leg.teacherProfile) teacherProfile = { ...defaultTeacherProfile, ...leg.teacherProfile };
                    if (leg.jurnalGuru) jurnalGuru = leg.jurnalGuru;
                    if (leg.konselingSiswa) konselingSiswa = leg.konselingSiswa;
                    if (leg.scheduleRows) scheduleRows = leg.scheduleRows;
                    if (leg.rapatGuru) rapatGuru = leg.rapatGuru;
                    if (leg.kaldikEvents) kaldikEvents = leg.kaldikEvents;
                    if (leg.savedDocuments) savedDocuments = leg.savedDocuments;
                    if (leg.adminData) adminData = { ...JSON.parse(JSON.stringify(defaultAdminData)), ...leg.adminData };
                }
            }
        } catch (err) {
            try {
                const backupRaw = localStorage.getItem(BACKUP_GOOD_KEY);
                const backupParsed = backupRaw ? JSON.parse(backupRaw) : null;
                if (isValidParsedState(backupParsed)) {
                    applyLoadedParsedState(backupParsed);
                } else {
                    resetStateToDefaults();
                }
            } catch (e2) {
                resetStateToDefaults();
            }
        }
        // Migrasi otomatis API Key lama ke vault terisolasi jika ditemukan
        if (teacherProfile && teacherProfile.geminiApiKey) {
            saveIsolatedGeminiApiKey(teacherProfile.geminiApiKey);
        }
        normalizeLoadedStudentsSchema();
        if (typeof applyLoginBackgroundTheme === 'function') applyLoginBackgroundTheme();
    }

    function resetStateToDefaults() {
        _isDefaultSeedState = true;
        _knownCloudRevision = 0;
        teacherProfile = { ...defaultTeacherProfile };
        studentsByClass = JSON.parse(JSON.stringify(defaultStudentsByClass));
        jurnalGuru = JSON.parse(JSON.stringify(defaultJurnalGuru));
        konselingSiswa = JSON.parse(JSON.stringify(defaultKonselingSiswa));
        scheduleRows = JSON.parse(JSON.stringify(defaultScheduleRows));
        rapatGuru = JSON.parse(JSON.stringify(defaultRapatGuru));
        kaldikEvents = JSON.parse(JSON.stringify(defaultKaldikEvents));
        savedDocuments = JSON.parse(JSON.stringify(defaultSavedDocuments));
        adminData = JSON.parse(JSON.stringify(defaultAdminData));
        dailyAssessmentLogs = [];
        attendanceSessionRecords = {};
        graduatedStudents = [];
        activeDailySessionId = null;
        activeDocId = 'doc-1';
    }

    let _saveDebounceTimer = null;
    let _lastStorageMode = 'IndexedDB + LocalStorage (Atomic)';

    function flushTeacherStateNow(saveOpts = {}) {
        if (_saveDebounceTimer) {
            clearTimeout(_saveDebounceTimer);
            _saveDebounceTimer = null;
        }
        const forceOverwrite = Boolean(saveOpts && saveOpts.forceOverwrite);
        const payload = buildSanitizedPersistPayload(false);
        payload._checksum = computeStateChecksum(payload);

        // 1. Simpan secara asynchronous ke IndexedDB (kapasitas besar ratusan MB, anti-lag & anti-limit 5MB)
        SiGuruIndexedDB.setItem(STORAGE_KEY, payload).then((ok) => {
            if (ok) _lastStorageMode = 'IndexedDB (Kapasitas Besar) + Atomic Backup';
        });

        // 2. Simpan ke slot utama & slot cadangan sehat di localStorage sebagai fallback instan
        let jsonStr = '';
        try {
            jsonStr = JSON.stringify(payload);
            localStorage.setItem(STORAGE_KEY, jsonStr);
            localStorage.setItem(BACKUP_GOOD_KEY, jsonStr);
        } catch (e) {
            // Jika localStorage penuh karena banyak foto rapat, bersihkan slot lama dan andalkan IndexedDB
            console.warn('[Storage] localStorage mendekati batas 5MB, data tetap tersimpan aman di IndexedDB:', e);
            _lastStorageMode = 'IndexedDB Utama (Foto Besar Aman)';
            try {
                localStorage.removeItem(BACKUP_GOOD_KEY);
                if (!jsonStr) jsonStr = JSON.stringify(payload);
                localStorage.setItem(STORAGE_KEY, jsonStr);
            } catch (e2) {}
        }

        // 3. Google Apps Script Cloud Bridge dengan Guard Anti-Timpa
        const hasCloudBridge = (typeof google !== 'undefined' && google.script && google.script.run)
            || (typeof isCloudHttpBridgeConfigured === 'function' && isCloudHttpBridgeConfigured());
        if (!hasCloudBridge || !jsonStr) return;

        // Jangan menimpa Cloud sebelum hidrasi awal selesai atau bila masih data contoh (seed)
        if (!forceOverwrite && (!_cloudHydrationDone || _isDefaultSeedState)) {
            return;
        }

        if (typeof google !== 'undefined' && google.script && google.script.run) {
            _lastStorageMode = 'Google Drive Cloud (Apps Script) + IndexedDB';
            try {
                google.script.run
                    .withSuccessHandler((res) => {
                        if (typeof handleCloudSaveResponse === 'function') {
                            handleCloudSaveResponse(res, payload, 0);
                        }
                    })
                    .withFailureHandler(() => {})
                    .saveAppDatabaseToDrive(jsonStr, forceOverwrite);
            } catch (e3) {}
        } else if (typeof isCloudHttpBridgeConfigured === 'function' && isCloudHttpBridgeConfigured()) {
            _lastStorageMode = 'Google Drive Cloud API (Mobile) + IndexedDB';
            scheduleCloudHttpDatabasePush(jsonStr, payload, forceOverwrite);
        }
    }

    function saveTeacherState(immediate = false, saveOpts = {}) {
        const cloudConfigured = typeof isCloudSyncConfiguredAny === 'function' && isCloudSyncConfiguredAny();
        if (!saveOpts.preserveSeedFlag && (!cloudConfigured || _cloudHydrationDone)) {
            _isDefaultSeedState = false;
        }
        if (immediate) {
            flushTeacherStateNow(saveOpts);
            return;
        }
        if (_saveDebounceTimer) clearTimeout(_saveDebounceTimer);
        _saveDebounceTimer = setTimeout(() => {
            flushTeacherStateNow(saveOpts);
        }, 120);
    }

    window.addEventListener('beforeunload', () => {
        if (_saveDebounceTimer) flushTeacherStateNow();
    });
