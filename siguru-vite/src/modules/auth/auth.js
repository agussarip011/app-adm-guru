    // =========================================================================
    // 2B. AUTENTIKASI: LOGIN, GURU KELAS / GURU MAPEL / ADMIN & RESET AKUN
    // =========================================================================
    const ACCOUNTS_KEY = 'siguru_accounts_v1';
    const ACCOUNTS_META_KEY = 'siguru_accounts_meta_v1';
    const SESSION_KEY = 'siguru_session_v1';
    const LOGIN_LOCK_KEY = 'siguru_login_lock_v1';
    const LAST_ROUTE_KEY = 'siguru_last_route_v1';
    let teacherAccounts = [];
    let _hadLocalAccountsOnBoot = false;
    let _accountsDirtyInSession = false;
    let _hydratedAccountsFromCloud = false;
    let currentUser = null;
    let _loginFailCount = 0;
    let _loginLockUntil = 0;
    let _loginCooldownTimer = null;

    function isTabAllowedForAccount(tabId, acc) {
        if (!tabId || !document.getElementById('tab-' + tabId)) return false;
        const isAdmin = acc && acc.role === 'ADMIN';
        if (isAdmin) {
            return String(tabId).startsWith('admin-') || tabId === 'klaper' || tabId === 'profil-guru';
        }
        return !String(tabId).startsWith('admin-');
    }

    function saveLastVisitedRoute(tabId, subView = 'overview') {
        if (!currentUser || !tabId) return;
        const payload = JSON.stringify({
            username: currentUser.username,
            tab: String(tabId),
            subView: tabId === 'dashboard' ? String(subView || 'overview') : 'overview',
            updatedAt: Date.now()
        });
        try { sessionStorage.setItem(LAST_ROUTE_KEY, payload); } catch (e) {}
        try {
            if (localStorage.getItem(SESSION_KEY) === currentUser.username) {
                localStorage.setItem(LAST_ROUTE_KEY, payload);
            }
        } catch (e) {}
    }

    function loadLastVisitedRouteForAccount(acc) {
        if (!acc) return null;
        let raw = null;
        try { raw = sessionStorage.getItem(LAST_ROUTE_KEY) || localStorage.getItem(LAST_ROUTE_KEY); } catch (e) {}
        if (!raw) return null;
        try {
            const parsed = JSON.parse(raw);
            if (!parsed || parsed.username !== acc.username) return null;
            if (!isTabAllowedForAccount(parsed.tab, acc)) return null;
            const sub = parsed.tab === 'dashboard' && ['overview', 'perangkat', 'datakelas'].includes(parsed.subView)
                ? parsed.subView
                : 'overview';
            return { tab: parsed.tab, subView: sub };
        } catch (e) {
            return null;
        }
    }

    function clearLastVisitedRoute() {
        try { sessionStorage.removeItem(LAST_ROUTE_KEY); } catch (e) {}
        try { localStorage.removeItem(LAST_ROUTE_KEY); } catch (e) {}
    }

    function showLoginInfo(msg) {
        const el = document.getElementById('loginInfoAlert');
        if (!el) return;
        if (!msg) {
            el.textContent = '';
            el.classList.add('hidden');
            return;
        }
        el.textContent = msg;
        el.classList.remove('hidden');
    }

    function clearLoginAlerts() {
        document.getElementById('loginErrorAlert')?.classList.add('hidden');
        showLoginInfo('');
    }

    function getLocalAccountsSavedAt() {
        try {
            const rawMeta = localStorage.getItem(ACCOUNTS_META_KEY);
            if (rawMeta) {
                const parsed = JSON.parse(rawMeta);
                if (parsed && parsed._savedAt) return Number(parsed._savedAt) || 0;
            }
        } catch (e) {}
        return 0;
    }

    function normalizeTeacherAccountsList(list) {
        const arr = Array.isArray(list) ? list : [];
        return arr.map(a => {
            const def = defaultTeacherAccounts.find(d => d.username === a.username);
            const defaultFase = a.role === 'GURU_MAPEL' ? 'Kelas 1–6 (Fase A, B, C)'
                : a.role === 'GURU_KELAS' ? `Kelas ${a.assignedClass} (${Number(a.assignedClass) <= 2 ? 'Fase A' : Number(a.assignedClass) <= 4 ? 'Fase B' : 'Fase C'})`
                : 'Semua Kelas & Fase (Admin)';
            return {
                ...a,
                empStatus: a.empStatus || (def ? def.empStatus : 'PNS'),
                extraTask: a.extraTask || (def ? def.extraTask : '-'),
                pangkatGol: a.pangkatGol || '-',
                jabatanFungsional: a.jabatanFungsional || (a.role === 'ADMIN' ? 'Kepala Sekolah' : a.role === 'GURU_KELAS' ? 'Guru Kelas' : 'Guru Mata Pelajaran'),
                birthPlace: a.birthPlace || '',
                birthDate: a.birthDate || '',
                gender: a.gender || 'L',
                education: a.education || '',
                faseKelas: a.faseKelas || defaultFase,
                workloadJp: a.workloadJp || '24',
                phoneWa: a.phoneWa || '',
                emailBelajarId: a.emailBelajarId || '',
                photoUrl: a.photoUrl || '',
                signatureUrl: a.signatureUrl || ''
            };
        });
    }

    function loadTeacherAccounts() {
        _hadLocalAccountsOnBoot = false;
        try {
            const raw = localStorage.getItem(ACCOUNTS_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.find(a => a.username === 'admin')) {
                    teacherAccounts = parsed;
                    _hadLocalAccountsOnBoot = true;
                } else {
                    teacherAccounts = JSON.parse(JSON.stringify(defaultTeacherAccounts));
                }
            } else {
                teacherAccounts = JSON.parse(JSON.stringify(defaultTeacherAccounts));
            }
        } catch (e) {
            teacherAccounts = JSON.parse(JSON.stringify(defaultTeacherAccounts));
        }
        teacherAccounts = normalizeTeacherAccountsList(teacherAccounts);
        // PENTING: Jangan pernah menimpa Google Drive Cloud saat boot awal (terutama setelah deploy baru ketika localStorage kosong)!
        // Biarkan hydrateFromAppsScriptCloudIfAvailable() & IndexedDB memuat daftar akun guru asli dari Cloud terlebih dahulu.
        if (_hadLocalAccountsOnBoot) {
            try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(teacherAccounts)); } catch (e) {}
        }
    }

    function saveTeacherAccounts(options = {}) {
        const skipCloud = Boolean(options && options.skipCloud);
        const savedAt = Number(options && options.savedAt) || Date.now();
        teacherAccounts = normalizeTeacherAccountsList(teacherAccounts);
        _hadLocalAccountsOnBoot = true;
        if (!skipCloud) _accountsDirtyInSession = true;

        const jsonAcc = JSON.stringify(teacherAccounts);
        try {
            localStorage.setItem(ACCOUNTS_KEY, jsonAcc);
            localStorage.setItem(ACCOUNTS_META_KEY, JSON.stringify({ _savedAt: savedAt }));
        } catch (e) {}
        try {
            if (typeof SiGuruIndexedDB !== 'undefined' && typeof SiGuruIndexedDB.setItem === 'function') {
                SiGuruIndexedDB.setItem(ACCOUNTS_KEY, { accounts: teacherAccounts, _savedAt: savedAt });
            }
        } catch (eIdb) {}
        if (!skipCloud && typeof google !== 'undefined' && google.script && google.script.run) {
            try { google.script.run.withFailureHandler(() => {}).saveTeacherAccountsToDrive(jsonAcc); } catch (e2) {}
        } else if (!skipCloud && typeof isCloudHttpBridgeConfigured === 'function' && isCloudHttpBridgeConfigured()) {
            try { callCloudHttpApi('saveAccounts', { data: jsonAcc }); } catch (e3) {}
        }
    }

    function getAllowedClasses() {
        if (currentUser && currentUser.role === 'GURU_KELAS') return [String(currentUser.assignedClass)];
        return ['1', '2', '3', '4', '5', '6'];
    }

    function isClassAllowed(cls) {
        return getAllowedClasses().includes(String(cls));
    }

    function toggleLoginPasswordVisibility() {
        const inp = document.getElementById('loginPasswordInput');
        const btn = document.getElementById('btnToggleShowPwd');
        if (inp.type === 'password') { inp.type = 'text'; btn.textContent = 'HIDE'; }
        else { inp.type = 'password'; btn.textContent = 'SHOW'; }
    }

    function showLoginError(msg) {
        const el = document.getElementById('loginErrorAlert');
        el.textContent = msg;
        el.classList.remove('hidden');
    }

    function startLoginCooldownTicker() {
        const btn = document.getElementById('btnAuthLoginSubmit');
        if (_loginCooldownTimer) clearInterval(_loginCooldownTimer);
        const tick = () => {
            const remMs = _loginLockUntil - Date.now();
            if (remMs <= 0) {
                clearInterval(_loginCooldownTimer);
                _loginCooldownTimer = null;
                _loginFailCount = 0;
                _loginLockUntil = 0;
                try { sessionStorage.removeItem(LOGIN_LOCK_KEY); } catch (e) {}
                if (btn) { btn.disabled = false; btn.classList.remove('opacity-60'); btn.textContent = 'Login'; }
                document.getElementById('loginErrorAlert')?.classList.add('hidden');
                return;
            }
            const sec = Math.ceil(remMs / 1000);
            if (btn) { btn.disabled = true; btn.classList.add('opacity-60'); btn.textContent = `Tunggu ${sec} detik...`; }
            showLoginError(`Terlalu banyak percobaan salah. Silakan tunggu ${sec} detik sebelum mencoba lagi.`);
        };
        tick();
        _loginCooldownTimer = setInterval(tick, 1000);
    }

    function handleAuthLoginSubmit(e) {
        e.preventDefault();
        try {
            const storedLock = Number(sessionStorage.getItem(LOGIN_LOCK_KEY) || 0);
            if (storedLock > _loginLockUntil) _loginLockUntil = storedLock;
        } catch (err) {}
        if (_loginLockUntil > Date.now()) {
            startLoginCooldownTicker();
            return;
        }

        if (!teacherAccounts.length) loadTeacherAccounts();
        const u = document.getElementById('loginUsernameInput').value.trim().toLowerCase();
        const p = document.getElementById('loginPasswordInput').value;
        const acc = teacherAccounts.find(a => a.username.toLowerCase() === u);

        if (!acc || acc.password !== p) {
            _loginFailCount++;
            if (_loginFailCount >= 5) {
                _loginLockUntil = Date.now() + 15000;
                try { sessionStorage.setItem(LOGIN_LOCK_KEY, String(_loginLockUntil)); } catch (err) {}
                startLoginCooldownTicker();
            } else {
                const errMsg = !acc
                    ? `User Name tidak ditemukan (${_loginFailCount}/5).`
                    : `Password salah (${_loginFailCount}/5). Silakan coba lagi.`;
                showLoginError(errMsg);
            }
            return;
        }

        _loginFailCount = 0;
        _loginLockUntil = 0;
        try { sessionStorage.removeItem(LOGIN_LOCK_KEY); } catch (err) {}
        const rememberMe = Boolean(document.getElementById('loginRememberMeCheckbox')?.checked);
        loginAsAccount(acc, rememberMe, { fromUserAction: true });
    }

    function quickLoginWithAccount(username) {
        if (!teacherAccounts.length) loadTeacherAccounts();
        const acc = teacherAccounts.find(a => a.username === username);
        if (!acc) return showLoginError(`Akun "${username}" belum tersedia. Admin dapat mereset akun default.`);

        // Pengamanan: HANYA isi username & kosongkan password (TIDAK PERNAH auto-login tanpa verifikasi!)
        const userInp = document.getElementById('loginUsernameInput');
        const passInp = document.getElementById('loginPasswordInput');
        if (userInp) userInp.value = acc.username;
        if (passInp) {
            passInp.value = '';
            passInp.focus();
        }
        document.getElementById('loginErrorAlert')?.classList.add('hidden');
        showLoginInfo(`Akun @${acc.username} (${acc.teacherName}) dipilih. Silakan masukkan password / PIN Anda.`);
    }

    function loginAsAccount(acc, rememberMe = true, opts = {}) {
        currentUser = acc;
        try {
            sessionStorage.setItem(SESSION_KEY, acc.username);
            if (rememberMe) localStorage.setItem(SESSION_KEY, acc.username);
            else localStorage.removeItem(SESSION_KEY);
        } catch (e) {}

        // Terapkan profil akun ke aplikasi
        teacherProfile.teacherName = acc.teacherName;
        teacherProfile.teacherNip = acc.teacherNip;
        teacherProfile.shortSubject = acc.role === 'ADMIN' ? (teacherProfile.shortSubject || 'PJOK') : acc.shortSubject;
        teacherProfile.subjectName = acc.role === 'ADMIN' ? (teacherProfile.subjectName || 'PJOK') : acc.subjectName;
        teacherProfile.teacherRole = acc.teacherRoleLabel;
        teacherProfile.photoUrl = acc.photoUrl || '';
        teacherProfile.signatureUrl = acc.signatureUrl || '';
        editingProfileUsername = acc.username;

        if (acc.role === 'GURU_KELAS') activeClass = String(acc.assignedClass);
        else if (!isClassAllowed(activeClass)) activeClass = '1';

        const homeTab = acc.role === 'ADMIN' ? 'admin-overview' : 'dashboard';
        let initialTab = homeTab;
        let initialSubView = 'overview';
        if (opts && opts.restoreLastRoute) {
            const hashRoute = typeof parseRouteFromHash === 'function' ? parseRouteFromHash(window.location.hash) : null;
            const candidate = (hashRoute && isTabAllowedForAccount(hashRoute.tab, acc))
                ? hashRoute
                : loadLastVisitedRouteForAccount(acc);
            if (candidate && isTabAllowedForAccount(candidate.tab, acc)) {
                initialTab = candidate.tab;
                initialSubView = candidate.subView || 'overview';
            }
        }
        const rawHashTab = String(window.location.hash || '').replace(/^#(?:tab=)?/i, '').trim();
        if (rawHashTab && ['absensi', 'nilai', 'siswa', 'dashboard', 'admin-dapodik'].includes(rawHashTab) && isTabAllowedForAccount(rawHashTab, acc)) {
            initialTab = rawHashTab;
        }

        clearLoginAlerts();
        document.getElementById('loginScreenOverlay').classList.add('hidden');
        applyRoleAccessUI();
        renderAll();
        initTeacherAiChat();
        switchTab(initialTab, { skipHistory: true });
        if (initialTab === 'dashboard' && initialSubView !== 'overview' && typeof switchV35DashboardSubView === 'function') {
            switchV35DashboardSubView(initialSubView, { skipHistory: true });
        }
        saveLastVisitedRoute(initialTab, initialSubView);
        if (typeof initAppHistoryForSession === 'function') {
            initAppHistoryForSession(initialTab, initialSubView, Boolean(opts && opts.fromUserAction));
        }
        showToast(`Selamat datang, ${acc.teacherName}! (${acc.teacherRoleLabel})`);
        if (acc.password === '123') {
            setTimeout(() => {
                if (currentUser && currentUser.password === '123') {
                    showToast('⚠️ Anda masih memakai password bawaan. Klik menu "Ganti Password" agar akun aman.');
                }
            }, 1300);
        }
    }

    function logoutToLoginScreen() {
        if (isCameraScanning) stopCameraScanner();
        currentUser = null;
        try {
            localStorage.removeItem(SESSION_KEY);
            sessionStorage.removeItem(SESSION_KEY);
        } catch (e) {}
        clearLastVisitedRoute();
        if (typeof resetAppNavHistoryOnLogout === 'function') resetAppNavHistoryOnLogout();
        document.getElementById('loginPasswordInput').value = '';
        clearLoginAlerts();
        document.getElementById('sidebarNavAdmin')?.classList.add('hidden');
        document.getElementById('nav-admin-dapodik')?.classList.add('hidden');
        document.querySelectorAll('.tab-section[id^="tab-admin-"]').forEach(sec => sec.classList.add('hidden'));
        if (typeof applyLoginBackgroundTheme === 'function') applyLoginBackgroundTheme();
        document.getElementById('loginScreenOverlay').classList.remove('hidden');
        toggleSignUpFormPanel(false);
    }

    function handleForgotPasswordInfo() {
        showLoginError('Lupa password? Minta Admin Sekolah login lalu klik "Reset Akun Guru" untuk mereset password akun Anda.');
    }

    function toggleSignUpFormPanel(show) {
        document.getElementById('loginRightInfoPanel').classList.toggle('hidden', show);
        document.getElementById('loginRightSignUpPanel').classList.toggle('hidden', !show);
        const leftCol = document.getElementById('loginLeftFormCol');
        if (leftCol) {
            if (show) {
                leftCol.classList.remove('flex');
                leftCol.classList.add('hidden', 'md:flex');
            } else {
                leftCol.classList.remove('hidden', 'md:flex');
                leftCol.classList.add('flex');
            }
        }
        if (show) toggleRegClassField();
    }

    function toggleRegClassField() {
        const role = document.getElementById('regRoleType').value;
        const box = document.getElementById('regAssignedClassBox');
        const subj = document.getElementById('regSubjectName');
        box.classList.toggle('hidden', role !== 'GURU_KELAS');
        if (role === 'GURU_KELAS') {
            subj.value = `Guru Kelas ${document.getElementById('regAssignedClass').value}`;
        } else if (subj.value.startsWith('Guru Kelas')) {
            subj.value = 'PJOK';
        }
    }

    function handleAuthSignUpSubmit(e) {
        e.preventDefault();
        const username = document.getElementById('regUsername').value.trim().toLowerCase().replace(/\s+/g, '');
        const password = document.getElementById('regPassword').value.trim();
        const teacherName = document.getElementById('regTeacherName').value.trim();
        const role = document.getElementById('regRoleType').value;
        const assignedClass = role === 'GURU_KELAS' ? document.getElementById('regAssignedClass').value : 'ALL';
        const subject = document.getElementById('regSubjectName').value.trim() || (role === 'GURU_KELAS' ? `Guru Kelas ${assignedClass}` : 'PJOK');

        if (!username || !teacherName) return;
        if (password.length < 4) {
            showToast('Password / PIN minimal 4 karakter.');
            return;
        }
        if (['123', '1234', '123456'].includes(password)) {
            showToast('Gunakan password / PIN yang lebih aman (jangan 123, 1234, atau 123456).');
            return;
        }
        if (teacherAccounts.find(a => a.username.toLowerCase() === username)) {
            showToast(`User Name "${username}" sudah dipakai. Gunakan nama lain.`);
            return;
        }
        if (role === 'GURU_KELAS' && teacherAccounts.find(a => a.role === 'GURU_KELAS' && String(a.assignedClass) === String(assignedClass))) {
            if (!confirm(`Kelas ${assignedClass} sudah memiliki Guru Kelas. Tetap tambahkan guru kelas baru untuk Kelas ${assignedClass}?`)) return;
        }

        const acc = {
            username,
            password,
            role,
            assignedClass,
            teacherRoleLabel: role === 'GURU_KELAS' ? `Guru Kelas ${assignedClass} (Wali Kelas ${assignedClass})` : 'Guru Mapel (Kelas 1–6)',
            shortSubject: subject,
            subjectName: subject,
            teacherName,
            teacherNip: '-'
        };
        teacherAccounts.push(acc);
        saveTeacherAccounts();
        e.target.reset();
        loginAsAccount(acc, true, { fromUserAction: true });
    }

    // ---------- MODAL KEAMANAN AKUN: UBAH PASSWORD / PIN MANDIRI ----------
    function setSecModalMsg(elId, msg, ok = true) {
        const el = document.getElementById(elId);
        if (!el) return;
        if (!msg) {
            el.textContent = '';
            el.classList.add('hidden');
            return;
        }
        el.textContent = msg;
        el.className = ok
            ? 'px-3 py-2 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200'
            : 'px-3 py-2 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200';
    }

    function openAccountSecurityModal() {
        if (!currentUser) return;
        const modal = document.getElementById('accountSecurityModal');
        if (!modal) return;
        const meta = document.getElementById('secModalAccountMeta');
        if (meta) meta.textContent = `@${currentUser.username} • ${currentUser.teacherName} (${currentUser.teacherRoleLabel})`;

        document.getElementById('secDefaultPwdWarning')?.classList.toggle('hidden', currentUser.password !== '123');
        ['secOldPassword', 'secNewPassword', 'secConfirmPassword'].forEach(id => {
            const inp = document.getElementById(id);
            if (inp) inp.value = '';
        });
        setSecModalMsg('secPwdMsg', '', true);

        modal.classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeAccountSecurityModal() {
        document.getElementById('accountSecurityModal')?.classList.add('hidden');
    }

    function handleChangeOwnPassword(e) {
        e.preventDefault();
        if (!currentUser) return;
        const oldPwd = document.getElementById('secOldPassword')?.value || '';
        const newPwd = (document.getElementById('secNewPassword')?.value || '').trim();
        const confPwd = (document.getElementById('secConfirmPassword')?.value || '').trim();

        if (oldPwd !== currentUser.password) {
            setSecModalMsg('secPwdMsg', 'Password saat ini tidak cocok.', false);
            return;
        }
        if (newPwd.length < 4) {
            setSecModalMsg('secPwdMsg', 'Password / PIN baru minimal 4 karakter.', false);
            return;
        }
        if (['123', '1234', '123456'].includes(newPwd)) {
            setSecModalMsg('secPwdMsg', 'Jangan gunakan kode terlalu mudah (123, 1234, 123456). Gunakan kombinasi lain.', false);
            return;
        }
        if (newPwd !== confPwd) {
            setSecModalMsg('secPwdMsg', 'Ulangi password baru tidak sama.', false);
            return;
        }

        const idx = teacherAccounts.findIndex(a => a.username === currentUser.username);
        if (idx !== -1) teacherAccounts[idx].password = newPwd;
        currentUser.password = newPwd;
        saveTeacherAccounts();
        if (typeof addAdminActivityLog === 'function' && currentUser.role === 'ADMIN') {
            addAdminActivityLog(currentUser.teacherName, `Memperbarui password akun @${currentUser.username}.`);
            saveTeacherState();
        }
        document.getElementById('secDefaultPwdWarning')?.classList.add('hidden');
        ['secOldPassword', 'secNewPassword', 'secConfirmPassword'].forEach(id => {
            const inp = document.getElementById(id);
            if (inp) inp.value = '';
        });
        setSecModalMsg('secPwdMsg', '✅ Password / PIN baru berhasil disimpan!', true);
        showToast('Password akun berhasil diperbarui!');
    }

    function applyRoleAccessUI() {
        if (!currentUser) return;
        const role = currentUser.role;
        const allowed = getAllowedClasses();

        // Kunci semua dropdown kelas sesuai hak akses
        const classSelectIds = ['globalClassSelect', 'siswaClassSelect', 'manualAbsKelas', 'qrDownloadClassSelect', 'dailyNilaiKelas', 'rekapNilaiKelasSelect', 'quickAddClass', 'bulkClassSelect', 'impExcelClassSelect', 'konClass'];
        classSelectIds.forEach(id => {
            const sel = document.getElementById(id);
            if (!sel) return;
            Array.from(sel.options).forEach(opt => {
                const ok = allowed.includes(String(opt.value));
                opt.disabled = !ok;
                opt.hidden = !ok;
            });
            sel.disabled = role === 'GURU_KELAS';
            sel.classList.toggle('opacity-80', role === 'GURU_KELAS');
        });

        // Opsi kelas jurnal & jadwal (value "Kelas X")
        ['jurClass', 'slotClass'].forEach(id => {
            const sel = document.getElementById(id);
            if (!sel) return;
            Array.from(sel.options).forEach(opt => {
                const m = String(opt.value).match(/^Kelas (\d)$/);
                if (m) { const ok = allowed.includes(m[1]); opt.disabled = !ok; opt.hidden = !ok; }
            });
        });

        // Label header & sidebar
        const pill = document.getElementById('headerAccountRolePill');
        const badge = document.getElementById('sidebarRoleBadge');
        const caption = document.getElementById('headerClassSelectCaption');
        const navSiswa = document.getElementById('navSiswaMenuLabel');
        if (role === 'ADMIN') {
            pill.textContent = 'ADMIN • Akses Penuh Kelas 1–6';
            pill.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300';
            badge.textContent = 'ADMIN SEKOLAH';
            badge.className = 'text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 inline-block';
            caption.textContent = 'Pilih Kelas';
            navSiswa.textContent = 'Data Siswa (Kls 1–6)';
        } else if (role === 'GURU_MAPEL') {
            pill.textContent = `Guru Mapel ${currentUser.shortSubject} • Kelas 1–6`;
            pill.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300';
            badge.textContent = 'GURU MAPEL (KELAS 1–6)';
            badge.className = 'text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 inline-block';
            caption.textContent = 'Pilih Kelas';
            navSiswa.textContent = 'Data Siswa (Kls 1–6)';
        } else {
            pill.textContent = `Guru Kelas ${currentUser.assignedClass} • Hanya Kelas ${currentUser.assignedClass}`;
            pill.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800 border border-blue-300';
            badge.textContent = `GURU KELAS ${currentUser.assignedClass} (1 KELAS)`;
            badge.className = 'text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 inline-block';
            caption.textContent = '🔒 Kelas Terkunci';
            navSiswa.textContent = `Data Siswa (Kelas ${currentUser.assignedClass})`;
        }

        // Navigasi khusus Admin vs Guru
        const isAdmin = role === 'ADMIN';
        document.getElementById('sidebarNavAdmin')?.classList.toggle('hidden', !isAdmin);
        document.getElementById('nav-admin-dapodik')?.classList.toggle('hidden', !isAdmin);
        if (!isAdmin) {
            document.querySelectorAll('.tab-section[id^="tab-admin-"]').forEach(sec => sec.classList.add('hidden'));
        }
        document.getElementById('sidebarNavTeacher')?.classList.toggle('hidden', isAdmin);
        document.getElementById('headerBtnAdminAccounts')?.classList.toggle('hidden', !isAdmin);
        document.getElementById('v35HeaderDualNav')?.classList.toggle('hidden', isAdmin);

        // Pengumuman Broadcast dari Admin di Dashboard Guru
        const bBanner = document.getElementById('teacherBroadcastBanner');
        const bText = document.getElementById('teacherBroadcastText');
        if (bBanner && bText) {
            const msg = (adminData?.broadcastMessage || '').trim();
            if (!isAdmin && msg) {
                bText.textContent = msg;
                bBanner.classList.remove('hidden');
            } else {
                bBanner.classList.add('hidden');
            }
        }

        // Label bar chart overview
        const lblRow = document.getElementById('verticalBarLabelsRow');
        if (lblRow) lblRow.innerHTML = allowed.map(c => `<span>Kelas ${c}</span>`).join('');
    }

    // ---------- PANEL ADMIN: KELOLA & RESET AKUN GURU ----------
    function openAdminAccountsModal() {
        if (!currentUser || currentUser.role !== 'ADMIN') {
            showToast('Menu ini hanya untuk Admin Sekolah.');
            return;
        }
        renderAdminAccountsTable();
        document.getElementById('adminAccountsModal').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeAdminAccountsModal() {
        document.getElementById('adminAccountsModal').classList.add('hidden');
    }

    function renderAdminAccountsTable() {
        const tbody = document.getElementById('adminAccountsTableBody');
        tbody.innerHTML = teacherAccounts.map((a, idx) => {
            const roleBadge = a.role === 'ADMIN'
                ? '<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">ADMIN</span>'
                : a.role === 'GURU_MAPEL'
                    ? '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">GURU MAPEL</span>'
                    : '<span class="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold text-[10px]">GURU KELAS</span>';
            const classCell = a.role === 'GURU_KELAS'
                ? `<select onchange="adminChangeAssignedClass(${idx}, this.value)" class="px-2 py-1 rounded-lg border border-slate-300 text-[11px] font-bold">
                        ${[1,2,3,4,5,6].map(c => `<option value="${c}" ${String(a.assignedClass) === String(c) ? 'selected' : ''}>Hanya Kelas ${c}</option>`).join('')}
                   </select>`
                : '<span class="font-bold text-emerald-700">Kelas 1–6</span>';
            const isAdminRow = a.username === 'admin';
            return `
                <tr class="hover:bg-slate-50">
                    <td class="py-2 px-3 font-mono font-bold text-slate-800">${a.username}</td>
                    <td class="py-2 px-3 font-semibold text-slate-800">${a.teacherName}<br><span class="text-[10px] text-slate-500">${a.shortSubject}</span></td>
                    <td class="py-2 px-3">${roleBadge}</td>
                    <td class="py-2 px-3 text-center">${classCell}</td>
                    <td class="py-2 px-3 text-center font-mono text-[11px] text-slate-600">${a.password === '123' ? '123 (default)' : '••••••'}</td>
                    <td class="py-2 px-3 text-center">
                        <div class="inline-flex items-center gap-1">
                            <button onclick="adminResetPassword(${idx})" class="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[10.5px] cursor-pointer">Reset Password</button>
                            ${isAdminRow ? '' : `<button onclick="adminDeleteAccount(${idx})" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[10.5px] cursor-pointer">Hapus</button>`}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function adminResetPassword(idx) {
        const a = teacherAccounts[idx];
        if (!a) return;
        if (!confirm(`Reset password akun "${a.username}" (${a.teacherName}) menjadi 123?`)) return;
        a.password = '123';
        saveTeacherAccounts();
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Mereset password akun @${a.username} (${a.teacherName}) menjadi 123.`);
        saveTeacherState();
        renderAdminAccountsTable();
        if (typeof renderAdminAll === 'function') renderAdminAll();
        showToast(`Password akun "${a.username}" berhasil direset ke 123.`);
    }

    function adminChangeAssignedClass(idx, cls) {
        const a = teacherAccounts[idx];
        if (!a || a.role !== 'GURU_KELAS') return;
        a.assignedClass = String(cls);
        a.teacherRoleLabel = `Guru Kelas ${cls} (Wali Kelas ${cls})`;
        if (a.shortSubject.startsWith('Guru Kelas')) {
            a.shortSubject = `Guru Kelas ${cls}`;
            a.subjectName = `Tematik / Mapel Guru Kelas ${cls}`;
        }
        saveTeacherAccounts();
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Mengubah penugasan @${a.username} ke Kelas ${cls}.`);
        saveTeacherState();
        renderAdminAccountsTable();
        if (typeof renderAdminAll === 'function') renderAdminAll();
        showToast(`Akun "${a.username}" sekarang hanya mengajar Kelas ${cls}.`);
    }

    function adminDeleteAccount(idx) {
        const a = teacherAccounts[idx];
        if (!a || a.username === 'admin') return;
        if (!confirm(`Hapus akun guru "${a.username}" (${a.teacherName})?`)) return;
        teacherAccounts.splice(idx, 1);
        saveTeacherAccounts();
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Menghapus akun guru @${a.username} (${a.teacherName}).`);
        saveTeacherState();
        renderAdminAccountsTable();
        if (typeof renderAdminAll === 'function') renderAdminAll();
        showToast(`Akun "${a.username}" dihapus.`);
    }

    function resetAllTeacherAccountsByAdmin() {
        if (!currentUser || currentUser.role !== 'ADMIN') return;
        if (!confirm('Reset SEMUA akun guru ke kondisi awal (admin, pjok, kelas1–kelas6 dengan password 123)? Akun tambahan akan dihapus.')) return;
        teacherAccounts = JSON.parse(JSON.stringify(defaultTeacherAccounts));
        saveTeacherAccounts();
        currentUser = teacherAccounts.find(a => a.username === 'admin');
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Mereset seluruh akun guru ke konfigurasi awal (password: 123).`);
        saveTeacherState();
        renderAdminAccountsTable();
        if (typeof renderAdminAll === 'function') renderAdminAll();
        showToast('Semua akun guru berhasil direset ke default (password: 123).');
    }
