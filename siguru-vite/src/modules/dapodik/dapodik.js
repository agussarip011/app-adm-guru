    // =========================================================================
    // 5C. INTEGRASI AMBIL DATA DAPODIK (KHUSUS ADMIN ALA E-RAPOR)
    // =========================================================================
    const ADMIN_DAPODIK_CFG_KEY = 'siguru_admin_dapodik_cfg_v1';
    let loadedAdmDapodikFilePayload = null;
    let activeDapodikBridgeBase = '';
    let lastDapodikBridgeInfo = null;

    function ensureAdminOnlyDapodik(silent = false) {
        if (currentUser && currentUser.role === 'ADMIN') return true;
        if (!silent && typeof showToast === 'function') {
            showToast('Menu Tarik Data Dapodik hanya tersedia di akun Admin Sekolah.');
        }
        return false;
    }

    function updateAdmDapoBridgeBarUI(connected, info = null) {
        const bar = document.getElementById('admDapoBridgeBar');
        const dot = document.getElementById('admDapoBridgeDot');
        const title = document.getElementById('admDapoBridgeTitle');
        const sub = document.getElementById('admDapoBridgeSub');
        if (!bar || !dot || !title || !sub) return;

        if (connected) {
            bar.className = 'p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs';
            dot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1 shrink-0';
            title.textContent = 'Koneksi Langsung Dapodik Aktif (1-Klik Terintegrasi)';
            const pdNote = info && info.detectedPdFile
                ? ` • File pelengkap terdeteksi otomatis: ${info.detectedPdFile}`
                : '';
            sub.textContent = `Klik "Tarik & Terapkan Data" di bawah untuk menyedot data Dapodik langsung ke aplikasi tanpa impor file manual${pdNote}.`;
        } else {
            bar.className = 'p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs';
            dot.className = 'w-2.5 h-2.5 rounded-full bg-amber-500 mt-1 shrink-0';
            title.textContent = 'Jembatan Lokal Dapodik Belum Aktif';
            sub.textContent = 'Untuk menarik Dapodik localhost/LAN langsung dengan 1 klik, buka aplikasi lewat BUKA-SI-GURU.bat (atau TARIK-DAPODIK.bat) di komputer Dapodik, lalu klik Cek Koneksi.';
        }
    }

    async function probeLocalDapodikBridge(manualCheck = false) {
        if (!ensureAdminOnlyDapodik(!manualCheck)) return '';
        const candidates = [];
        try {
            if (window.location.protocol.startsWith('http') &&
                ['127.0.0.1', 'localhost'].includes(window.location.hostname) &&
                String(window.location.port) === '5785') {
                candidates.push('');
            }
        } catch (e) {}
        if (!candidates.includes('http://127.0.0.1:5785')) {
            candidates.push('http://127.0.0.1:5785');
        }

        for (const base of candidates) {
            try {
                const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
                const timer = ctrl ? setTimeout(() => ctrl.abort(), 1800) : null;
                const resp = await fetch(`${base}/api/health`, {
                    method: 'GET',
                    mode: 'cors',
                    cache: 'no-store',
                    signal: ctrl ? ctrl.signal : undefined
                });
                if (timer) clearTimeout(timer);
                if (!resp.ok) continue;
                const data = await resp.json();
                if (data && data.ok && data.service === 'SI-GURU-UNIFIED-BRIDGE') {
                    activeDapodikBridgeBase = base;
                    lastDapodikBridgeInfo = data;
                    updateAdmDapoBridgeBarUI(true, data);

                    try {
                        const cfgResp = await fetch(`${base}/api/dapodik/config`, { mode: 'cors', cache: 'no-store' });
                        if (cfgResp.ok) {
                            const cfgData = await cfgResp.json();
                            if (cfgData && cfgData.ok) {
                                const urlEl = document.getElementById('admDapoUrl');
                                const npsnEl = document.getElementById('admDapoNpsn');
                                const tokEl = document.getElementById('admDapoToken');
                                if (urlEl && cfgData.baseUrl && (!urlEl.value.trim() || urlEl.value.trim() === 'http://localhost:5774')) {
                                    urlEl.value = cfgData.baseUrl;
                                }
                                if (npsnEl && cfgData.npsn && !npsnEl.value.trim()) {
                                    npsnEl.value = cfgData.npsn;
                                }
                                if (tokEl && cfgData.token && !tokEl.value.trim()) {
                                    tokEl.value = cfgData.token;
                                }
                            }
                        }
                    } catch (eCfg) {}

                    if (manualCheck) {
                        showToast('Koneksi terpadu Dapodik aktif! Klik "Tarik & Terapkan Data".');
                    }
                    return base;
                }
            } catch (err) {}
        }

        activeDapodikBridgeBase = '';
        lastDapodikBridgeInfo = null;
        updateAdmDapoBridgeBarUI(false, null);
        if (manualCheck) {
            showToast('Jembatan lokal belum terdeteksi. Jalankan BUKA-SI-GURU.bat di komputer Dapodik.');
        }
        return '';
    }

    function openDapodikSyncModal() {
        if (currentUser && currentUser.role === 'ADMIN') {
            switchTab('admin-dapodik');
        } else {
            showToast('Fitur Ambil Data Dapodik hanya tersedia di Menu Admin.');
        }
    }

    function loadAdminDapodikCfg() {
        try {
            const raw = localStorage.getItem(ADMIN_DAPODIK_CFG_KEY);
            const parsed = raw ? JSON.parse(raw) : {};
            return (parsed && typeof parsed === 'object') ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    function saveAdminDapodikCfg(cfg) {
        if (!ensureAdminOnlyDapodik(true)) return;
        try {
            localStorage.setItem(ADMIN_DAPODIK_CFG_KEY, JSON.stringify(cfg || {}));
        } catch (e) {}
    }

    function setAdmDapoStatus(msg, type = 'info') {
        const el = document.getElementById('admDapoStatusBox');
        if (!el) return;
        if (!msg) {
            el.textContent = '';
            el.classList.add('hidden');
            return;
        }
        el.textContent = msg;
        if (type === 'error') {
            el.className = 'px-4 py-3 rounded-xl text-xs font-bold leading-relaxed bg-rose-50 text-rose-800 border border-rose-200';
        } else if (type === 'warn') {
            el.className = 'px-4 py-3 rounded-xl text-xs font-bold leading-relaxed bg-amber-50 text-amber-900 border border-amber-300';
        } else if (type === 'success') {
            el.className = 'px-4 py-3 rounded-xl text-xs font-bold leading-relaxed bg-emerald-50 text-emerald-800 border border-emerald-200';
        } else {
            el.className = 'px-4 py-3 rounded-xl text-xs font-bold leading-relaxed bg-sky-50 text-sky-900 border border-sky-200';
        }
    }

    function toggleAdmDapoTokenVisibility() {
        const inp = document.getElementById('admDapoToken');
        const btn = document.getElementById('btnAdmDapoToggleToken');
        if (!inp || !btn) return;
        if (inp.type === 'password') {
            inp.type = 'text';
            btn.textContent = 'HIDE';
        } else {
            inp.type = 'password';
            btn.textContent = 'SHOW';
        }
    }

    function toggleAdmDapoFileFallback(forceShow) {
        if (!ensureAdminOnlyDapodik()) return;
        const panel = document.getElementById('admDapoFileFallbackPanel');
        if (!panel) return;
        if (typeof forceShow === 'boolean') {
            panel.classList.toggle('hidden', !forceShow);
        } else {
            panel.classList.toggle('hidden');
        }
        if (!panel.classList.contains('hidden')) {
            panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }

    function clearLoadedAdmDapodikFile() {
        loadedAdmDapodikFilePayload = null;
        const inp = document.getElementById('admDapoJsonFileInput');
        if (inp) inp.value = '';
        const pdInp = document.getElementById('admDapoPdFileInput');
        if (pdInp) pdInp.value = '';
        document.getElementById('admDapoResultCards')?.classList.add('hidden');
        document.getElementById('admDapoBiCoverageCard')?.classList.add('hidden');
        setAdmDapoStatus('', 'info');
    }

    function triggerAdmDapoPdFilePicker() {
        if (!ensureAdminOnlyDapodik()) return;
        toggleAdmDapoFileFallback(true);
        const inp = document.getElementById('admDapoPdFileInput');
        if (inp) {
            inp.value = '';
            inp.click();
        }
    }

    function computePayloadBukuIndukCoverage(payload) {
        if (payload?.summary?.bukuIndukCoverage?.total > 0) return payload.summary.bukuIndukCoverage;
        const sbc = payload?.studentsByClass || {};
        const flat = ['1', '2', '3', '4', '5', '6'].flatMap(c => Array.isArray(sbc[c]) ? sbc[c] : []);
        return {
            total: flat.length,
            pdExportFile: payload?.summary?.pdExportFile || '',
            nik: flat.filter(s => s.dapodikExtra?.nik).length,
            noKk: flat.filter(s => s.dapodikExtra?.noKk).length,
            noRegAkta: flat.filter(s => s.dapodikExtra?.noRegAkta).length,
            alamat: flat.filter(s => s.dapodikExtra?.alamatJalan && s.dapodikExtra?.alamatWilayah).length,
            tinggalTransport: flat.filter(s => s.dapodikExtra?.tinggalBersama && s.dapodikExtra?.transportasi).length,
            jarakKm: flat.filter(s => s.dapodikExtra?.jarakKm).length,
            ayahLengkap: flat.filter(s => s.fatherName && (s.dapodikExtra?.ayahNik || s.dapodikExtra?.ayahPendidikan || s.dapodikExtra?.ayahPekerjaan)).length,
            ibuLengkap: flat.filter(s => s.motherName && (s.dapodikExtra?.ibuNik || s.dapodikExtra?.ibuPendidikan || s.dapodikExtra?.ibuPekerjaan)).length,
            waliAda: flat.filter(s => s.dapodikExtra?.waliNama).length,
            kipPipYa: flat.filter(s => s.dapodikExtra?.penerimaKip === 'Ya').length,
            tbBb: flat.filter(s => s.heightCm && s.weightKg).length,
            sekolahAsal: flat.filter(s => s.dapodikExtra?.sekolahAsal).length
        };
    }

    function renderAdminDapodikTab() {
        if (!currentUser || currentUser.role !== 'ADMIN') return;
        const cfg = loadAdminDapodikCfg();
        const urlEl = document.getElementById('admDapoUrl');
        const tokEl = document.getElementById('admDapoToken');
        const npsnEl = document.getElementById('admDapoNpsn');
        const semEl = document.getElementById('admDapoSemester');

        if (urlEl && cfg.baseUrl) urlEl.value = cfg.baseUrl;
        if (tokEl && cfg.token && !tokEl.value) tokEl.value = cfg.token;
        if (npsnEl) npsnEl.value = cfg.npsn || adminData?.schoolMeta?.npsn || npsnEl.value || '';

        if (semEl && !semEl.value) {
            const yr = typeof getActiveYearPair === 'function' ? getActiveYearPair() : '2026/2027';
            const sem = typeof getActiveSemesterCode === 'function' ? getActiveSemesterCode() : '1';
            const startYear = (String(yr).match(/^(20\d{2})/) || ['', '2026'])[1];
            const semCode = `${startYear}${sem === '2' ? '2' : '1'}`;
            if (Array.from(semEl.options).some(o => o.value === semCode)) {
                semEl.value = semCode;
            }
        }
        probeLocalDapodikBridge(false);
    }

    function renderAdmDapoResultSummary(payload) {
        const box = document.getElementById('admDapoResultCards');
        if (!box || !payload) return;
        const sch = payload.school || {};
        const teachers = Array.isArray(payload.teachers) ? payload.teachers : [];
        const sbc = payload.studentsByClass || {};
        const counts = ['1', '2', '3', '4', '5', '6'].map(c => `K${c}:${(sbc[c] || []).length}`).join(' • ');
        const totalStu = ['1', '2', '3', '4', '5', '6'].reduce((sum, c) => sum + (sbc[c] || []).length, 0);

        const elSch = document.getElementById('admDapoResSchool');
        const elTch = document.getElementById('admDapoResTeachers');
        const elStu = document.getElementById('admDapoResStudents');
        if (elSch) elSch.textContent = `${sch.name || teacherProfile?.schoolName || '-'} (NPSN: ${sch.npsn || adminData?.schoolMeta?.npsn || '-'}) • Kepsek: ${sch.principalName || teacherProfile?.principalName || '-'}`;
        if (elTch) elTch.textContent = teachers.length > 0 ? `${teachers.length} Guru / GTK` : `${teacherAccounts.length} Akun Tersimpan`;
        if (elStu) elStu.textContent = `${totalStu} Siswa (${counts})`;
        box.classList.remove('hidden');

        const covCard = document.getElementById('admDapoBiCoverageCard');
        const covSub = document.getElementById('admDapoBiCoverageSub');
        const covPills = document.getElementById('admDapoBiCoveragePills');
        if (covCard && covPills && totalStu > 0) {
            const cov = computePayloadBukuIndukCoverage(payload);
            const t = cov.total || totalStu;
            const srcLabel = cov.pdExportFile
                ? `Sumber gabungan lengkap (${cov.pdExportFile})`
                : 'Sumber Web Service Dapodik';
            if (covSub) covSub.textContent = `${srcLabel} • ${t} siswa siap/terisi ke Buku Induk`;
            const items = [
                { label: 'NIK', val: cov.nik, total: t },
                { label: 'No. KK', val: cov.noKk, total: t },
                { label: 'Akta Lahir', val: cov.noRegAkta, total: t },
                { label: 'Alamat & Wilayah', val: cov.alamat, total: t },
                { label: 'Tinggal & Transport', val: cov.tinggalTransport, total: t },
                { label: 'Jarak Rumah', val: cov.jarakKm, total: t },
                { label: 'Data Ayah', val: cov.ayahLengkap, total: t },
                { label: 'Data Ibu', val: cov.ibuLengkap, total: t },
                { label: 'Data Wali', val: cov.waliAda, total: null },
                { label: 'Layak PIP/KIP', val: cov.kipPipYa, total: t },
                { label: 'TB & BB', val: cov.tbBb, total: t },
                { label: 'Sekolah Asal', val: cov.sekolahAsal, total: t }
            ];
            covPills.innerHTML = items.map(it => {
                const isZero = it.val === 0 && it.total !== null;
                const badgeCls = isZero
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-white text-emerald-900 border-emerald-200';
                const txt = it.total !== null ? `${it.label}: <b>${it.val}/${it.total}</b>` : `${it.label}: <b>${it.val} siswa</b>`;
                return `<span class="px-2.5 py-1 rounded-full border ${badgeCls}">${txt}</span>`;
            }).join('');
            covCard.classList.remove('hidden');
        } else if (covCard) {
            covCard.classList.add('hidden');
        }
    }

    function formatDapodikDateToIndo(isoDate) {
        const s = String(isoDate || '').trim();
        if (!s) return '';
        const mIso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (mIso) return `${mIso[3]}/${mIso[2]}/${mIso[1]}`;
        const mId = s.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
        if (mId) return `${mId[1]}/${mId[2]}/${mId[3]}`;
        return s;
    }

    function normalizeDapodikRows(payload) {
        if (!payload) return [];
        if (Array.isArray(payload)) return payload;
        const candidate = payload.rows !== undefined ? payload.rows : (payload.data !== undefined ? payload.data : payload);
        if (Array.isArray(candidate)) return candidate;
        if (candidate && typeof candidate === 'object') {
            return Object.keys(candidate).length > 0 ? [candidate] : [];
        }
        return [];
    }

    function extractDapodikClassNum(...candidates) {
        for (const c of candidates) {
            const s = String(c || '').trim();
            if (!s) continue;
            const mExact = s.match(/^[1-6]$/);
            if (mExact) return mExact[0];
            const mWord = s.match(/(?:kelas|kls|tingkat)\s*([1-6])\b/i) || s.match(/\b([1-6])\s*[A-Z]?\b/);
            if (mWord) return mWord[1];
        }
        return '';
    }

    function normalizeRawDapodikApiToPayload(rawObj, fallbackNpsn = '') {
        if (rawObj && rawObj.format === 'SIGURU_DAPODIK_V1' && rawObj.studentsByClass) {
            return rawObj;
        }
        const sekolahRows = normalizeDapodikRows(rawObj?.sekolah);
        const gtkRows = normalizeDapodikRows(rawObj?.gtk);
        const rombelRows = normalizeDapodikRows(rawObj?.rombel);
        const pdRows = normalizeDapodikRows(rawObj?.pd);

        const sch = sekolahRows[0] || {};
        const rombelClassMap = {};
        const rombelNameMap = {};
        const waliPtkClassMap = {};

        rombelRows.forEach(r => {
            const rid = r.rombongan_belajar_id || r.id;
            const clsNum = extractDapodikClassNum(r.tingkat_pendidikan_id, r.tingkat_pendidikan_id_str, r.nama);
            const jenis = String(r.jenis_rombel_str || r.jenis_rombel || '').toLowerCase();
            const isReguler = !jenis || jenis.includes('kelas') || jenis.includes('reguler') || String(r.jenis_rombel) === '1';
            // Hanya rombel kelas REGULER (tingkat 1-6) menentukan kelas; abaikan Ekstrakurikuler (mis. pramuka, tingkat 0).
            if (rid && clsNum && isReguler) {
                rombelClassMap[rid] = clsNum;
                rombelNameMap[rid] = r.nama || `Kelas ${clsNum}`;
            }
            if (r.ptk_id && clsNum && isReguler && !waliPtkClassMap[r.ptk_id]) {
                waliPtkClassMap[r.ptk_id] = clsNum;
            }
        });

        let principalFromGtk = null;
        const teachers = gtkRows.map(g => {
            const roleText = `${g.jenis_ptk_id_str || ''} ${g.jabatan_ptk_id_str || ''} ${g.tugas_tambahan || ''}`.toLowerCase();
            const isPrincipal = roleText.includes('kepala sekolah');
            if (isPrincipal && !principalFromGtk) principalFromGtk = g;

            const waliCls = g.ptk_id ? (waliPtkClassMap[g.ptk_id] || '') : '';
            const isGuruKelas = Boolean(waliCls) || roleText.includes('guru kelas');
            const role = isPrincipal ? 'ADMIN' : (isGuruKelas && waliCls ? 'GURU_KELAS' : 'GURU_MAPEL');
            const assignedClass = role === 'GURU_KELAS' ? waliCls : 'ALL';
            const statusRaw = String(g.status_kepegawaian_id_str || g.status_kepegawaian || '').toUpperCase();
            const empStatus = statusRaw.includes('PPPK') || statusRaw.includes('P3K') ? 'PPPK' : (statusRaw.includes('PNS') || statusRaw.includes('CPNS') ? 'PNS' : 'Honorer');
            const mapelMatch = String(g.jabatan_ptk_id_str || g.jenis_ptk_id_str || '').trim();
            const shortSubject = role === 'GURU_KELAS'
                ? `Guru Kelas ${assignedClass}`
                : (role === 'ADMIN' ? 'Kepala Sekolah' : (mapelMatch.toUpperCase().includes('PJOK') || mapelMatch.toLowerCase().includes('penjas') ? 'PJOK' : (mapelMatch || 'Guru Mapel')));

            return {
                ptkId: g.ptk_id || '',
                name: String(g.nama || '').trim(),
                nip: String(g.nip || '').trim() || String(g.nuptk || '').trim() || '-',
                nuptk: String(g.nuptk || '').trim(),
                gender: normalizeGenderVal(g.jenis_kelamin) || 'L',
                birthPlace: String(g.tempat_lahir || '').trim(),
                birthDate: formatDapodikDateToIndo(g.tanggal_lahir),
                empStatus,
                pangkatGol: String(g.pangkat_golongan_terakhir || '-').trim() || '-',
                jabatanFungsional: String(g.jabatan_ptk_id_str || g.jenis_ptk_id_str || '').trim() || (isPrincipal ? 'Kepala Sekolah' : 'Guru'),
                education: String(g.pendidikan_terakhir || '').trim(),
                role,
                assignedClass,
                shortSubject,
                emailBelajarId: String(g.email || '').trim(),
                phoneWa: String(g.no_hp || g.nomor_telepon || '').trim(),
                extraTask: String(g.tugas_tambahan || '').trim() || (role === 'GURU_KELAS' ? `Wali Kelas ${assignedClass}` : '-')
            };
        }).filter(t => t.name.length > 0);

        const rtRw = [
            sch.rt ? `RT ${String(sch.rt).padStart(3, '0')}` : '',
            sch.rw ? `RW ${String(sch.rw).padStart(3, '0')}` : ''
        ].filter(Boolean).join(' ');
        const addressParts = [
            sch.alamat_jalan,
            rtRw,
            sch.dusun ? `Dusun ${sch.dusun}` : '',
            sch.desa_kelurahan ? `Desa/Kel. ${sch.desa_kelurahan}` : '',
            sch.kecamatan ? `Kec. ${sch.kecamatan}` : '',
            sch.kabupaten_kota
        ].map(x => String(x || '').trim()).filter(Boolean);

        const school = {
            name: String(sch.nama || '').trim(),
            npsn: String(sch.npsn || fallbackNpsn || '').trim(),
            address: addressParts.join(', '),
            kecamatanHeader: sch.kecamatan ? `KECAMATAN ${String(sch.kecamatan).replace(/^kec\.?\s*/i, '').trim().toUpperCase()}` : '',
            district: sch.kabupaten_kota ? `PEMERINTAH ${String(sch.kabupaten_kota).trim().toUpperCase()}` : '',
            postalCode: String(sch.kode_pos || '').trim(),
            phone: String(sch.nomor_telepon || '').trim(),
            email: String(sch.email || '').trim(),
            principalName: String(sch.nama_kepala_sekolah || sch.kepala_sekolah || (principalFromGtk ? principalFromGtk.nama : '') || '').trim(),
            principalNip: String(sch.nip_kepala_sekolah || (principalFromGtk ? (principalFromGtk.nip || principalFromGtk.nuptk) : '') || '').trim()
        };

        const studentsByClass = { '1': [], '2': [], '3': [], '4': [], '5': [], '6': [] };
        pdRows.forEach(pd => {
            const name = String(pd.nama || '').trim();
            if (!name) return;
            // KELAS SISWA = keanggotaan rombel NYATA, bukan sekadar tingkat pendidikan.
            // Urutan: rombel terdaftar -> nama rombel -> tingkat pendidikan siswa. (revisi anti "salah rombel")
            const clsNum = extractDapodikClassNum(
                rombelClassMap[pd.rombongan_belajar_id],
                pd.nama_rombel,
                rombelNameMap[pd.rombongan_belajar_id],
                pd.tingkat_pendidikan_id,
                pd.tingkat_pendidikan_id_str
            );
            if (!clsNum || !studentsByClass[clsNum]) return;
            const jenisPendaftaran = String(pd.jenis_pendaftaran_id_str || '').trim();
            const isPindahan = /pindah/i.test(jenisPendaftaran) || String(pd.jenis_pendaftaran_id) === '2';
            const sekolahAsal = String(pd.sekolah_asal || '').trim();
            const asalJenis = isPindahan
                ? 'PINDAHAN'
                : (sekolahAsal ? (/tk|ra|paud|kb|kelompok bermain/i.test(sekolahAsal) ? 'TK' : 'PINDAHAN') : 'RUMAH');
            const parseParentJob = (rawStr, rawId) => {
                const j = String(rawStr || '').trim();
                if (String(rawId || '').trim() === '98' || /meninggal|alm/i.test(j)) return { pekerjaan: '-', status: 'Meninggal' };
                return { pekerjaan: j, status: 'Hidup' };
            };
            const ayahParsed = parseParentJob(pd.pekerjaan_ayah_id_str, pd.pekerjaan_ayah_id);
            const ibuParsed = parseParentJob(pd.pekerjaan_ibu_id_str, pd.pekerjaan_ibu_id);
            const phonePrimary = String(pd.nomor_telepon_seluler || pd.nomor_telepon_rumah || pd.no_hp || '').trim();
            const pdTglMasuk = formatDapodikDateToIndo(pd.tanggal_masuk_sekolah);
            const deriveThnMasuk = (rawD) => {
                const mIso = String(rawD || '').match(/^(\d{4})-(\d{2})/);
                const mId = String(rawD || '').match(/^\d{2}[\/\-](\d{2})[\/\-](\d{4})/);
                let y = 0, mo = 7;
                if (mIso) { y = Number(mIso[1]); mo = Number(mIso[2]); }
                else if (mId) { y = Number(mId[2]); mo = Number(mId[1]); }
                return y >= 1990 ? (mo >= 7 ? `${y}/${y + 1}` : `${y - 1}/${y}`) : '';
            };
            const firstWord = name.split(/\s+/)[0] || '';
            const nickName = firstWord ? firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase() : '';
            const defaultSchWilayah = [sch.desa_kelurahan ? `Desa ${sch.desa_kelurahan}` : '', sch.kecamatan || '', sch.kabupaten_kota || ''].filter(Boolean).join(', ');
            const pdWilayah = [pd.desa_kelurahan, pd.kecamatan, pd.kabupaten_kota].map(v => String(v || '').trim()).filter(Boolean).join(', ');

            studentsByClass[clsNum].push({
                name,
                gender: normalizeGenderVal(pd.jenis_kelamin),
                nis: String(pd.nipd || pd.nis || '').trim(),
                nisn: String(pd.nisn || '').trim(),
                birthPlace: String(pd.tempat_lahir || '').trim(),
                birthDate: formatDapodikDateToIndo(pd.tanggal_lahir),
                motherName: String(pd.nama_ibu || '').trim(),
                fatherName: String(pd.nama_ayah || '').trim(),
                heightCm: pd.tinggi_badan ? String(pd.tinggi_badan).trim() : '',
                weightKg: pd.berat_badan ? String(pd.berat_badan).trim() : '',
                rombelName: String(pd.nama_rombel || rombelNameMap[pd.rombongan_belajar_id] || `Kelas ${clsNum}`).trim(),
                dapodikExtra: {
                    noInduk: String(pd.nipd || pd.nis || '').trim(),
                    tahunMasuk: deriveThnMasuk(pd.tanggal_masuk_sekolah),
                    diterimaKelas: isPindahan ? `Kelas ${clsNum}` : 'Kelas 1',
                    diterimaTgl: pdTglMasuk,
                    jenisPendaftaran,
                    namaPanggilan: nickName,
                    nik: String(pd.nik || '').trim(),
                    noKk: String(pd.nomor_kk || pd.no_kk || '').trim(),
                    noRegAkta: String(pd.no_registrasi_akta_lahir || '').trim(),
                    agama: String(pd.agama_id_str || pd.agama || '').trim(),
                    anakKe: String(pd.anak_keberapa || '').trim(),
                    jumlahSaudara: String(pd.jumlah_saudara_kandung || '').trim(),
                    alamatJalan: [
                        pd.alamat_jalan,
                        pd.rt ? `RT ${String(pd.rt).padStart(3, '0')}` : '',
                        pd.rw ? `RW ${String(pd.rw).padStart(3, '0')}` : '',
                        pd.dusun ? `Dusun ${pd.dusun}` : ''
                    ].map(v => String(v || '').trim()).filter(Boolean).join(', '),
                    alamatWilayah: pdWilayah || defaultSchWilayah,
                    noHp: phonePrimary,
                    tinggalBersama: String(pd.jenis_tinggal_id_str || '').trim(),
                    jarakKm: String(pd.jarak_rumah_ke_sekolah_km || '').trim(),
                    transportasi: String(pd.alat_transportasi_id_str || '').trim(),
                    penerimaKip: String(pd.penerima_kip || '').trim(),
                    noKip: String(pd.nomor_kip || pd.nomor_kps || '').trim(),
                    kebutuhanKhusus: String(pd.kebutuhan_khusus || '').trim(),
                    tanggalMasuk: pdTglMasuk,
                    sekolahAsal,
                    asalJenis,
                    kurikulum: String(pd.kurikulum_id_str || '').trim(),
                    semesterId: String(pd.semester_id || '').trim(),
                    ayahNik: String(pd.nik_ayah || '').trim(),
                    ayahTtl: String(pd.tahun_lahir_ayah || '').trim(),
                    ayahPendidikan: String(pd.pendidikan_ayah_id_str || '').trim(),
                    ayahPekerjaan: ayahParsed.pekerjaan,
                    ayahPenghasilan: String(pd.penghasilan_ayah_id_str || '').trim(),
                    ayahStatus: ayahParsed.status,
                    ayahHp: phonePrimary,
                    ibuNik: String(pd.nik_ibu || '').trim(),
                    ibuTtl: String(pd.tahun_lahir_ibu || '').trim(),
                    ibuPendidikan: String(pd.pendidikan_ibu_id_str || '').trim(),
                    ibuPekerjaan: ibuParsed.pekerjaan,
                    ibuPenghasilan: String(pd.penghasilan_ibu_id_str || '').trim(),
                    ibuStatus: ibuParsed.status,
                    ibuHp: phonePrimary,
                    waliNama: String(pd.nama_wali || '').trim(),
                    waliNik: String(pd.nik_wali || '').trim(),
                    waliTtl: String(pd.tahun_lahir_wali || '').trim(),
                    waliPendidikan: String(pd.pendidikan_wali_id_str || '').trim(),
                    waliPekerjaan: String(pd.pekerjaan_wali_id_str || '').trim(),
                    waliPenghasilan: String(pd.penghasilan_wali_id_str || '').trim()
                }
            });
        });

        return {
            format: 'SIGURU_DAPODIK_V1',
            fetchedAt: new Date().toISOString(),
            npsn: school.npsn,
            school,
            teachers,
            studentsByClass
        };
    }

    function handleAdmDapoJsonFileSelect(event) {
        if (!ensureAdminOnlyDapodik()) return;
        const file = event?.target?.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            try {
                const json = JSON.parse(String(ev.target.result || '{}'));
                const normalized = normalizeRawDapodikApiToPayload(json);
                const totalStu = ['1', '2', '3', '4', '5', '6'].reduce((sum, c) => sum + (normalized.studentsByClass[c] || []).length, 0);
                if (!normalized.school?.name && normalized.teachers.length === 0 && totalStu === 0) {
                    setAdmDapoStatus('File JSON tidak berisi data Dapodik yang valid.', 'error');
                    return;
                }
                loadedAdmDapodikFilePayload = normalized;
                renderAdmDapoResultSummary(normalized);
                const selectedProc = document.getElementById('admDapoProcess')?.value || 'test';
                if (selectedProc === 'test') {
                    setAdmDapoStatus(`📁 File "${file.name}" terbaca (${normalized.teachers.length} guru, ${totalStu} siswa). Pilih jenis Proses di dropdown (mis. "Ambil Semua Data") lalu klik tombol hijau "Proses".`, 'info');
                } else {
                    applyAdminDapodikByMode(normalized, selectedProc);
                }
            } catch (err) {
                setAdmDapoStatus('Gagal membaca file JSON: ' + (err?.message || 'Format JSON tidak valid.'), 'error');
            }
        };
        reader.readAsText(file, 'UTF-8');
    }

    function handleAdmDapoPdFileSelect(event) {
        if (!ensureAdminOnlyDapodik()) return;
        const file = event?.target?.files?.[0];
        if (!file) return;
        if (typeof XLSX === 'undefined') {
            setAdmDapoStatus('Library pembaca Excel (SheetJS) belum siap. Coba muat ulang halaman.', 'error');
            return;
        }
        const reader = new FileReader();
        reader.onload = function(ev) {
            try {
                const rawRows = parseExcelRowsWithFlexibleHeader(ev.target.result, ['nama']);
                if (!rawRows || rawRows.length === 0) {
                    setAdmDapoStatus('File Excel/CSV tidak berisi baris peserta didik yang terbaca.', 'error');
                    return;
                }
                const sbc = { '1': [], '2': [], '3': [], '4': [], '5': [], '6': [] };
                let skipped = 0;
                const schMeta = {
                    kecamatan: adminData?.schoolMeta?.kecamatanHeader || '',
                    kabupatenKota: (adminData?.schoolMeta?.district || '').replace(/^PEMERINTAH\s+/i, '').trim(),
                    defaultAlamatWilayah: adminData?.schoolMeta?.defaultAlamatWilayah || ''
                };
                rawRows.forEach(r => {
                    const parsed = sanitizeDapodikPdExcelRow(r, schMeta);
                    if (!parsed.name && !parsed.nisn && !parsed.nis) return;
                    let clsNum = extractDapodikClassNum(parsed.rombelName);
                    if (!clsNum) {
                        const existingMatch = typeof findBiStudentForImportRow === 'function'
                            ? findBiStudentForImportRow(parsed.name, parsed.nisn, parsed.nis, '')
                            : null;
                        if (existingMatch && /^[1-6]$/.test(String(existingMatch.cls))) clsNum = String(existingMatch.cls);
                    }
                    if (!clsNum || !sbc[clsNum]) {
                        skipped++;
                        return;
                    }
                    sbc[clsNum].push({
                        name: parsed.name,
                        gender: parsed.gender,
                        nis: parsed.nis,
                        nisn: parsed.nisn,
                        birthPlace: parsed.birthPlace,
                        birthDate: parsed.birthDate,
                        fatherName: parsed.ayahNama,
                        motherName: parsed.ibuNama,
                        heightCm: parsed.heightCm,
                        weightKg: parsed.weightKg,
                        rombelName: parsed.rombelName || `Kelas ${clsNum}`,
                        dapodikExtra: parsed.dapodikExtra
                    });
                });

                const totalStu = ['1', '2', '3', '4', '5', '6'].reduce((sum, c) => sum + sbc[c].length, 0);
                if (totalStu === 0) {
                    setAdmDapoStatus('Tidak ditemukan siswa Kelas 1–6 pada file Excel/CSV tersebut. Pastikan kolom "Nama" dan "Rombel Saat Ini" terisi.', 'error');
                    return;
                }

                const payload = {
                    format: 'SIGURU_DAPODIK_V1',
                    fetchedAt: new Date().toISOString(),
                    npsn: adminData?.schoolMeta?.npsn || '',
                    school: {
                        name: teacherProfile?.schoolName || '',
                        npsn: adminData?.schoolMeta?.npsn || '',
                        principalName: teacherProfile?.principalName || ''
                    },
                    teachers: [],
                    studentsByClass: sbc,
                    summary: {
                        totalStudents: totalStu,
                        skippedStudents: skipped,
                        pdExportFile: file.name
                    }
                };
                payload.summary.bukuIndukCoverage = computePayloadBukuIndukCoverage(payload);
                loadedAdmDapodikFilePayload = payload;

                // Langsung terapkan dengan mode gabung aman (students_merge) agar 100% kolom Buku Induk langsung terisi
                const procSel = document.getElementById('admDapoProcess');
                const mode = (procSel && procSel.value === 'students_replace') ? 'students_replace' : 'students_merge';
                applyAdminDapodikByMode(payload, mode);
            } catch (err) {
                setAdmDapoStatus('Gagal membaca file Excel/CSV Dapodik: ' + (err?.message || 'Format tidak sesuai.'), 'error');
            }
        };
        reader.readAsArrayBuffer(file);
    }

    function applyAdminDapodikByMode(payload, processMode = 'test') {
        if (!ensureAdminOnlyDapodik()) return;
        if (!payload) return;
        renderAdmDapoResultSummary(payload);
        const sch = payload.school || {};
        const teachers = Array.isArray(payload.teachers) ? payload.teachers : [];
        const sbc = payload.studentsByClass || {};
        const totalStu = ['1', '2', '3', '4', '5', '6'].reduce((sum, c) => sum + (sbc[c] || []).length, 0);

        if (processMode === 'test') {
            setAdmDapoStatus(`✅ Koneksi & pembacaan Dapodik berhasil! Terdeteksi ${sch.name || 'Sekolah'} (NPSN: ${sch.npsn || '-'}), ${teachers.length} Guru/GTK, dan ${totalStu} Siswa Kelas 1–6.`, 'success');
            showToast('Tes Koneksi Dapodik berhasil!');
            return;
        }

        if (processMode === 'students_replace') {
            const okReplace = confirm(`Yakin ingin mengganti seluruh daftar siswa Kelas 1–6 dengan ${totalStu} siswa dari Dapodik? Nilai dan absensi yang sudah ada di siswa lama akan ter-reset.`);
            if (!okReplace) {
                setAdmDapoStatus('Proses ganti semua siswa dibatalkan oleh Admin.', 'info');
                return;
            }
        }

        const applySch = processMode === 'all' || processMode === 'school';
        const applyTch = processMode === 'all' || processMode === 'teachers';
        const applyStu = processMode === 'all' || processMode === 'students_merge' || processMode === 'students_replace';
        const stuMode = processMode === 'students_replace' ? 'replace' : 'merge';
        const summaryMsgs = [];

        if (applySch && sch) {
            if (sch.name) teacherProfile.schoolName = sch.name;
            if (sch.principalName) teacherProfile.principalName = sch.principalName;
            if (sch.principalNip) teacherProfile.principalNip = sch.principalNip;
            if (!adminData.schoolMeta) adminData.schoolMeta = {};
            if (sch.npsn) adminData.schoolMeta.npsn = sch.npsn;
            if (sch.district) adminData.schoolMeta.district = sch.district;
            if (sch.kecamatanHeader) adminData.schoolMeta.kecamatanHeader = sch.kecamatanHeader;
            if (sch.address) adminData.schoolMeta.address = sch.address;
            if (sch.postalCode) adminData.schoolMeta.postalCode = sch.postalCode;
            if (sch.phone) adminData.schoolMeta.phone = sch.phone;
            if (sch.email) adminData.schoolMeta.email = sch.email;
            if (sch.nss) adminData.schoolMeta.nss = sch.nss;
            if (sch.defaultAlamatWilayah) adminData.schoolMeta.defaultAlamatWilayah = sch.defaultAlamatWilayah;
            summaryMsgs.push('Profil Sekolah');
        }

        if (applyTch && teachers.length > 0) {
            let addedGuru = 0;
            let updatedGuru = 0;
            const normStr = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');

            teachers.forEach(gt => {
                const gtNip = normStr(gt.nip && gt.nip !== '-' ? gt.nip : gt.nuptk);
                const gtName = normStr(gt.name.split(',')[0]);
                const existing = teacherAccounts.find(a => {
                    const aNip = normStr(a.teacherNip && a.teacherNip !== '-' ? a.teacherNip : '');
                    if (gtNip && aNip && gtNip === aNip) return true;
                    return gtName && normStr(a.teacherName.split(',')[0]) === gtName;
                });

                if (existing) {
                    existing.teacherName = gt.name || existing.teacherName;
                    if (gt.nip && gt.nip !== '-') existing.teacherNip = gt.nip;
                    existing.empStatus = gt.empStatus || existing.empStatus;
                    existing.gender = gt.gender || existing.gender;
                    existing.birthPlace = gt.birthPlace || existing.birthPlace;
                    existing.birthDate = gt.birthDate || existing.birthDate;
                    existing.pangkatGol = gt.pangkatGol || existing.pangkatGol;
                    existing.jabatanFungsional = gt.jabatanFungsional || existing.jabatanFungsional;
                    existing.education = gt.education || existing.education;
                    if (gt.emailBelajarId) existing.emailBelajarId = gt.emailBelajarId;
                    if (gt.phoneWa) existing.phoneWa = gt.phoneWa;
                    if (existing.username !== 'admin' && existing.role !== 'ADMIN' && gt.role === 'GURU_KELAS' && gt.assignedClass) {
                        existing.role = 'GURU_KELAS';
                        existing.assignedClass = String(gt.assignedClass);
                        existing.teacherRoleLabel = `Guru Kelas ${gt.assignedClass} (Wali Kelas ${gt.assignedClass})`;
                    }
                    updatedGuru++;
                } else {
                    const rawBase = gt.name.split(',')[0].toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'guru';
                    let candidate = rawBase;
                    let suffix = 1;
                    while (teacherAccounts.some(a => a.username.toLowerCase() === candidate)) {
                        candidate = `${rawBase}${++suffix}`;
                    }
                    const roleVal = gt.role === 'ADMIN' ? 'GURU_MAPEL' : gt.role;
                    const assignedCls = roleVal === 'GURU_KELAS' ? String(gt.assignedClass || '1') : 'ALL';
                    teacherAccounts.push({
                        username: candidate,
                        password: '123',
                        role: roleVal,
                        assignedClass: assignedCls,
                        empStatus: gt.empStatus || 'Honorer',
                        extraTask: gt.extraTask || '-',
                        teacherRoleLabel: roleVal === 'GURU_KELAS' ? `Guru Kelas ${assignedCls} (Wali Kelas ${assignedCls})` : 'Guru Mapel (Kelas 1–6)',
                        shortSubject: gt.shortSubject || 'Guru Mapel',
                        subjectName: gt.shortSubject || 'Guru Mapel',
                        teacherName: gt.name,
                        teacherNip: gt.nip || '-',
                        pangkatGol: gt.pangkatGol || '-',
                        jabatanFungsional: gt.jabatanFungsional || 'Guru',
                        birthPlace: gt.birthPlace || '',
                        birthDate: gt.birthDate || '',
                        gender: gt.gender || 'L',
                        education: gt.education || '',
                        emailBelajarId: gt.emailBelajarId || '',
                        phoneWa: gt.phoneWa || ''
                    });
                    addedGuru++;
                }
            });
            saveTeacherAccounts();
            summaryMsgs.push(`${updatedGuru + addedGuru} Guru (+${addedGuru} baru)`);
        }

        if (applyStu && payload.studentsByClass) {
            let totalSyncedStu = 0;
            const normName = (v) => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();

            ['1', '2', '3', '4', '5', '6'].forEach(cls => {
                const incoming = Array.isArray(sbc[cls]) ? sbc[cls] : [];
                if (stuMode === 'replace') {
                    studentsByClass[cls] = [];
                    incoming.forEach((row, i) => {
                        const code = generateUniqueBarcode(cls, i + 1);
                        const stuObj = createEmptyStudentRecord(cls, code, row.name, row);
                        if (row.dapodikExtra && typeof mergeDapodikExtraIntoBukuInduk === 'function') {
                            mergeDapodikExtraIntoBukuInduk(stuObj, row.dapodikExtra, cls);
                        }
                        studentsByClass[cls].push(stuObj);
                        totalSyncedStu++;
                    });
                } else {
                    if (!Array.isArray(studentsByClass[cls])) studentsByClass[cls] = [];
                    incoming.forEach(row => {
                        const existing = studentsByClass[cls].find(s =>
                            (row.nisn && s.nisn && String(s.nisn).trim() === String(row.nisn).trim()) ||
                            (row.nis && s.nis && String(s.nis).trim() === String(row.nis).trim()) ||
                            normName(s.name) === normName(row.name)
                        );
                        if (existing) {
                            existing.name = row.name || existing.name;
                            if (row.gender) existing.gender = row.gender;
                            if (row.nis) existing.nis = row.nis;
                            if (row.nisn) existing.nisn = row.nisn;
                            if (row.birthPlace) existing.birthPlace = row.birthPlace;
                            if (row.birthDate) existing.birthDate = row.birthDate;
                            if (row.motherName) existing.motherName = row.motherName;
                            if (row.fatherName) existing.fatherName = row.fatherName;
                            if (row.heightCm) existing.heightCm = row.heightCm;
                            if (row.weightKg) existing.weightKg = row.weightKg;
                            if (row.dapodikExtra && typeof mergeDapodikExtraIntoBukuInduk === 'function') {
                                mergeDapodikExtraIntoBukuInduk(existing, row.dapodikExtra, cls);
                            }
                        } else {
                            const code = generateUniqueBarcode(cls, studentsByClass[cls].length + 1);
                            const stuObj = createEmptyStudentRecord(cls, code, row.name, row);
                            if (row.dapodikExtra && typeof mergeDapodikExtraIntoBukuInduk === 'function') {
                                mergeDapodikExtraIntoBukuInduk(stuObj, row.dapodikExtra, cls);
                            }
                            studentsByClass[cls].push(stuObj);
                        }
                        totalSyncedStu++;
                    });
                }
            });
            if (teacherProfile) teacherProfile._studentsCustomized = true;
            summaryMsgs.push(`${totalSyncedStu} Siswa`);
        }

        if (summaryMsgs.length === 0) {
            setAdmDapoStatus('Tidak ada data yang cocok pada proses ini.', 'error');
            return;
        }

        if (typeof addAdminActivityLog === 'function') {
            addAdminActivityLog(currentUser?.teacherName || 'Admin', `Ambil Data Dapodik (${processMode}): ${summaryMsgs.join(', ')}.`);
        }
        saveTeacherState(true);
        renderAll(true);
        setAdmDapoStatus(`✅ Berhasil menerapkan Data Dapodik (${summaryMsgs.join(' • ')}) dan tersinkron ke Google Drive Cloud!`, 'success');
        showToast(`✅ Data Dapodik diterapkan (${summaryMsgs.join(' • ')})!`);
    }

    async function runAdminDapodikProcess() {
        if (!currentUser || currentUser.role !== 'ADMIN') {
            showToast('Fitur Ambil Data Dapodik hanya untuk Admin Sekolah.');
            return;
        }

        const processMode = document.getElementById('admDapoProcess')?.value || 'test';
        if (loadedAdmDapodikFilePayload) {
            applyAdminDapodikByMode(loadedAdmDapodikFilePayload, processMode);
            return;
        }

        const baseUrl = String(document.getElementById('admDapoUrl')?.value || '').trim().replace(/\/+$/, '');
        const token = String(document.getElementById('admDapoToken')?.value || '').trim();
        const npsn = String(document.getElementById('admDapoNpsn')?.value || '').trim();
        const rememberCfg = Boolean(document.getElementById('admDapoRememberCfg')?.checked);
        const autoMergePd = document.getElementById('admDapoAutoMergePd') ? Boolean(document.getElementById('admDapoAutoMergePd').checked) : true;

        if (!baseUrl || !token || !npsn) {
            setAdmDapoStatus('URL Dapodik, Token / Key, dan NPSN wajib diisi terlebih dahulu.', 'error');
            return;
        }

        if (rememberCfg) {
            saveAdminDapodikCfg({ baseUrl, npsn, token });
        } else {
            saveAdminDapodikCfg({});
        }

        const isAppsScript = typeof google !== 'undefined' && Boolean(google.script && google.script.run);
        const isLocalDapodikUrl = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/i.test(baseUrl);

        const btn = document.getElementById('btnAdmDapoProcess');
        if (btn) btn.disabled = true;
        setAdmDapoStatus('Memeriksa jalur koneksi Dapodik...', 'info');

        try {
            let bridgeBase = activeDapodikBridgeBase;
            if (!bridgeBase) {
                bridgeBase = await probeLocalDapodikBridge(false);
            }

            // Prioritas 1: Tarik langsung via Jembatan Lokal Terpadu (1-Klik tanpa file/CMD terpisah)
            if (bridgeBase !== '' || (window.location.protocol.startsWith('http') && ['127.0.0.1', 'localhost'].includes(window.location.hostname) && String(window.location.port) === '5785')) {
                const targetApiBase = bridgeBase || '';
                setAdmDapoStatus(`Menarik data langsung dari Dapodik (${baseUrl}) melalui koneksi terpadu...`, 'info');
                const resp = await fetch(`${targetApiBase}/api/dapodik/fetch`, {
                    method: 'POST',
                    mode: 'cors',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        baseUrl,
                        npsn,
                        token,
                        mode: processMode,
                        rememberConfig: rememberCfg,
                        autoMergePd
                    })
                });
                const resJson = await resp.json();
                if (!resp.ok || !resJson || !resJson.ok || !resJson.payload) {
                    setAdmDapoStatus(resJson?.error || `Gagal menarik data Dapodik (HTTP ${resp.status}).`, 'error');
                    return;
                }
                applyAdminDapodikByMode(resJson.payload, processMode);
                return;
            }

            if (isAppsScript && isLocalDapodikUrl) {
                setAdmDapoStatus(`Alamat "${baseUrl}" adalah Dapodik lokal di PC Anda dan Jembatan Lokal SI-GURU belum aktif. Jalankan BUKA-SI-GURU.bat (atau TARIK-DAPODIK.bat) di komputer Dapodik, lalu klik kembali "Tarik & Terapkan Data" di sini — data akan langsung masuk otomatis tanpa unggah file manual!`, 'warn');
                return;
            }

            if (isAppsScript && typeof google.script.run.fetchDapodikFromServer !== 'function') {
                setAdmDapoStatus('Backend Google Apps Script (Code.gs) belum diperbarui atau Jembatan Lokal belum aktif. Jalankan BUKA-SI-GURU.bat atau gunakan opsi impor file manual di bawah.', 'warn');
                toggleAdmDapoFileFallback(true);
                return;
            }

            setAdmDapoStatus('Menghubungi Web Service Dapodik...', 'info');
            if (isAppsScript) {
                await new Promise((resolve) => {
                    google.script.run
                        .withSuccessHandler((res) => {
                            if (res && res.ok && res.raw) {
                                const payload = normalizeRawDapodikApiToPayload(res.raw, npsn);
                                applyAdminDapodikByMode(payload, processMode);
                            } else {
                                setAdmDapoStatus(res?.error || 'Gagal menarik data dari Dapodik.', 'error');
                                if (res?.isLocalAddress) toggleAdmDapoFileFallback(true);
                            }
                            resolve();
                        })
                        .withFailureHandler((err) => {
                            setAdmDapoStatus('Gagal menghubungi server Apps Script: ' + (err?.message || err), 'error');
                            resolve();
                        })
                        .fetchDapodikFromServer(baseUrl, npsn, token, processMode);
                });
            } else {
                const q = encodeURIComponent(npsn);
                const opts = { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } };
                const fetchJson = async (path) => {
                    const r = await fetch(`${baseUrl}${path}`, opts);
                    if (!r.ok) throw new Error(`HTTP ${r.status} pada ${path}`);
                    return r.json();
                };
                const raw = {};
                // PENTING: fetch SATU PER SATU (sekuensial). Web Service Dapodik lokal tidak stabil
                // menerima beberapa permintaan bersamaan dan kerap membalas halaman error HTML, bukan JSON.
                if (processMode === 'test') {
                    raw.sekolah = await fetchJson(`/WebService/getSekolah?npsn=${q}`);
                } else if (processMode === 'school') {
                    raw.sekolah = await fetchJson(`/WebService/getSekolah?npsn=${q}`);
                    raw.gtk = await fetchJson(`/WebService/getGtk?npsn=${q}`);
                } else if (processMode === 'teachers') {
                    raw.gtk = await fetchJson(`/WebService/getGtk?npsn=${q}`);
                    raw.rombel = await fetchJson(`/WebService/getRombonganBelajar?npsn=${q}`);
                } else if (processMode === 'students_merge' || processMode === 'students_replace') {
                    raw.rombel = await fetchJson(`/WebService/getRombonganBelajar?npsn=${q}`);
                    raw.pd = await fetchJson(`/WebService/getPesertaDidik?npsn=${q}`);
                } else {
                    raw.sekolah = await fetchJson(`/WebService/getSekolah?npsn=${q}`);
                    raw.gtk = await fetchJson(`/WebService/getGtk?npsn=${q}`);
                    raw.rombel = await fetchJson(`/WebService/getRombonganBelajar?npsn=${q}`);
                    raw.pd = await fetchJson(`/WebService/getPesertaDidik?npsn=${q}`);
                }
                const payload = normalizeRawDapodikApiToPayload(raw, npsn);
                applyAdminDapodikByMode(payload, processMode);
            }
        } catch (err) {
            setAdmDapoStatus('Koneksi langsung browser ke Dapodik diblokir/gagal (' + (err?.message || 'CORS / Lokal') + '). Buka aplikasi melalui BUKA-SI-GURU.bat agar penarikan berjalan langsung 1-klik dari tombol ini.', 'warn');
        } finally {
            if (btn) btn.disabled = false;
        }
    }

    function updateStudentName(cls, id, newName) {
        const list = studentsByClass[String(cls)] || [];
        const student = list.find(s => s.id === id);
        if (student && newName.trim()) {
            student.name = newName.trim();
            if (teacherProfile) teacherProfile._studentsCustomized = true;
            saveTeacherState(true);
            renderAll();
            showToast('Nama siswa diperbarui.');
        }
    }

    function deleteStudent(cls, id) {
        const list = studentsByClass[String(cls)] || [];
        const idx = list.findIndex(s => s.id === id);
        if (idx !== -1) {
            list.splice(idx, 1);
            if (teacherProfile) teacherProfile._studentsCustomized = true;
            saveTeacherState(true);
            renderAll();
            showToast('Data siswa dihapus & disimpan.');
        }
    }

    function clearStudentsByClass() {
        if (!confirm(`Kosongkan seluruh daftar nama siswa di Kelas ${activeClass}?`)) return;
        studentsByClass[activeClass] = [];
        if (teacherProfile) teacherProfile._studentsCustomized = true;
        saveTeacherState(true);
        renderAll();
        showToast(`Daftar siswa Kelas ${activeClass} dikosongkan permanen.`);
    }

    function clearAllClassesStudents() {
        const allowed = getAllowedClasses();
        const totalCount = allowed.reduce((sum, cKey) => sum + ((studentsByClass[cKey] || []).length), 0);
        if (totalCount === 0) {
            showToast('Semua kelas sudah dalam keadaan kosong.');
            return;
        }
        const scopeLabel = allowed.length > 1 ? `Semua Kelas (${allowed.join(', ')})` : `Kelas ${allowed[0]}`;
        if (!confirm(`PERHATIAN: Kosongkan seluruh data siswa (${totalCount} siswa) di ${scopeLabel}?\n\nTindakan ini akan menghapus semua daftar nama siswa pada kelas tersebut.`)) return;
        allowed.forEach(cKey => {
            studentsByClass[cKey] = [];
        });
        if (teacherProfile) teacherProfile._studentsCustomized = true;
        saveTeacherState(true);
        renderAll();
        showToast(`Seluruh data siswa di ${scopeLabel} (${totalCount} siswa) berhasil dikosongkan permanen.`);
    }

    function openBulkStudentModal() {
        document.getElementById('bulkClassSelect').value = activeClass;
        document.getElementById('bulkNamesTextarea').value = '';
        document.getElementById('bulkStudentModal').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeBulkStudentModal() {
        document.getElementById('bulkStudentModal').classList.add('hidden');
    }

    function saveBulkStudents(e) {
        e.preventDefault();
        const cls = String(document.getElementById('bulkClassSelect').value);
        const mode = document.getElementById('bulkModeSelect').value;
        const raw = document.getElementById('bulkNamesTextarea').value;

        const lines = raw.split(/\r?\n/).map(l => l.replace(/^\d+[\.\)\-\s]+/, '').trim()).filter(Boolean);
        if (lines.length === 0) return;

        if (mode === 'replace') {
            studentsByClass[cls] = [];
        }

        const startIdx = studentsByClass[cls].length;
        lines.forEach((name, i) => {
            const code = generateUniqueBarcode(cls, startIdx + i + 1);
            studentsByClass[cls].push(createEmptyStudentRecord(cls, code, name));
        });

        activeClass = cls;
        document.getElementById('globalClassSelect').value = activeClass;
        if (teacherProfile) teacherProfile._studentsCustomized = true;
        saveTeacherState(true);
        closeBulkStudentModal();
        renderAll();
        showToast(`${lines.length} Siswa & QR Code berhasil dibuat untuk Kelas ${cls} & disimpan permanen!`);
    }
