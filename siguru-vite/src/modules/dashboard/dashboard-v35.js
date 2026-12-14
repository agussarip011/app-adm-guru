    // =========================================================================
    // 4B. DASHBOARD V35 INTERACTIVE ENGINE (COUNTER, BENTO GRID, DUAL NAV TABS)
    // =========================================================================
    let activeV35SubView = 'overview';
    let activeV35PerangkatFase = 'ALL';
    let activeV35BarChartMode = 'CP';
    let lastV35CpRealSubtitle = 'Realisasi materi & asesmen formatif per bulan';
    const v35AnimatedCache = {};

    function animateV35Counter(elId, targetNumber, suffix = '', duration = 680) {
        const el = document.getElementById(elId);
        if (!el) return;
        const cleanTarget = Math.round(Number(targetNumber) || 0);
        const cacheKey = `${elId}:${cleanTarget}:${suffix}`;
        if (v35AnimatedCache[elId] === cacheKey) {
            el.textContent = `${cleanTarget}${suffix}`;
            return;
        }
        v35AnimatedCache[elId] = cacheKey;

        const startTime = performance.now();
        const step = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(1, elapsed / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            const currentVal = Math.round(cleanTarget * eased);
            el.textContent = `${currentVal}${suffix}`;
            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                el.textContent = `${cleanTarget}${suffix}`;
            }
        };
        requestAnimationFrame(step);
    }

    function getFriendlyV35TeacherTitle() {
        const rawName = String(currentUser?.teacherName || teacherProfile.teacherName || 'Agus Santoso, S.Pd.').trim();
        const noDegree = rawName.split(',')[0].replace(/^(Drs\.|Dra\.|H\.|Hj\.|Ir\.)\s*/gi, '').trim();
        const firstWord = noDegree.split(/\s+/)[0] || 'Guru';
        const gender = String(currentUser?.gender || teacherProfile.gender || '').toUpperCase();
        const femaleNames = ['siti', 'dewi', 'rina', 'nurul', 'sri', 'tini', 'ani', 'ayu', 'ratna', 'fitri'];
        const isFemale = gender === 'P' || femaleNames.includes(firstWord.toLowerCase());
        const honorific = isFemale ? 'Bu' : 'Pak';
        const capFirst = firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase();
        return `${honorific} ${capFirst}`;
    }

    function switchV35DashboardSubView(subView = 'overview', opts = {}) {
        activeV35SubView = subView;
        const currentTab = typeof getCurrentVisibleTabId === 'function' ? getCurrentVisibleTabId() : 'dashboard';
        if (currentTab !== 'dashboard') {
            switchTab('dashboard', { skipHistory: true });
        }

        ['overview', 'perangkat', 'datakelas'].forEach(v => {
            const box = document.getElementById(`v35SubView-${v}`);
            const btn = document.getElementById(`v35TopTab-${v}`);
            const isAct = (v === subView);
            if (box) {
                box.classList.toggle('hidden', !isAct);
                if (isAct) {
                    triggerSheetEntranceAnimation(box, true);
                    box.querySelectorAll('.v35-animate-in').forEach(node => {
                        node.style.animation = 'none';
                        void node.offsetHeight;
                        node.style.animation = '';
                    });
                }
            }
            if (btn) {
                btn.className = isAct
                    ? 'px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-extrabold transition cursor-pointer bg-[#0B1437] text-white shadow-xs whitespace-nowrap'
                    : 'px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition cursor-pointer text-slate-600 hover:text-slate-900 whitespace-nowrap';
            }
        });

        if (subView === 'perangkat') {
            renderV35PerangkatGallery();
        } else if (subView === 'datakelas') {
            renderV35DataKelasCards();
        } else {
            renderOverviewDashboard();
        }
        if (!opts || (!opts.fromHistory && !opts.skipHistory)) {
            if (typeof recordAppNavPush === 'function') recordAppNavPush('dashboard', subView);
        } else if (typeof updateHeaderBackButtonUI === 'function') {
            updateHeaderBackButtonUI();
        }
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function toggleV35BarChartMode(mode = 'CP') {
        activeV35BarChartMode = mode;
        const cpWrap = document.getElementById('v35CpMonthlyChartWrap');
        const klsWrap = document.getElementById('v35ClassScoreChartWrap');
        const btnCp = document.getElementById('btnV35ChartModeCp');
        const btnKls = document.getElementById('btnV35ChartModeKelas');
        const titleEl = document.getElementById('v35BarChartMainTitle');
        const subEl = document.getElementById('v35BarChartSubTitle');

        const isCp = (mode === 'CP');
        if (cpWrap) cpWrap.classList.toggle('hidden', !isCp);
        if (klsWrap) klsWrap.classList.toggle('hidden', isCp);
        if (btnCp) {
            btnCp.className = isCp
                ? 'px-2.5 py-1 rounded-md bg-white text-slate-900 shadow-2xs cursor-pointer'
                : 'px-2.5 py-1 rounded-md text-slate-500 hover:text-slate-800 cursor-pointer';
        }
        if (btnKls) {
            btnKls.className = !isCp
                ? 'px-2.5 py-1 rounded-md bg-white text-slate-900 shadow-2xs cursor-pointer'
                : 'px-2.5 py-1 rounded-md text-slate-500 hover:text-slate-800 cursor-pointer';
        }
        if (titleEl) {
            titleEl.textContent = isCp ? 'Progres Capaian Pembelajaran (CP)' : 'Rata-Rata Nilai Siswa per Kelas (1–6)';
        }
        if (subEl) {
            subEl.textContent = isCp
                ? lastV35CpRealSubtitle
                : 'Perbandingan capaian nilai rata-rata riil antar rombel';
        }
        const activeWrap = isCp ? cpWrap : klsWrap;
        if (activeWrap) {
            activeWrap.querySelectorAll('.v35-bar-grow, .v35-bar-label-rise').forEach(el => {
                el.style.animation = 'none';
                void el.offsetHeight;
                el.style.animation = '';
            });
        }
    }

    function openQuickJournalForClass(clsNum) {
        const c = String(clsNum || activeClass);
        if (isClassAllowed(c)) {
            activeClass = c;
            syncAllClassDropdowns();
        }
        switchTab('jurnal');
        openJurnalModal();
        const jurCls = document.getElementById('jurClass');
        if (jurCls) jurCls.value = `Kelas ${c}`;
    }

    function renderV35DashboardExtras(stats = {}) {
        // 1. Sapaan Guru dengan Serif Italic (Playfair Display)
        const greetNameEl = document.getElementById('v35GreetingTeacherName');
        if (greetNameEl) greetNameEl.textContent = getFriendlyV35TeacherTitle();

        const semBadgeEl = document.getElementById('v35GreetingSemesterBadge');
        if (semBadgeEl) {
            const rawAcad = String(teacherProfile.academicYear || '2026/2027 • Semester Ganjil').replace('•', '-');
            semBadgeEl.textContent = `Semester Aktif: ${rawAcad}`;
        }

        const greetSubEl = document.getElementById('v35GreetingSubtitle');
        if (greetSubEl) {
            greetSubEl.textContent = `${teacherProfile.schoolName || 'SD Negeri Ciptagumati'} • Mata Pelajaran: ${teacherProfile.subjectName || 'PJOK'} (${teacherProfile.teacherRole || 'Guru Mapel'})`;
        }

        // 2. Hitung & Animasi 3 Kartu KPI V35 (100% Data Riil)
        const allowedClasses = stats.allowedClasses || getAllowedClasses();
        const attStats = stats.attStats || computeSiGuruRealAttendanceStats(allowedClasses);
        const curSem = getActiveSemesterCode();

        const semMonths = curSem === '2'
            ? [
                { m: 1, month: 'Jan', grad: 'linear-gradient(180deg, #6ee7b7 0%, #10b981 100%)' },
                { m: 2, month: 'Feb', grad: 'linear-gradient(180deg, #34d399 0%, #059669 100%)' },
                { m: 3, month: 'Mar', grad: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)' },
                { m: 4, month: 'Apr', grad: 'linear-gradient(180deg, #6366f1 0%, #4338ca 100%)' },
                { m: 5, month: 'Mei', grad: 'linear-gradient(180deg, #0B1437 0%, #1e3a8a 100%)' },
                { m: 6, month: 'Jun', grad: 'linear-gradient(180deg, #2563eb 0%, #1d4ed8 100%)' }
            ]
            : [
                { m: 7, month: 'Jul', grad: 'linear-gradient(180deg, #93c5fd 0%, #3b82f6 100%)' },
                { m: 8, month: 'Agu', grad: 'linear-gradient(180deg, #60a5fa 0%, #2563eb 100%)' },
                { m: 9, month: 'Sep', grad: 'linear-gradient(180deg, #3b82f6 0%, #1d4ed8 100%)' },
                { m: 10, month: 'Okt', grad: 'linear-gradient(180deg, #6366f1 0%, #4338ca 100%)' },
                { m: 11, month: 'Nov', grad: 'linear-gradient(180deg, #0B1437 0%, #1e3a8a 100%)' },
                { m: 12, month: 'Des', grad: 'linear-gradient(180deg, #10b981 0%, #059669 100%)' }
            ];

        // KPI 1: Total Modul Ajar Riil
        const docList = Array.isArray(savedDocuments) ? savedDocuments : [];
        const docCount = docList.length;
        const targetModul = Math.max(6, allowedClasses.length * 2);
        const modulPct = Math.min(100, Math.round((docCount / targetModul) * 100));
        animateV35Counter('v35KpiModulCount', docCount, '');
        const modulSubEl = document.getElementById('v35KpiModulSub');
        if (modulSubEl) modulSubEl.textContent = `${docCount} Dokumen Aktif • Target ${targetModul}`;
        const modulBadgeEl = document.getElementById('v35KpiModulBadge');
        if (modulBadgeEl) {
            if (docCount === 0) {
                modulBadgeEl.textContent = 'Belum Ada Modul';
                modulBadgeEl.className = 'px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-slate-100 text-slate-600 border border-slate-200/80';
            } else if (modulPct >= 80) {
                modulBadgeEl.textContent = `↑ ${modulPct}% Siap Pakai`;
                modulBadgeEl.className = 'px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200/70';
            } else if (modulPct >= 40) {
                modulBadgeEl.textContent = `${modulPct}% dari Target`;
                modulBadgeEl.className = 'px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200/70';
            } else {
                modulBadgeEl.textContent = `${modulPct}% dari Target`;
                modulBadgeEl.className = 'px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200/70';
            }
        }
        let cumDocs = 0;
        const docSeries = semMonths.map(sm => {
            const cnt = docList.filter(d => parseSiGuruMonthNumber(d.createdAt) === sm.m).length;
            cumDocs += cnt;
            return Math.min(100, Math.round((cumDocs / targetModul) * 100));
        });
        if (docCount > 0 && cumDocs === 0) {
            docSeries[docSeries.length - 1] = modulPct;
        }
        updateSiGuruKpiSparkline(1, docSeries);

        // KPI 2: Rata-rata Kehadiran Riil (Sesi Historis + Hari Ini)
        const effectiveAttPct = attStats.hasAnyAttendance ? attStats.overallPct : 0;
        animateV35Counter('v35KpiAttendancePct', effectiveAttPct, '%');
        const attTrendEl = document.getElementById('v35KpiAttendanceTrend');
        if (attTrendEl) {
            if (attStats.sessionCount > 0) {
                attTrendEl.textContent = `${attStats.sessionCount} Sesi Tercatat`;
                attTrendEl.className = effectiveAttPct >= 85
                    ? 'px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                    : (effectiveAttPct >= 70
                        ? 'px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200/70'
                        : 'px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200/70');
            } else if (stats.presentCount > 0) {
                attTrendEl.textContent = `${stats.presentCount}/${stats.total} Hadir Hari Ini`;
                attTrendEl.className = 'px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200/70';
            } else {
                attTrendEl.textContent = 'Belum Ada Absensi';
                attTrendEl.className = 'px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-slate-100 text-slate-600 border border-slate-200/80';
            }
        }
        const passSubEl = document.getElementById('kpiPassRateSub');
        if (passSubEl) {
            passSubEl.textContent = `${stats.presentCount || 0}/${stats.total || 0} Hadir Hari Ini`;
        }
        const attSparkSeries = allowedClasses.map(cKey => attStats.perClass[String(cKey)]?.effectivePct || 0);
        updateSiGuruKpiSparkline(2, attSparkSeries);

        // KPI 3: Agenda Mengajar Hari Ini Riil
        const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const nowObj = new Date();
        const todayDayName = dayNames[nowObj.getDay()];
        const weekDaysOrder = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const dayJpMap = { Senin: 0, Selasa: 0, Rabu: 0, Kamis: 0, Jumat: 0, Sabtu: 0 };
        const todaySlots = [];
        let firstFallbackSlot = null;
        let totalWeeklyJp = 0;

        (scheduleRows || []).forEach(r => {
            if (r.isBreak) return;
            weekDaysOrder.forEach(d => {
                const cell = r[d];
                if (cell && cell.kelas && cell.kelas !== 'KOSONG') {
                    totalWeeklyJp++;
                    dayJpMap[d]++;
                    if (d === todayDayName) {
                        todaySlots.push({
                            jamLabel: r.jamLabel,
                            kelas: cell.kelas,
                            info: cell.info || '-',
                            range: parseSiGuruTimeRangeMinutes(r.jamLabel)
                        });
                    }
                    if (d === 'Senin' && !firstFallbackSlot && String(cell.kelas).startsWith('Kelas')) {
                        firstFallbackSlot = { jamLabel: r.jamLabel, kelas: cell.kelas, info: cell.info || '-' };
                    }
                }
            });
        });

        const todayJpCount = todayDayName === 'Minggu' ? 0 : (dayJpMap[todayDayName] || 0);
        animateV35Counter('v35KpiAgendaJp', todayJpCount, ' JP');
        const agBadge = document.getElementById('v35KpiAgendaBadge');
        if (agBadge) {
            if (todayDayName === 'Minggu') {
                agBadge.textContent = 'Hari Minggu (Libur)';
                agBadge.className = 'px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-slate-100 text-slate-600 border border-slate-200/80';
            } else if (todayJpCount > 0) {
                agBadge.textContent = `Hari ${todayDayName}`;
                agBadge.className = 'px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200/70';
            } else {
                agBadge.textContent = `Hari ${todayDayName} (Kosong)`;
                agBadge.className = 'px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200/70';
            }
        }
        const agSub = document.getElementById('v35KpiAgendaSub');
        if (agSub) agSub.textContent = `${totalWeeklyJp} JP / Minggu`;

        const maxDayJp = Math.max(1, ...weekDaysOrder.map(d => dayJpMap[d]));
        const agendaSparkSeries = weekDaysOrder.map(d => totalWeeklyJp > 0 ? Math.round((dayJpMap[d] / maxDayJp) * 100) : 0);
        updateSiGuruKpiSparkline(3, agendaSparkSeries);

        // 3. Render Bar Chart "Progres Capaian Pembelajaran (CP)" per Bulan (100% Data Riil)
        const jurnalList = Array.isArray(jurnalGuru) ? jurnalGuru : [];
        const logsList = Array.isArray(dailyAssessmentLogs) ? dailyAssessmentLogs : [];
        let totJurInSem = 0;
        let totAssessInSem = 0;
        let totAttSessInSem = 0;

        const monthlyData = semMonths.map(sm => {
            const jurCnt = jurnalList.filter(j => parseSiGuruMonthNumber(j.date) === sm.m).length;
            const assessInMonth = logsList.filter(l =>
                String(l.semester || '1') === curSem &&
                allowedClasses.includes(String(l.kelas)) &&
                parseSiGuruMonthNumber(l.date) === sm.m
            );
            const scoreNums = [];
            assessInMonth.forEach(l => {
                Object.values(l.scores || {}).forEach(v => {
                    if (v !== null && v !== undefined && v !== '' && !isNaN(Number(v))) {
                        scoreNums.push(Number(v));
                    }
                });
            });
            const assessAvg = scoreNums.length ? (scoreNums.reduce((a, b) => a + b, 0) / scoreNums.length) : null;
            const attSessCnt = attStats.monthlySessions[sm.m] || 0;
            const docsCnt = docList.filter(d => parseSiGuruMonthNumber(d.createdAt) === sm.m).length;

            totJurInSem += jurCnt;
            totAssessInSem += assessInMonth.length;
            totAttSessInSem += attSessCnt;

            const activityPct = Math.min(100, (jurCnt * 22) + (attSessCnt * 16) + (docsCnt * 22) + (assessInMonth.length * 18));
            const pct = assessAvg !== null
                ? Math.min(100, Math.round((assessAvg * 0.65) + (Math.max(activityPct, 35) * 0.35)))
                : activityPct;

            const detailParts = [];
            if (jurCnt > 0) detailParts.push(`${jurCnt} Jurnal`);
            if (assessInMonth.length > 0) detailParts.push(`${assessInMonth.length} Penilaian`);
            if (attSessCnt > 0) detailParts.push(`${attSessCnt} Sesi Absen`);
            if (docsCnt > 0) detailParts.push(`${docsCnt} Modul`);
            if (assessAvg !== null) detailParts.push(`Rata nilai ${Math.round(assessAvg)}%`);

            return {
                month: sm.month,
                pct,
                grad: sm.grad,
                label: detailParts.length ? detailParts.join(' • ') : 'Belum ada aktivitas tercatat'
            };
        });

        lastV35CpRealSubtitle = `Data riil: ${totJurInSem} Jurnal • ${totAssessInSem} Penilaian • ${totAttSessInSem} Sesi Absen • ${docCount} Modul`;
        if (activeV35BarChartMode === 'CP') {
            const subTitleEl = document.getElementById('v35BarChartSubTitle');
            if (subTitleEl) subTitleEl.textContent = lastV35CpRealSubtitle;
        }

        const cpMonthlyBox = document.getElementById('v35CpMonthlyBars');
        if (cpMonthlyBox) {
            cpMonthlyBox.innerHTML = monthlyData.map((m, idx) => {
                const hasAct = m.pct > 0;
                const barH = hasAct ? Math.max(12, m.pct) : 8;
                const barBg = hasAct ? m.grad : 'linear-gradient(180deg, #e2e8f0 0%, #cbd5e1 100%)';
                return `
                    <div onclick="switchTab('kurikulum')" title="${m.month}: ${m.pct}% (${m.label})" class="flex-1 flex flex-col items-center justify-end h-full cursor-pointer group">
                        <span class="v35-bar-label-rise text-[10.5px] font-extrabold ${hasAct ? 'text-slate-700 group-hover:text-blue-700' : 'text-slate-400'} mb-1.5 group-hover:scale-110 transition" style="--bar-delay: ${idx * 70}ms;">${m.pct}%</span>
                        <div class="v35-bar-grow w-full max-w-[38px] rounded-t-xl transition-all duration-500 group-hover:opacity-90 shadow-xs" style="height: ${barH}%; background: ${barBg}; --bar-delay: ${idx * 70}ms; --bar-sheen-delay: ${idx * 240}ms;"></div>
                    </div>
                `;
            }).join('');
            const monthLabelsDiv = cpMonthlyBox.nextElementSibling;
            if (monthLabelsDiv) {
                monthLabelsDiv.innerHTML = monthlyData.map(m => `<span>${m.month}</span>`).join('');
            }
        }

        // 4. Update Donut Chart "Status Kelengkapan Administrasi" (100% Data Riil)
        const statModul = modulPct;

        let totalStudentsActive = 0;
        let klaperReadyCount = 0;
        let classesWithAttCount = 0;
        allowedClasses.forEach(cKey => {
            const list = studentsByClass[String(cKey)] || [];
            totalStudentsActive += list.length;
            list.forEach(s => {
                if (s && s.nis && s.gender && s.birthDate) klaperReadyCount++;
            });
            if (attStats.perClass[String(cKey)]?.hasData) classesWithAttCount++;
        });
        const klaperPct = totalStudentsActive > 0 ? Math.round((klaperReadyCount / totalStudentsActive) * 100) : 0;
        const attCovPct = allowedClasses.length > 0 ? Math.round((classesWithAttCount / allowedClasses.length) * 100) : 0;
        const statAbsen = totalStudentsActive > 0 ? Math.round((klaperPct * 0.5) + (attCovPct * 0.5)) : 0;

        const jurnalTarget = Math.max(2, allowedClasses.length);
        const jurnalCovPct = Math.min(100, Math.round((jurnalList.length / jurnalTarget) * 100));
        const gradeCovPct = (stats.total || 0) > 0 ? Math.round(((stats.gradedTotal || 0) / stats.total) * 100) : 0;
        const statJurnalNilai = Math.round((jurnalCovPct * 0.5) + (gradeCovPct * 0.5));

        const adminPct = Math.round((statModul + statAbsen + statJurnalNilai) / 3);

        const elAdmModul = document.getElementById('v35AdmStatModul');
        const elAdmAbsen = document.getElementById('v35AdmStatAbsen');
        const elAdmJurnal = document.getElementById('v35AdmStatJurnal');
        if (elAdmModul) elAdmModul.textContent = `${statModul}%`;
        if (elAdmAbsen) elAdmAbsen.textContent = `${statAbsen}%`;
        if (elAdmJurnal) elAdmJurnal.textContent = `${statJurnalNilai}%`;

        const admDonutArc = document.getElementById('v35AdminDonutArc');
        if (admDonutArc) {
            admDonutArc.setAttribute('stroke-dasharray', '0 100');
            requestAnimationFrame(() => requestAnimationFrame(() => {
                admDonutArc.setAttribute('stroke-dasharray', `${adminPct} 100`);
            }));
        }
        const admAccentArc = document.getElementById('v35AdminDonutAccentArc');
        if (admAccentArc) {
            const accentLen = adminPct >= 10 ? Math.round(adminPct * 0.32) : 0;
            const accentOffset = -(Math.max(0, adminPct - accentLen));
            admAccentArc.setAttribute('stroke-dasharray', `${accentLen} 100`);
            admAccentArc.setAttribute('stroke-dashoffset', `${accentOffset}`);
        }
        animateV35Counter('v35AdminCompletionPct', adminPct, '%');

        const admBadge = document.getElementById('v35AdminStatusBadge');
        if (admBadge) {
            if (adminPct >= 80) {
                admBadge.textContent = 'On-Track';
                admBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200';
            } else if (adminPct >= 50) {
                admBadge.textContent = 'Berjalan';
                admBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200';
            } else if (adminPct > 0) {
                admBadge.textContent = 'Perlu Dilengkapi';
                admBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200';
            } else {
                admBadge.textContent = 'Belum Mulai';
                admBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-600 border border-slate-200';
            }
        }

        // 5. Update Kartu Biru Muda "Monitor Jadwal Mengajar" (100% Data & Jam Riil)
        const liveClockEl = document.getElementById('v35LiveDayClock');
        if (liveClockEl) {
            const nowStr = nowObj.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
            liveClockEl.textContent = nowStr;
        }
        const nowMin = nowObj.getHours() * 60 + nowObj.getMinutes();
        const currentSlot = todaySlots.find(s => s.range && nowMin >= s.range.start && nowMin <= s.range.end) || null;
        const nextSlot = todaySlots.find(s => s.range && s.range.start > nowMin) || null;
        const remainingJpToday = todaySlots.filter(s => !s.range || s.range.end > nowMin).length;
        const shortSubj = teacherProfile.shortSubject || 'PJOK';
        const faseForCls = (c) => Number(c) <= 2 ? 'Fase A' : Number(c) <= 4 ? 'Fase B' : 'Fase C';

        const liveClassEl = document.getElementById('v35LiveCurrentClass');
        const liveTopicEl = document.getElementById('v35LiveCurrentTopic');
        if (liveClassEl && liveTopicEl) {
            if (currentSlot) {
                const mCls = String(currentSlot.kelas).match(/\d+/);
                const fLbl = mCls ? ` (${faseForCls(mCls[0])})` : '';
                liveClassEl.textContent = `${currentSlot.kelas} • ${shortSubj}${fLbl}`;
                liveTopicEl.textContent = `${currentSlot.jamLabel} • Sedang Berlangsung • ${currentSlot.info}`;
            } else if (nextSlot) {
                const mCls = String(nextSlot.kelas).match(/\d+/);
                const fLbl = mCls ? ` (${faseForCls(mCls[0])})` : '';
                liveClassEl.textContent = `${nextSlot.kelas} • ${shortSubj}${fLbl}`;
                liveTopicEl.textContent = `${nextSlot.jamLabel} • Sesi Berikutnya • ${nextSlot.info}`;
            } else if (todaySlots.length > 0) {
                const lastSlot = todaySlots[todaySlots.length - 1];
                const mCls = String(lastSlot.kelas).match(/\d+/);
                const fLbl = mCls ? ` (${faseForCls(mCls[0])})` : '';
                liveClassEl.textContent = `${lastSlot.kelas} • ${shortSubj}${fLbl}`;
                liveTopicEl.textContent = `${lastSlot.jamLabel} • Jadwal Hari Ini Selesai`;
            } else {
                liveClassEl.textContent = 'Tidak Ada Jadwal Mengajar';
                liveTopicEl.textContent = `Hari ${todayDayName} (${todayDayName === 'Minggu' ? 'Libur' : 'Kosong'}) • Total ${totalWeeklyJp} JP/Minggu`;
            }
        }

        const jpRemEl = document.getElementById('v35MonitorJpRemaining');
        if (jpRemEl) {
            jpRemEl.textContent = todayJpCount === 0
                ? '0 JP Hari Ini'
                : (remainingJpToday > 0 ? `${remainingJpToday} JP Tersisa` : '0 JP (Selesai)');
        }
        const jpSubEl = document.getElementById('v35MonitorJpSub');
        if (jpSubEl) {
            jpSubEl.textContent = `Total ${todayJpCount} JP Hari Ini • ${totalWeeklyJp} JP/Mgg`;
        }
        const gradedTasksEl = document.getElementById('v35MonitorGradedTasks');
        if (gradedTasksEl) {
            gradedTasksEl.textContent = `${stats.gradedTotal || 0}/${stats.total || 0} Siswa`;
        }
        const gradedSubEl = document.getElementById('v35MonitorGradedSub');
        if (gradedSubEl) {
            const gTotal = stats.gradedTotal || 0;
            const sTotal = stats.total || 0;
            const gPct = sTotal > 0 ? Math.round((gTotal / sTotal) * 100) : 0;
            gradedSubEl.textContent = gTotal > 0 ? `${gPct}% Siap Rekap Rapor` : 'Belum Ada Nilai Input';
        }

        // Update Lencana & Kurva Cahaya Berjalan Intensitas KBM dari data riil
        const kbmIntensityPct = Math.round((effectiveAttPct * 0.4) + (gradeCovPct * 0.3) + (adminPct * 0.3));
        const kbmBadgeEl = document.getElementById('v35KbmIntensityBadge');
        if (kbmBadgeEl) {
            if (kbmIntensityPct >= 85) kbmBadgeEl.textContent = `Optimal (${kbmIntensityPct}%)`;
            else if (kbmIntensityPct >= 65) kbmBadgeEl.textContent = `Baik (${kbmIntensityPct}%)`;
            else if (kbmIntensityPct >= 30) kbmBadgeEl.textContent = `Berjalan (${kbmIntensityPct}%)`;
            else if (kbmIntensityPct > 0) kbmBadgeEl.textContent = `Tahap Awal (${kbmIntensityPct}%)`;
            else kbmBadgeEl.textContent = 'Belum Ada Data (0%)';
        }

        const kbmCurve = buildSmoothSvgCurveFromSeries(monthlyData.map(m => m.pct), 240, 60, 4, 8, 8);
        const kbmAreaEl = document.getElementById('v35KbmAreaPath');
        const kbmPathEl = document.getElementById('v35KbmGraphPath');
        const kbmGlowEl = document.getElementById('v35KbmBeamGlowPath');
        const kbmCoreEl = document.getElementById('v35KbmBeamCorePath');
        const kbmMidDot = document.getElementById('v35KbmMidDot');
        const kbmPeakPulse = document.getElementById('v35KbmPeakPulse');
        const kbmPeakDot = document.getElementById('v35KbmPeakDot');
        if (kbmAreaEl) kbmAreaEl.setAttribute('d', kbmCurve.areaD);
        if (kbmPathEl) kbmPathEl.setAttribute('d', kbmCurve.lineD);
        if (kbmGlowEl) kbmGlowEl.setAttribute('d', kbmCurve.lineD);
        if (kbmCoreEl) kbmCoreEl.setAttribute('d', kbmCurve.lineD);
        if (kbmMidDot) {
            kbmMidDot.setAttribute('cx', kbmCurve.midPoint.x.toFixed(1));
            kbmMidDot.setAttribute('cy', kbmCurve.midPoint.y.toFixed(1));
        }
        if (kbmPeakPulse) {
            kbmPeakPulse.setAttribute('cx', kbmCurve.endPoint.x.toFixed(1));
            kbmPeakPulse.setAttribute('cy', kbmCurve.endPoint.y.toFixed(1));
        }
        if (kbmPeakDot) {
            kbmPeakDot.setAttribute('cx', kbmCurve.endPoint.x.toFixed(1));
            kbmPeakDot.setAttribute('cy', kbmCurve.endPoint.y.toFixed(1));
        }

        // 6. Render Kartu Putih "Daftar Kelas Diampu"
        const daftarKelasEl = document.getElementById('v35DaftarKelasDiampuList');
        if (daftarKelasEl) {
            const avatarColors = [
                'bg-blue-50 text-blue-700 border-blue-200',
                'bg-emerald-50 text-emerald-700 border-emerald-200',
                'bg-purple-50 text-purple-700 border-purple-200',
                'bg-amber-50 text-amber-700 border-amber-200',
                'bg-cyan-50 text-cyan-700 border-cyan-200',
                'bg-indigo-50 text-indigo-700 border-indigo-200'
            ];
            const classesToRender = stats.allowedClasses || getAllowedClasses();
            daftarKelasEl.innerHTML = classesToRender.map(cKey => {
                const c = Number(cKey);
                const list = studentsByClass[cKey] || [];
                const lCnt = list.filter(s => (s.gender || '').toUpperCase() === 'L').length;
                const pCnt = list.filter(s => (s.gender || '').toUpperCase() === 'P').length;
                const fase = c <= 2 ? 'Fase A' : c <= 4 ? 'Fase B' : 'Fase C';
                const isCur = String(activeClass) === String(c);
                return `
                    <div class="p-2.5 rounded-xl border ${isCur ? 'border-blue-300 bg-blue-50/40' : 'border-slate-200/70 bg-slate-50/50 hover:bg-white'} flex items-center justify-between gap-2.5 transition">
                        <div onclick="setActiveClass('${c}', 'siswa')" class="flex items-center gap-3 min-w-0 cursor-pointer flex-1">
                            <div class="w-9 h-9 rounded-xl border font-black text-xs flex items-center justify-center shrink-0 ${avatarColors[(c - 1) % 6]}">
                                K${c}
                            </div>
                            <div class="min-w-0">
                                <p class="text-xs font-extrabold text-slate-900 truncate">Kelas ${c} <span class="text-[10px] font-bold text-slate-400">(${fase})</span></p>
                                <p class="text-[10.5px] text-slate-500 font-semibold">${list.length} Siswa <span class="text-slate-400">• ${lCnt}L / ${pCnt}P</span></p>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button type="button" onclick="openQuickJournalForClass('${c}')" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200/90 text-[10.5px] font-extrabold transition cursor-pointer" title="Catat Jurnal Kelas ${c}">
                                Jurnal
                            </button>
                            <button type="button" onclick="setActiveClass('${c}', 'absensi')" class="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 transition cursor-pointer" title="Absensi Kelas ${c}">
                                <i data-lucide="qr-code" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        }

        renderV35DashboardAgendaRapat();

        if (activeV35SubView === 'perangkat') renderV35PerangkatGallery();
        if (activeV35SubView === 'datakelas') renderV35DataKelasCards();
    }

    function renderV35DashboardAgendaRapat() {
        const rapatListEl = document.getElementById('v35DashboardRapatList');
        const kaldikListEl = document.getElementById('v35DashboardKaldikList');
        const countBadgeEl = document.getElementById('v35AgendaRapatCountBadge');
        if (!rapatListEl && !kaldikListEl && !countBadgeEl) return;

        const todayStr = (typeof getSiGuruLocalTodayInfo === 'function')
            ? getSiGuruLocalTodayInfo().dateStr
            : new Date().toISOString().slice(0, 10);

        const monthShorts = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        const parseDateParts = (isoStr) => {
            const m = String(isoStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (!m) {
                return {
                    full: escapeHtmlSafe(isoStr || '-'),
                    day: '--',
                    monthShort: '---'
                };
            }
            const year = m[1];
            const mIdx = Math.max(0, Math.min(11, Number(m[2]) - 1));
            const dayNum = Number(m[3]);
            const mShort = monthShorts[mIdx] || m[2];
            return {
                full: `${dayNum} ${mShort} ${year}`,
                day: String(dayNum).padStart(2, '0'),
                monthShort: mShort
            };
        };

        const getRelativeBadge = (isoStr) => {
            const mTarget = String(isoStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
            const mToday = String(todayStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (!mTarget || !mToday) return '';
            const tDate = Date.UTC(Number(mTarget[1]), Number(mTarget[2]) - 1, Number(mTarget[3]));
            const nDate = Date.UTC(Number(mToday[1]), Number(mToday[2]) - 1, Number(mToday[3]));
            const diffDays = Math.round((tDate - nDate) / 86400000);
            if (diffDays === 0) return 'Hari ini';
            if (diffDays === 1) return 'Besok';
            if (diffDays > 1) return `H-${diffDays}`;
            return '';
        };

        const allMeetings = Array.isArray(adminData?.meetingSchedules) ? adminData.meetingSchedules : [];
        const upcomingMeetings = allMeetings
            .filter(m => String(m.date || '') >= todayStr)
            .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.time || '').localeCompare(String(b.time || '')));
        const pastMeetings = allMeetings
            .filter(m => String(m.date || '') < todayStr)
            .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

        if (countBadgeEl) {
            countBadgeEl.textContent = upcomingMeetings.length > 0
                ? `${upcomingMeetings.length} Jadwal Aktif`
                : `${allMeetings.length} Jadwal`;
        }

        if (rapatListEl) {
            if (allMeetings.length === 0) {
                rapatListEl.innerHTML = `<div class="p-3.5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-[11px] text-slate-500 text-center">Belum ada pemberitahuan jadwal rapat dari Admin Sekolah.</div>`;
            } else {
                const pickedMeetings = (upcomingMeetings.length > 0 ? upcomingMeetings.slice(0, 3) : pastMeetings.slice(0, 2));
                rapatListEl.innerHTML = pickedMeetings.map(m => {
                    const dp = parseDateParts(m.date);
                    const relLabel = getRelativeBadge(m.date);
                    const isUpcoming = Boolean(relLabel);
                    const statusLabel = isUpcoming ? relLabel : 'Selesai';
                    const statusCls = relLabel === 'Hari ini'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : (isUpcoming ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-100 text-slate-600 border-slate-200');
                    const timeTxt = m.time ? ` • ${escapeHtmlSafe(m.time)}` : '';
                    const locAud = [m.location || 'Ruang Dewan Guru', m.audience || 'Semua Guru'].filter(Boolean).map(v => escapeHtmlSafe(v)).join(' • ');
                    return `
                        <div class="p-3 rounded-xl border border-slate-200/75 bg-slate-50/60 space-y-1">
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-[10.5px] font-bold text-slate-600">${dp.full}${timeTxt}</span>
                                <span class="px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${statusCls}">${escapeHtmlSafe(statusLabel)}</span>
                            </div>
                            <p class="text-xs font-extrabold text-slate-900 leading-snug">${escapeHtmlSafe(m.title || 'Jadwal Rapat Sekolah')}</p>
                            <p class="text-[10.5px] text-slate-500 leading-snug">${locAud}</p>
                            ${m.note ? `<p class="text-[10.5px] text-slate-600 bg-white border border-slate-200/70 rounded-lg px-2.5 py-1.5 mt-1 leading-relaxed">${escapeHtmlSafe(m.note)}</p>` : ''}
                        </div>
                    `;
                }).join('');
            }
        }

        if (kaldikListEl) {
            const allKaldik = Array.isArray(kaldikEvents) ? kaldikEvents : [];
            const upcomingKaldik = allKaldik
                .filter(ev => String(ev.date || '') >= todayStr)
                .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
            const pickedKaldik = (upcomingKaldik.length > 0
                ? upcomingKaldik
                : [...allKaldik].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
            ).slice(0, 2);

            if (pickedKaldik.length === 0) {
                kaldikListEl.innerHTML = `<div class="p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-[11px] text-slate-500 text-center">Belum ada agenda kalender pendidikan.</div>`;
            } else {
                kaldikListEl.innerHTML = pickedKaldik.map(ev => {
                    const dp = parseDateParts(ev.date);
                    const catMeta = (typeof getKaldikCategoryBadge === 'function')
                        ? getKaldikCategoryBadge(ev.category)
                        : { label: 'Agenda Sekolah' };
                    const mTarget = String(ev.date || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
                    const mToday = String(todayStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
                    let countdownTxt = 'Selesai';
                    if (mTarget && mToday) {
                        const tDate = Date.UTC(Number(mTarget[1]), Number(mTarget[2]) - 1, Number(mTarget[3]));
                        const nDate = Date.UTC(Number(mToday[1]), Number(mToday[2]) - 1, Number(mToday[3]));
                        const diffDays = Math.round((tDate - nDate) / 86400000);
                        if (diffDays === 0) countdownTxt = 'Hari ini';
                        else if (diffDays === 1) countdownTxt = 'Besok';
                        else if (diffDays > 1) countdownTxt = `${diffDays} hr lagi`;
                    }
                    return `
                        <div onclick="switchTab('kalender')" class="p-3 rounded-xl border border-slate-200/75 bg-slate-50/60 hover:bg-white hover:border-blue-300 transition cursor-pointer flex items-center gap-3">
                            <div class="w-10 h-10 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center shrink-0">
                                <span class="text-xs font-black text-slate-900 leading-none">${dp.day}</span>
                                <span class="text-[9px] font-bold uppercase text-blue-700 mt-0.5 leading-none">${dp.monthShort}</span>
                            </div>
                            <div class="min-w-0 flex-1">
                                <p class="text-xs font-extrabold text-slate-900 leading-snug">${escapeHtmlSafe(ev.title || 'Agenda Sekolah')}</p>
                                <p class="text-[10.5px] text-slate-500 leading-snug">${escapeHtmlSafe(catMeta.label)}</p>
                            </div>
                            <span class="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200/70 text-blue-700 text-[10px] font-bold shrink-0">${countdownTxt}</span>
                        </div>
                    `;
                }).join('');
            }
        }
    }

    function setV35PerangkatFilter(faseVal = 'ALL') {
        activeV35PerangkatFase = faseVal;
        document.querySelectorAll('.v35-fase-btn').forEach(btn => {
            const isAct = btn.getAttribute('data-fase') === faseVal;
            btn.className = isAct
                ? 'v35-fase-btn px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-[#0B1437] text-white cursor-pointer'
                : 'v35-fase-btn px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer';
        });
        renderV35PerangkatGallery();
    }

    function openV35SavedDocInStudio(docId) {
        if (docId && savedDocuments.some(d => d.id === docId)) {
            activeDocId = docId;
        }
        switchTab('kurikulum');
        renderKurikulumModule();
    }

    function quickCreateV35ModulForFase(kelasNum, topicTitle) {
        switchTab('kurikulum');
        const klsSel = document.getElementById('aiJenjangSelect');
        if (klsSel) {
            const mapVal = {
                '1': 'SD / Kelas 1 / Fase A',
                '2': 'SD / Kelas 2 / Fase A',
                '3': 'SD / Kelas 3 / Fase B',
                '4': 'SD / Kelas 4 / Fase B',
                '5': 'SD / Kelas 5 / Fase C',
                '6': 'SD / Kelas 6 / Fase C'
            };
            if (mapVal[String(kelasNum)]) klsSel.value = mapVal[String(kelasNum)];
        }
        const topInp = document.getElementById('aiTopicInput');
        if (topInp && topicTitle) topInp.value = topicTitle;
        showToast(`Siap membuat Modul Ajar Kelas ${kelasNum} di Studio Gemini AI!`);
    }

    function renderV35PerangkatGallery() {
        const grid = document.getElementById('v35PerangkatCardsGrid');
        const infoEl = document.getElementById('v35PerangkatCountInfo');
        if (!grid) return;

        const q = String(document.getElementById('v35HeaderSearchInput')?.value || '').trim().toLowerCase();
        const subj = teacherProfile.shortSubject || 'PJOK';

        // Gabungkan dokumen tersimpan + katalog modul per Fase agar selalu kaya & fungsional
        const galleryItems = (savedDocuments || []).map(d => ({
            id: d.id,
            title: d.title,
            fase: d.faseKelas?.includes('Fase A') ? 'Fase A' : d.faseKelas?.includes('Fase C') ? 'Fase C' : 'Fase B',
            faseKelasLabel: d.faseKelas || 'Kelas 4 (Fase B)',
            subject: d.subject || subj,
            date: d.createdAt || 'Semester Ganjil',
            status: 'Tersimpan di Studio',
            isSavedDoc: true,
            kelasNum: (d.faseKelas?.match(/\d+/) || ['4'])[0]
        }));

        const presetCatalog = [
            { id: 'preset-a1', title: `Modul Ajar Deep Learning: Gerak Dasar Lokomotor & Permainan Tradisional (Kelas 1)`, fase: 'Fase A', faseKelasLabel: 'SD / Kelas 1 / Fase A', subject: subj, date: '2026/2027', status: 'Siap Generate AI', isSavedDoc: false, kelasNum: '1' },
            { id: 'preset-a2', title: `Modul Ajar Deep Learning: Gerak Non-Lokomotor & Senam Irama Ceria (Kelas 2)`, fase: 'Fase A', faseKelasLabel: 'SD / Kelas 2 / Fase A', subject: subj, date: '2026/2027', status: 'Siap Generate AI', isSavedDoc: false, kelasNum: '2' },
            { id: 'preset-b3', title: `Modul Ajar Deep Learning: Kombinasi Gerak Manipulatif Bola Besar (Kelas 3)`, fase: 'Fase B', faseKelasLabel: 'SD / Kelas 3 / Fase B', subject: subj, date: '2026/2027', status: 'Siap Generate AI', isSavedDoc: false, kelasNum: '3' },
            { id: 'preset-c5', title: `Modul Ajar Deep Learning: Kebugaran Jasmani & Pengukuran Denyut Nadi (Kelas 5)`, fase: 'Fase C', faseKelasLabel: 'SD / Kelas 5 / Fase C', subject: subj, date: '2026/2027', status: 'Siap Generate AI', isSavedDoc: false, kelasNum: '5' },
            { id: 'preset-c6', title: `Modul Ajar Deep Learning: Taktik Permainan Invasi, Fair Play & Pola Hidup Sehat (Kelas 6)`, fase: 'Fase C', faseKelasLabel: 'SD / Kelas 6 / Fase C', subject: subj, date: '2026/2027', status: 'Siap Generate AI', isSavedDoc: false, kelasNum: '6' }
        ];

        const combined = [...galleryItems, ...presetCatalog].filter(item => {
            if (activeV35PerangkatFase !== 'ALL' && item.fase !== activeV35PerangkatFase) return false;
            if (q && !(`${item.title} ${item.faseKelasLabel} ${item.subject}`).toLowerCase().includes(q)) return false;
            return true;
        });

        if (infoEl) infoEl.textContent = `Menampilkan ${combined.length} Perangkat Ajar (${activeV35PerangkatFase === 'ALL' ? 'Semua Fase' : activeV35PerangkatFase})`;

        grid.innerHTML = combined.map((item, idx) => `
            <div class="v35-animate-in v35-hover-lift bg-white rounded-2xl p-5 border border-slate-200/70 shadow-[0_4px_20px_-2px_rgba(11,20,55,0.04)] flex flex-col justify-between gap-4" style="animation-delay: ${Math.min(idx * 0.05, 0.25)}s">
                <div class="space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">${escapeHtmlSafe(item.faseKelasLabel)}</span>
                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${item.isSavedDoc ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}">${item.status}</span>
                    </div>
                    <h4 class="text-sm font-extrabold text-slate-900 leading-snug">${escapeHtmlSafe(item.title)}</h4>
                    <p class="text-[11px] text-slate-500">Mapel: <b>${escapeHtmlSafe(item.subject)}</b> • Kurikulum Merdeka (Deep Learning 8-3-3-4) • Kop Surat Resmi A4</p>
                </div>
                <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    ${item.isSavedDoc
                        ? `<button type="button" onclick="openV35SavedDocInStudio('${item.id}')" class="flex-1 py-2 px-3 rounded-xl bg-[#0B1437] hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer">Buka &amp; Cetak Word A4</button>`
                        : `<button type="button" onclick="quickCreateV35ModulForFase('${item.kelasNum}', '${item.title.replace(/'/g, "\\'")}')" class="flex-1 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer">✨ Generate dengan Gemini AI</button>`
                    }
                </div>
            </div>
        `).join('');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function renderV35DataKelasCards() {
        const grid = document.getElementById('v35DataKelasCardsGrid');
        if (!grid) return;

        const kktp = Number(teacherProfile.kktp) || 75;
        const q = String(document.getElementById('v35HeaderSearchInput')?.value || '').trim().toLowerCase();
        const allowed = getAllowedClasses();
        const attStats = computeSiGuruRealAttendanceStats(allowed);

        const filteredClasses = allowed.filter(cKey => {
            if (!q) return true;
            const list = studentsByClass[cKey] || [];
            const matchStu = list.some(s => String(s.name || '').toLowerCase().includes(q));
            return (`kelas ${cKey}`).includes(q) || matchStu;
        });

        grid.innerHTML = filteredClasses.map((cKey, idx) => {
            const c = Number(cKey);
            const list = studentsByClass[cKey] || [];
            const total = list.length;
            const lCnt = list.filter(s => (s.gender || '').toUpperCase() === 'L').length;
            const pCnt = list.filter(s => (s.gender || '').toUpperCase() === 'P').length;
            const clsAtt = attStats.perClass[String(cKey)] || { hasData: false, effectivePct: 0, histSessions: 0 };
            const attPct = clsAtt.hasData ? clsAtt.effectivePct : 0;
            const attLabel = clsAtt.hasData ? `${attPct}%${clsAtt.histSessions > 0 ? ` (${clsAtt.histSessions} sesi)` : ''}` : 'Belum Absen';

            const scores = list.map(s => calcStudentFinalScore(s, cKey)).filter(v => v !== null);
            const passCnt = scores.filter(sc => sc >= kktp).length;
            const passPct = scores.length > 0 ? Math.round((passCnt / scores.length) * 100) : 0;
            const passLabel = scores.length > 0 ? `${passPct}% (${passCnt}/${scores.length})` : 'Belum Dinilai';
            const fase = c <= 2 ? 'Fase A' : c <= 4 ? 'Fase B' : 'Fase C';

            return `
                <div class="v35-animate-in v35-hover-lift bg-white rounded-2xl p-5 border border-slate-200/70 shadow-[0_4px_20px_-2px_rgba(11,20,55,0.04)] flex flex-col justify-between gap-4" style="animation-delay: ${idx * 0.05}s">
                    <div class="flex items-start justify-between gap-3">
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-2xl bg-[#0B1437] text-white font-black text-base flex items-center justify-center shadow-sm">
                                K${c}
                            </div>
                            <div>
                                <div class="flex items-center gap-1.5">
                                    <h3 class="text-base font-extrabold text-slate-900">Kelas ${c}</h3>
                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">${fase}</span>
                                </div>
                                <p class="text-xs text-slate-500 font-semibold mt-0.5">${total} Siswa Aktif (${lCnt} L • ${pCnt} P)</p>
                            </div>
                        </div>
                        <button type="button" onclick="openQuickJournalForClass('${c}')" class="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-extrabold cursor-pointer">
                            + Jurnal
                        </button>
                    </div>

                    <!-- Progress Bars -->
                    <div class="space-y-2.5 text-xs pt-1">
                        <div>
                            <div class="flex justify-between font-bold text-[11px] mb-1">
                                <span class="text-slate-600">Rata-rata Kehadiran Kelas</span>
                                <span class="${clsAtt.hasData ? 'text-emerald-700' : 'text-slate-400'} font-extrabold">${attLabel}</span>
                            </div>
                            <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div class="h-full rounded-full ${clsAtt.hasData ? 'bg-emerald-500' : 'bg-slate-300'} transition-all duration-500" style="width: ${attPct}%"></div>
                            </div>
                        </div>
                        <div>
                            <div class="flex justify-between font-bold text-[11px] mb-1">
                                <span class="text-slate-600">Ketuntasan Capaian Nilai (≥${kktp})</span>
                                <span class="${scores.length > 0 ? 'text-blue-700' : 'text-slate-400'} font-extrabold">${passLabel}</span>
                            </div>
                            <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div class="h-full rounded-full ${scores.length > 0 ? 'bg-blue-600' : 'bg-slate-300'} transition-all duration-500" style="width: ${passPct}%"></div>
                            </div>
                        </div>
                    </div>

                    <div class="pt-3 border-t border-slate-100 grid grid-cols-3 gap-1.5 text-[11px] font-extrabold">
                        <button type="button" onclick="setActiveClass('${c}', 'siswa')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-center cursor-pointer">Data Siswa</button>
                        <button type="button" onclick="setActiveClass('${c}', 'absensi')" class="py-2 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-center cursor-pointer">Absen QR</button>
                        <button type="button" onclick="setActiveClass('${c}', 'nilai')" class="py-2 px-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-center cursor-pointer">Input Nilai</button>
                    </div>
                </div>
            `;
        }).join('');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function handleV35HeaderSearch(val) {
        const q = String(val || '').trim();
        if (activeV35SubView === 'perangkat') {
            renderV35PerangkatGallery();
        } else if (activeV35SubView === 'datakelas') {
            renderV35DataKelasCards();
        } else if (q.length >= 2) {
            if (q.toLowerCase().includes('modul') || q.toLowerCase().includes('cp') || q.toLowerCase().includes('fase')) {
                switchV35DashboardSubView('perangkat');
            } else {
                switchV35DashboardSubView('datakelas');
            }
        }
    }
