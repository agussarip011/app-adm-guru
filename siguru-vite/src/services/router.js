    // =========================================================================
    // 3. NAVIGATION & HEADER CONTROLS
    // =========================================================================
    const tabHeadings = {
        dashboard: { main: 'BERANDA UTAMA', sub: 'Ringkasan Kinerja Mengajar, Kehadiran & Kelas Secara Cepat' },
        siswa: { main: 'DATA SISWA (KELAS 1–6)', sub: 'Daftar Nama Siswa, Jenis Kelamin & Kode Barcode Unik per Kelas' },
        klaper: { main: 'BUKU KLAPER SISWA (A–Z)', sub: 'Indeks Abjad A–Z, Kelahiran (Tempat & Tgl), Orang Tua (Ayah & Ibu), serta Riwayat Naik Kelas 1–6' },
        'buku-induk': { main: 'BUKU INDUK REGISTER PESERTA DIDIK', sub: 'Format Kurikulum Merdeka SD (3 Lembar Resmi F4/A4 • Auto-Isi Dapodik, Nilai, Foto 3×4 & Word)' },
        nilai: { main: 'DAFTAR NILAI & RAPOR', sub: 'Buku Nilai Harian, Praktik, STS, SAS & Deskripsi Rapor' },
        absensi: { main: 'ABSENSI QR & BARCODE SISWA', sub: 'Absensi Kehadiran Harian & Scan Kamera Barcode Terintegrasi' },
        kurikulum: { main: 'MODUL AJAR & ANALISIS CP (GEMINI AI)', sub: 'Generator Modul Ajar Deep Learning & Analisis CP → TP → ATP' },
        jadwal: { main: 'JADWAL MENGAJAR GURU', sub: 'Jadwal Pelajaran & Kegiatan Pembiasaan (Kelas 1–6)' },
        jurnal: { main: 'JURNAL MENGAJAR & KONSELING', sub: 'Jurnal Harian Mengajar & Bimbingan Konseling Siswa' },
        rapat: { main: 'RAPAT & NOTULEN GURU', sub: 'Dokumentasi Foto Kamera, Notulen Rapat & Ekspor Excel' },
        kalender: { main: 'KALENDER PENDIDIKAN', sub: 'Kalender Pendidikan, Hari Libur Nasional & Agenda Sekolah' },
        aichat: { main: 'ASISTEN CHAT GEMINI AI', sub: 'Asisten Cerdas Guru Mapel & Guru Kelas Didukung Google Gemini' },
        'profil-guru': { main: 'PROFIL & BIODATA GURU', sub: 'Identitas Kepegawaian, Penugasan Akademik, Satuan Pendidikan & Tanda Tangan Digital' },
        'admin-overview': { main: 'DASHBOARD ADMIN SEKOLAH', sub: 'Ringkasan Kepatuhan Administrasi Guru, Antrean Verifikasi & Statistik Real-Time' },
        'admin-master-school': { main: 'PROFIL SEKOLAH & KALDIK', sub: 'Master Data Identitas Sekolah, Kop Surat, Tahun Ajaran & Kalender Pendidikan' },
        'admin-master-guru': { main: 'DATA GURU & RESET AKUN', sub: 'Manajemen Akun Guru Mapel/Wali Kelas, Tugas Tambahan & Reset Password' },
        'admin-master-kelas': { main: 'ROMBEL, SISWA & BANK CP', sub: 'Pemetaan Kelas 1–6, Jumlah Siswa & Bank Capaian Pembelajaran Resmi' },
        'admin-verifikasi': { main: 'VERIFIKASI PERANGKAT AJAR', sub: 'Review Dokumen, Catatan Revisi & Persetujuan Digital (Approve + QR)' },
        'admin-kbm': { main: 'MONITORING KBM, NILAI & P5', sub: 'Rekap Jurnal Harian Guru, Kehadiran Siswa, Buku Nilai & Projek P5' },
        'admin-supervisi': { main: 'SUPERVISI AKADEMIK & PKG', sub: 'Penjadwalan Kunjungan Kelas, Telaah Modul & Penilaian Kinerja Guru' },
        'admin-laporan': { main: 'PUSAT TEMPLATE & LAPORAN', sub: 'Repositori Perangkat Tervalidasi, Ekspor Excel (CSV) & Bundel Guru (.doc)' },
        'admin-sistem': { main: 'PENGUMUMAN & SISTEM ADMIN', sub: 'Broadcast Pengingat ke Dashboard Guru, Hak Akses & Backup Database' },
        'admin-dapodik': { main: 'AMBIL DATA DAPODIK', sub: 'Sinkronisasi Web Service Dapodik (Profil Sekolah, Guru/GTK & Siswa Kelas 1–6)' }
    };

    let isSidebarPinned = false;
    let isSidebarHoverOpen = false;
    let sidebarHoverTimer = null;

    function applySidebarVisibilityState() {
        const sidebar = document.getElementById('sidebar');
        const backdrop = document.getElementById('sidebarBackdrop');
        const wrapper = document.getElementById('appLayoutWrapper');
        const hoverZone = document.getElementById('sidebarHoverEdgeZone');
        const hBtn = document.getElementById('btnHeaderHamburger');
        const inBtn = document.getElementById('btnSidebarToggleInside');
        const dualNav = document.getElementById('v35HeaderDualNav');
        if (!sidebar) return;

        const isDesktop = window.innerWidth >= 1024;
        const isOpen = isSidebarPinned || (isDesktop && isSidebarHoverOpen);

        if (isDesktop) {
            sidebar.classList.remove('-translate-x-full');
            sidebar.classList.toggle('sidebar-desktop-closed', !isOpen);
            if (backdrop) backdrop.classList.add('hidden');
            if (wrapper) {
                wrapper.classList.toggle('lg:gap-3', isOpen);
                wrapper.classList.toggle('lg:gap-0', !isOpen);
            }
            if (hoverZone) {
                hoverZone.classList.toggle('lg:hidden', isOpen);
                hoverZone.classList.toggle('lg:flex', !isOpen);
            }
        } else {
            sidebar.classList.remove('sidebar-desktop-closed');
            sidebar.classList.toggle('-translate-x-full', !isOpen);
            if (backdrop) backdrop.classList.toggle('hidden', !isOpen);
            if (wrapper) {
                wrapper.classList.remove('lg:gap-3');
            }
        }

        // Sesuai permintaan: Ketika tab sidebar di pinggir menutup (!isOpen), munculkan bar navigasi hijau (Dashboard | Perangkat Ajar | Data Kelas)
        if (dualNav) {
            const isAdminRole = currentUser && currentUser.role === 'ADMIN';
            const showGreenDualNav = !isAdminRole && !isOpen;
            dualNav.classList.toggle('hidden', !showGreenDualNav);
            dualNav.classList.toggle('flex', showGreenDualNav);
        }

        if (hBtn) {
            if (isSidebarPinned) {
                hBtn.className = 'p-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white border border-blue-600 transition cursor-pointer inline-flex items-center justify-center shadow-sm';
                hBtn.title = 'Dashboard terbuka & terkunci. Klik untuk menutup menu.';
            } else {
                hBtn.className = 'p-2.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 transition cursor-pointer inline-flex items-center justify-center shadow-2xs';
                hBtn.title = 'Klik untuk memunculkan Dashboard tanpa tertutup (klik lagi untuk menutup).';
            }
        }
        if (inBtn) {
            if (!isDesktop) {
                inBtn.innerHTML = `<i data-lucide="x" class="w-4 h-4 text-sky-300"></i>`;
                inBtn.title = 'Tutup menu';
            } else {
                inBtn.innerHTML = isSidebarPinned
                    ? `<i data-lucide="panel-left-close" class="w-4 h-4 text-sky-300"></i>`
                    : `<i data-lucide="menu" class="w-4 h-4"></i>`;
                inBtn.title = isSidebarPinned ? 'Klik untuk menutup menu' : 'Klik untuk mengunci menu tetap terbuka';
            }
        }
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function handleSidebarMouseEnter() {
        if (window.innerWidth < 1024) return;
        if (sidebarHoverTimer) {
            clearTimeout(sidebarHoverTimer);
            sidebarHoverTimer = null;
        }
        if (!isSidebarHoverOpen) {
            isSidebarHoverOpen = true;
            applySidebarVisibilityState();
        }
    }

    function handleSidebarMouseLeave() {
        if (window.innerWidth < 1024) return;
        if (isSidebarPinned) return;
        if (sidebarHoverTimer) clearTimeout(sidebarHoverTimer);
        sidebarHoverTimer = setTimeout(() => {
            isSidebarHoverOpen = false;
            applySidebarVisibilityState();
        }, 220);
    }

    function toggleSidebarByHamburgerClick() {
        if (sidebarHoverTimer) {
            clearTimeout(sidebarHoverTimer);
            sidebarHoverTimer = null;
        }
        const isDesktop = window.innerWidth >= 1024;
        if (isSidebarPinned) {
            isSidebarPinned = false;
            isSidebarHoverOpen = false;
            applySidebarVisibilityState();
            if (isDesktop) showToast('Menu Dashboard ditutup (arahkan kursor ke tepi kiri untuk memunculkan otomatis).');
        } else {
            isSidebarPinned = true;
            isSidebarHoverOpen = true;
            applySidebarVisibilityState();
            if (isDesktop) showToast('Menu Dashboard dibuka & dikunci tanpa tertutup (klik strip 3 lagi untuk menutup).');
        }
    }

    window.addEventListener('resize', () => {
        if (typeof applySidebarVisibilityState === 'function') applySidebarVisibilityState();
    });

    function triggerSheetEntranceAnimation(el, showTopBar = true) {
        if (el) {
            el.classList.remove('sheet-enter-active');
            void el.offsetWidth;
            el.classList.add('sheet-enter-active');
        }
        if (showTopBar) {
            const bar = document.getElementById('sheetTransitionBar');
            if (bar) {
                bar.classList.remove('is-running');
                void bar.offsetWidth;
                bar.classList.add('is-running');
            }
        }
    }

    // =========================================================================
    // 3B. ENGINE RIWAYAT NAVIGASI MOBILE & GOOGLE APPS SCRIPT (DUAL HISTORY)
    // =========================================================================
    let currentActiveTabId = 'dashboard';
    let navHistoryStack = [];
    let _historyGuardArmed = false;
    let _historyListenersBound = false;
    let _browserPushDepth = 0;
    let _lastHistoryPopTs = 0;
    let _lastExitBackPromptAt = 0;

    function hasGasHistoryApi() {
        return typeof google !== 'undefined' && google.script && google.script.history && typeof google.script.history.push === 'function';
    }

    function buildRouteHash(tab, subView = 'overview') {
        const t = encodeURIComponent(String(tab || 'dashboard'));
        if (tab === 'dashboard' && subView && subView !== 'overview') {
            return `tab=${t}&sub=${encodeURIComponent(String(subView))}`;
        }
        return `tab=${t}`;
    }

    function parseRouteFromHash(rawHash) {
        const clean = String(rawHash || '').replace(/^#/, '').trim();
        if (!clean) return null;
        try {
            const params = new URLSearchParams(clean);
            const tab = params.get('tab');
            if (!tab) return null;
            const sub = params.get('sub') || 'overview';
            return { tab, subView: tab === 'dashboard' ? sub : 'overview' };
        } catch (e) {
            return null;
        }
    }

    function replaceAppHistoryState(stateObj) {
        if (!stateObj) return;
        const hashStr = buildRouteHash(stateObj.tab, stateObj.subView);
        try {
            if (hasGasHistoryApi()) {
                google.script.history.replace(stateObj, null, hashStr);
            } else if (window.history && typeof window.history.replaceState === 'function') {
                window.history.replaceState(stateObj, '', '#' + hashStr);
            }
        } catch (e) {}
    }

    function pushAppHistoryState(stateObj) {
        if (!stateObj) return;
        const hashStr = buildRouteHash(stateObj.tab, stateObj.subView);
        try {
            if (hasGasHistoryApi()) {
                google.script.history.push(stateObj, null, hashStr);
            } else if (window.history && typeof window.history.pushState === 'function') {
                window.history.pushState(stateObj, '', '#' + hashStr);
            }
            _browserPushDepth++;
        } catch (e) {}
    }

    function getAppHomeTab() {
        return (currentUser && currentUser.role === 'ADMIN') ? 'admin-overview' : 'dashboard';
    }

    function isAtAppHomeRoute() {
        const homeTab = getAppHomeTab();
        if (currentActiveTabId !== homeTab) return false;
        if (homeTab === 'dashboard' && typeof activeV35SubView !== 'undefined' && activeV35SubView !== 'overview') {
            return false;
        }
        return true;
    }

    function armExitGuardOnGesture() {
        if (!currentUser || _historyGuardArmed) return;
        _historyGuardArmed = true;
        const homeTab = getAppHomeTab();
        const curSub = currentActiveTabId === 'dashboard' && typeof activeV35SubView !== 'undefined' ? activeV35SubView : 'overview';
        replaceAppHistoryState({ _sentinel: true, tab: homeTab, subView: 'overview' });
        pushAppHistoryState({ tab: currentActiveTabId || homeTab, subView: curSub });
    }

    function bindAppHistoryListenersOnce() {
        if (_historyListenersBound) return;
        _historyListenersBound = true;
        document.addEventListener('pointerdown', armExitGuardOnGesture, { capture: true, passive: true });
        document.addEventListener('keydown', armExitGuardOnGesture, { capture: true, passive: true });
        if (hasGasHistoryApi() && typeof google.script.history.setChangeHandler === 'function') {
            google.script.history.setChangeHandler((e) => {
                handleAppHistoryNavigation(e ? e.state : null, e && e.location ? e.location.hash : '');
            });
        } else {
            window.addEventListener('popstate', (e) => {
                handleAppHistoryNavigation(e ? e.state : null, window.location.hash || '');
            });
        }
    }

    function updateHeaderBackButtonUI() {
        const btn = document.getElementById('btnHeaderBackNav');
        if (!btn) return;
        const showBack = Boolean(currentUser) && (navHistoryStack.length > 1 || !isAtAppHomeRoute());
        btn.classList.toggle('hidden', !showBack);
    }

    function initAppHistoryForSession(initialTab, initialSubView = 'overview', hasUserActivation = false) {
        bindAppHistoryListenersOnce();
        const homeTab = getAppHomeTab();
        const normSub = initialTab === 'dashboard' ? (initialSubView || 'overview') : 'overview';
        if (initialTab !== homeTab || normSub !== 'overview') {
            navHistoryStack = [
                { tab: homeTab, subView: 'overview' },
                { tab: initialTab, subView: normSub }
            ];
        } else {
            navHistoryStack = [{ tab: homeTab, subView: 'overview' }];
        }
        _browserPushDepth = 0;
        _lastExitBackPromptAt = 0;

        replaceAppHistoryState({ _sentinel: true, tab: homeTab, subView: 'overview' });
        if (hasUserActivation) {
            _historyGuardArmed = true;
            pushAppHistoryState({ tab: initialTab, subView: normSub });
        } else {
            _historyGuardArmed = false;
        }
        updateHeaderBackButtonUI();
    }

    function resetAppNavHistoryOnLogout() {
        navHistoryStack = [];
        _historyGuardArmed = false;
        _browserPushDepth = 0;
        _lastExitBackPromptAt = 0;
        updateHeaderBackButtonUI();
    }

    function recordAppNavPush(tabId, subView = 'overview') {
        if (!currentUser || !tabId) return;
        const normSub = tabId === 'dashboard' ? (subView || 'overview') : 'overview';
        const top = navHistoryStack[navHistoryStack.length - 1];
        if (top && top.tab === tabId && top.subView === normSub) {
            saveLastVisitedRoute(tabId, normSub);
            updateHeaderBackButtonUI();
            return;
        }
        if (!_historyGuardArmed) {
            const homeTab = getAppHomeTab();
            _historyGuardArmed = true;
            replaceAppHistoryState({ _sentinel: true, tab: homeTab, subView: 'overview' });
            if (navHistoryStack.length === 0) {
                navHistoryStack.push({ tab: homeTab, subView: 'overview' });
            }
            pushAppHistoryState(navHistoryStack[navHistoryStack.length - 1]);
        }
        navHistoryStack.push({ tab: tabId, subView: normSub });
        if (navHistoryStack.length > 30) navHistoryStack.shift();
        pushAppHistoryState({ tab: tabId, subView: normSub });
        saveLastVisitedRoute(tabId, normSub);
        updateHeaderBackButtonUI();
    }

    function closeTopmostOverlayIfOpen() {
        if (window.innerWidth < 1024 && isSidebarPinned) {
            isSidebarPinned = false;
            isSidebarHoverOpen = false;
            applySidebarVisibilityState();
            return true;
        }
        const semPop = document.getElementById('headerSemesterPopoverMenu');
        if (semPop && !semPop.classList.contains('hidden')) {
            if (typeof closeHeaderSemesterDropdown === 'function') closeHeaderSemesterDropdown();
            else semPop.classList.add('hidden');
            return true;
        }
        const openModals = Array.from(document.querySelectorAll('.app-sheet-modal:not(.hidden)'));
        if (openModals.length > 0) {
            const topModal = openModals[openModals.length - 1];
            topModal.classList.add('hidden');
            if (typeof isCameraScanning !== 'undefined' && isCameraScanning && typeof stopCameraScanner === 'function') {
                stopCameraScanner();
            }
            return true;
        }
        return false;
    }

    function applyRouteWithoutPush(tabId, subView = 'overview') {
        const normSub = tabId === 'dashboard' ? (subView || 'overview') : 'overview';
        switchTab(tabId, { fromHistory: true });
        if (tabId === 'dashboard' && typeof switchV35DashboardSubView === 'function') {
            switchV35DashboardSubView(normSub, { fromHistory: true });
        }
    }

    function handleAppHistoryNavigation(state, rawHash = '') {
        _lastHistoryPopTs = Date.now();
        _browserPushDepth = Math.max(0, _browserPushDepth - 1);

        if (!currentUser) {
            const signUpPanel = document.getElementById('loginRightSignUpPanel');
            if (signUpPanel && !signUpPanel.classList.contains('hidden') && typeof toggleSignUpFormPanel === 'function') {
                toggleSignUpFormPanel(false);
            }
            return;
        }

        const curSub = currentActiveTabId === 'dashboard' && typeof activeV35SubView !== 'undefined' ? activeV35SubView : 'overview';
        if (closeTopmostOverlayIfOpen()) {
            pushAppHistoryState({ tab: currentActiveTabId, subView: curSub });
            return;
        }

        const homeTab = getAppHomeTab();
        if (state && state._sentinel) {
            if (!isAtAppHomeRoute()) {
                navHistoryStack = [{ tab: homeTab, subView: 'overview' }];
                applyRouteWithoutPush(homeTab, 'overview');
                pushAppHistoryState({ tab: homeTab, subView: 'overview' });
                saveLastVisitedRoute(homeTab, 'overview');
                updateHeaderBackButtonUI();
                return;
            }
            if (Date.now() - _lastExitBackPromptAt < 2500) {
                return;
            }
            _lastExitBackPromptAt = Date.now();
            showToast('Tekan Kembali sekali lagi untuk keluar dari aplikasi');
            pushAppHistoryState({ tab: homeTab, subView: 'overview' });
            return;
        }

        const parsed = (state && state.tab)
            ? { tab: state.tab, subView: state.subView || 'overview' }
            : parseRouteFromHash(rawHash);

        let targetTab = (parsed && isTabAllowedForAccount(parsed.tab, currentUser)) ? parsed.tab : homeTab;
        let targetSubView = (targetTab === 'dashboard' && parsed && ['overview', 'perangkat', 'datakelas'].includes(parsed.subView))
            ? parsed.subView
            : 'overview';

        if (navHistoryStack.length > 1) {
            const prevIdx = navHistoryStack.length - 2;
            const prevItem = navHistoryStack[prevIdx];
            if (prevItem && prevItem.tab === targetTab && prevItem.subView === targetSubView) {
                navHistoryStack.pop();
            } else {
                navHistoryStack = [{ tab: targetTab, subView: targetSubView }];
            }
        } else {
            navHistoryStack = [{ tab: targetTab, subView: targetSubView }];
        }

        applyRouteWithoutPush(targetTab, targetSubView);
        saveLastVisitedRoute(targetTab, targetSubView);
        updateHeaderBackButtonUI();
    }

    function performFallbackLocalBack() {
        if (!currentUser) return;
        const homeTab = getAppHomeTab();
        if (navHistoryStack.length > 1) {
            navHistoryStack.pop();
            const prev = navHistoryStack[navHistoryStack.length - 1] || { tab: homeTab, subView: 'overview' };
            applyRouteWithoutPush(prev.tab, prev.subView);
            saveLastVisitedRoute(prev.tab, prev.subView);
            replaceAppHistoryState({ tab: prev.tab, subView: prev.subView });
            updateHeaderBackButtonUI();
            return;
        }
        if (!isAtAppHomeRoute()) {
            navHistoryStack = [{ tab: homeTab, subView: 'overview' }];
            applyRouteWithoutPush(homeTab, 'overview');
            saveLastVisitedRoute(homeTab, 'overview');
            replaceAppHistoryState({ tab: homeTab, subView: 'overview' });
            updateHeaderBackButtonUI();
        }
    }

    function navigateAppBack() {
        if (closeTopmostOverlayIfOpen()) return;
        if (!currentUser) return;
        if (_browserPushDepth > 1 && window.history && typeof window.history.back === 'function') {
            const beforeTs = _lastHistoryPopTs;
            window.history.back();
            setTimeout(() => {
                if (_lastHistoryPopTs === beforeTs) performFallbackLocalBack();
            }, 200);
            return;
        }
        performFallbackLocalBack();
    }

    function switchTab(tabId, opts = {}) {
        if (String(tabId).startsWith('admin-') && (!currentUser || currentUser.role !== 'ADMIN')) {
            showToast('Menu ini khusus untuk Admin Sekolah.');
            tabId = 'dashboard';
        }
        currentActiveTabId = tabId;
        if (tabId !== 'absensi' && isCameraScanning) {
            stopCameraScanner();
        }
        document.querySelectorAll('.tab-section').forEach(sec => sec.classList.add('hidden'));
        const target = document.getElementById('tab-' + tabId);
        if (target) {
            target.classList.remove('hidden');
            triggerSheetEntranceAnimation(target, true);
        }

        // Anti-Lag: Render tab yang baru dibuka jika sebelumnya ditandai dirty
        if (_dirtyTabRenderFlags.has(tabId)) {
            _dirtyTabRenderFlags.delete(tabId);
            renderSpecificTabById(tabId);
        }

        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.className = 'nav-btn w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/5 transition cursor-pointer text-left';
        });
        const activeBtn = document.getElementById('nav-' + tabId);
        if (activeBtn) {
            activeBtn.classList.add('nav-pill-active');
        }
        const activeAdminBtn = document.getElementById('nav-admin-' + tabId);
        if (activeAdminBtn) {
            activeAdminBtn.classList.add('nav-pill-active');
        }

        const h = tabHeadings[tabId] || tabHeadings.dashboard;
        document.getElementById('pageMainHeading').textContent = h.main;
        document.getElementById('pageSubHeading').textContent = h.sub;

        if (window.innerWidth < 1024) {
            isSidebarPinned = false;
            isSidebarHoverOpen = false;
        }
        const mainScroll = document.getElementById('mainScrollArea');
        if (mainScroll) mainScroll.scrollTop = 0;
        applySidebarVisibilityState();

        if (!opts || (!opts.fromHistory && !opts.skipHistory)) {
            const curSub = (tabId === 'dashboard' && typeof activeV35SubView !== 'undefined') ? activeV35SubView : 'overview';
            recordAppNavPush(tabId, curSub);
        } else {
            updateHeaderBackButtonUI();
        }

        if (typeof lucide !== 'undefined') lucide.createIcons();
        if (tabId === 'admin-sistem') {
            if (typeof renderAdminLoginBgSettings === 'function') renderAdminLoginBgSettings();
            if (typeof renderAdminMobileCloudSyncCard === 'function') renderAdminMobileCloudSyncCard();
        }
    }

    function toggleSidebar() {
        toggleSidebarByHamburgerClick();
    }

    function syncAllClassDropdowns() {
        const ids = ['globalClassSelect', 'siswaClassSelect', 'manualAbsKelas', 'qrDownloadClassSelect', 'dailyNilaiKelas', 'rekapNilaiKelasSelect', 'quickAddClass', 'impExcelClassSelect'];
        ids.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = activeClass;
        });
    }

    function handleGlobalClassChange(val) {
        if (!isClassAllowed(val)) {
            syncAllClassDropdowns();
            showToast(`Akses dibatasi: Akun Anda hanya mengajar Kelas ${activeClass}.`);
            return;
        }
        activeClass = String(val);
        syncAllClassDropdowns();
        renderAll();
        showToast(`Kelas aktif berpindah ke Kelas ${activeClass}`);
    }

    function setActiveClass(cls, targetTab = null) {
        if (!isClassAllowed(cls)) {
            syncAllClassDropdowns();
            showToast(`Akses dibatasi: Akun Anda hanya mengajar Kelas ${activeClass}.`);
            return;
        }
        activeClass = String(cls);
        syncAllClassDropdowns();
        renderAll();
        if (targetTab) switchTab(targetTab);
    }

    function getActiveSemesterCode() {
        const acad = String(teacherProfile?.academicYear || '');
        if (teacherProfile?.activeSemester === '2' || acad.toLowerCase().includes('semester 2') || acad.toLowerCase().includes('genap')) {
            return '2';
        }
        return '1';
    }

    function getActiveYearPair() {
        const m = String(teacherProfile?.academicYear || '').match(/(20\d{2}\/20\d{2})/);
        return m ? m[1] : (document.getElementById('headerYearSelect')?.value || '2026/2027');
    }

    function toggleHeaderSemesterDropdown(e) {
        if (e) e.stopPropagation();
        const pop = document.getElementById('headerSemesterPopoverMenu');
        if (!pop) return;
        const willOpen = pop.classList.contains('hidden');
        pop.classList.toggle('hidden', !willOpen);
        if (willOpen) {
            syncHeaderAcademicSemesterUI();
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
    }

    function closeHeaderSemesterDropdown() {
        document.getElementById('headerSemesterPopoverMenu')?.classList.add('hidden');
    }

    document.addEventListener('click', (ev) => {
        const wrap = document.getElementById('headerAcademicSemesterWrap');
        if (wrap && !wrap.contains(ev.target)) {
            closeHeaderSemesterDropdown();
        }
    });

    function swapStudentScoresForSemester(fromSem, toSem) {
        const scoreFields = ['tp1', 'tp2', 'tp3', 'tp4', 'praktik', 'sts', 'sas', 'desc'];
        for (let c = 1; c <= 6; c++) {
            const list = studentsByClass[String(c)] || [];
            list.forEach(s => {
                if (!s.semesterScores || typeof s.semesterScores !== 'object') {
                    s.semesterScores = {};
                }
                if (fromSem) {
                    const snap = {};
                    scoreFields.forEach(f => { snap[f] = s[f] ?? (f === 'desc' ? '' : null); });
                    s.semesterScores[String(fromSem)] = snap;
                }
                const targetSnap = s.semesterScores[String(toSem)];
                if (targetSnap) {
                    scoreFields.forEach(f => { s[f] = targetSnap[f] ?? (f === 'desc' ? '' : null); });
                } else {
                    scoreFields.forEach(f => { s[f] = (f === 'desc' ? '' : null); });
                }
            });
        }
    }

    function selectActiveSemesterMode(semCode = '1') {
        const prevSem = getActiveSemesterCode();
        const targetSem = String(semCode) === '2' ? '2' : '1';
        const yr = document.getElementById('headerYearSelect')?.value || getActiveYearPair();
        const termText = targetSem === '2' ? 'Semester 2 (Genap)' : 'Semester 1 (Ganjil)';

        if (prevSem !== targetSem) {
            swapStudentScoresForSemester(prevSem, targetSem);
        }

        teacherProfile.activeSemester = targetSem;
        teacherProfile.academicYear = `${yr} • ${termText}`;
        const termSel = document.getElementById('headerTermSelect');
        if (termSel) termSel.value = termText;

        saveTeacherState();
        closeHeaderSemesterDropdown();
        renderAll();
        showToast(`Menampilkan Data ${termText} — Tahun Ajaran ${yr}!`);
    }

    function syncHeaderAcademicSemesterUI() {
        const yr = getActiveYearPair();
        const sem = getActiveSemesterCode();
        const termShort = sem === '2' ? 'Semester 2 (Genap)' : 'Semester 1 (Ganjil)';

        const yrSel = document.getElementById('headerYearSelect');
        if (yrSel && Array.from(yrSel.options).some(o => o.value === yr)) {
            yrSel.value = yr;
        }
        const termSel = document.getElementById('headerTermSelect');
        if (termSel) termSel.value = termShort;

        const lbl = document.getElementById('headerActiveYearSemText');
        if (lbl) lbl.textContent = `${yr} • ${termShort}`;

        const btn1 = document.getElementById('btnHeaderSemOption1');
        const btn2 = document.getElementById('btnHeaderSemOption2');
        const b1 = document.getElementById('badgeSem1Active');
        const b2 = document.getElementById('badgeSem2Active');
        if (btn1 && btn2 && b1 && b2) {
            if (sem === '1') {
                btn1.className = 'w-full p-2.5 rounded-xl border-2 border-blue-600 bg-blue-50/70 text-left flex items-center justify-between transition cursor-pointer';
                b1.className = 'px-2 py-0.5 rounded-full text-[9.5px] font-black bg-blue-600 text-white';
                b1.textContent = 'Aktif';
                btn2.className = 'w-full p-2.5 rounded-xl border border-slate-200 hover:border-emerald-300 bg-white hover:bg-emerald-50/40 text-left flex items-center justify-between transition cursor-pointer';
                b2.className = 'px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-slate-100 text-slate-500';
                b2.textContent = 'Pilih';
            } else {
                btn2.className = 'w-full p-2.5 rounded-xl border-2 border-emerald-600 bg-emerald-50/70 text-left flex items-center justify-between transition cursor-pointer';
                b2.className = 'px-2 py-0.5 rounded-full text-[9.5px] font-black bg-emerald-600 text-white';
                b2.textContent = 'Aktif';
                btn1.className = 'w-full p-2.5 rounded-xl border border-slate-200 hover:border-blue-300 bg-white hover:bg-blue-50/40 text-left flex items-center justify-between transition cursor-pointer';
                b1.className = 'px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-slate-100 text-slate-500';
                b1.textContent = 'Pilih';
            }
        }
    }

    function updateAcademicMeta() {
        const yr = document.getElementById('headerYearSelect')?.value || '2026/2027';
        const sem = getActiveSemesterCode();
        const term = sem === '2' ? 'Semester 2 (Genap)' : 'Semester 1 (Ganjil)';
        teacherProfile.academicYear = `${yr} • ${term}`;
        saveTeacherState();
        renderAll();
        showToast(`Tahun Ajaran diperbarui ke ${teacherProfile.academicYear}`);
    }
