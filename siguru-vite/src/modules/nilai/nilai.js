    // =========================================================================
    // 7. MODUL DAFTAR NILAI PER HARI / PER ULANGAN HARIAN & REKAP RAPOR
    // =========================================================================
    function switchNilaiSubMode(mode) {
        const viewHarian = document.getElementById('nilaiSubViewHarian');
        const viewRekap = document.getElementById('nilaiSubViewRekap');
        const btnHarian = document.getElementById('btnModeNilaiHarian');
        const btnRekap = document.getElementById('btnModeNilaiRekap');

        if (mode === 'rekap') {
            viewHarian.classList.add('hidden');
            viewRekap.classList.remove('hidden');
            triggerSheetEntranceAnimation(viewRekap, false);
            btnRekap.className = 'px-3.5 py-2 rounded-xl bg-[#3b36e0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer';
            btnHarian.className = 'px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer';
        } else {
            viewRekap.classList.add('hidden');
            viewHarian.classList.remove('hidden');
            triggerSheetEntranceAnimation(viewHarian, false);
            btnHarian.className = 'px-3.5 py-2 rounded-xl bg-[#3b36e0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer';
            btnRekap.className = 'px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer';
        }
    }

    function getCategoryMeta(cat) {
        if (cat === 'PRAKTIK_HARIAN') return { label: 'PRAKTIK HARIAN (UNJUK KERJA)', badgeCls: 'bg-emerald-100 text-emerald-800', short: 'Praktik Harian' };
        if (cat === 'STS') return { label: 'SUMATIF TENGAH SEMESTER (STS)', badgeCls: 'bg-amber-100 text-amber-800', short: 'STS' };
        if (cat === 'SAS') return { label: 'SUMATIF AKHIR SEMESTER (SAS)', badgeCls: 'bg-purple-100 text-purple-800', short: 'SAS' };
        return { label: 'PENILAIAN HARIAN (ULANGAN)', badgeCls: 'bg-blue-100 text-blue-800', short: 'Penilaian Harian' };
    }

    function getActiveOrPendingSession() {
        const curSem = getActiveSemesterCode();
        if (activeDailySessionId) {
            const found = dailyAssessmentLogs.find(l => l.id === activeDailySessionId && String(l.kelas) === String(activeClass) && String(l.semester || '1') === curSem);
            if (found) return found;
        }
        return null;
    }

    function handleDailyCategoryChange() {
        const cat = document.getElementById('dailyNilaiCategory').value;
        const actEl = document.getElementById('dailyNilaiActivityName');
        const curSem = getActiveSemesterCode();
        const sameCatCount = dailyAssessmentLogs.filter(l => String(l.kelas) === String(activeClass) && l.category === cat && String(l.semester || '1') === curSem).length + 1;
        if (cat === 'ULANGAN_HARIAN') actEl.value = `Ulangan ke ${sameCatCount}`;
        else if (cat === 'PRAKTIK_HARIAN') actEl.value = `Praktik ke ${sameCatCount}`;
        else if (cat === 'STS') actEl.value = 'STS';
        else actEl.value = 'SAS';
        activeDailySessionId = null;
        renderNilaiModule();
    }

    function resetNewAssessmentSessionForm() {
        activeDailySessionId = null;
        const dDateEl = document.getElementById('dailyNilaiDate');
        if (dDateEl) dDateEl.value = new Date().toISOString().slice(0, 10);
        document.getElementById('dailyNilaiTopic').value = '';
        handleDailyCategoryChange();
        showToast('Siap membuat kegiatan penilaian baru dengan kolom nilai kosong.');
    }

    function ensureCurrentDailySession() {
        let sess = getActiveOrPendingSession();
        if (sess) return sess;

        const cat = document.getElementById('dailyNilaiCategory')?.value || 'ULANGAN_HARIAN';
        const date = document.getElementById('dailyNilaiDate')?.value || new Date().toISOString().slice(0, 10);
        const activityName = document.getElementById('dailyNilaiActivityName')?.value.trim() || getCategoryMeta(cat).short;
        const topic = document.getElementById('dailyNilaiTopic')?.value.trim() || '-';
        const curSem = getActiveSemesterCode();

        sess = {
            id: 'log-' + Date.now(),
            date,
            semester: curSem,
            kelas: String(activeClass),
            mapel: teacherProfile.shortSubject,
            category: cat,
            activityName,
            topic,
            scores: {}
        };
        dailyAssessmentLogs.unshift(sess);
        activeDailySessionId = sess.id;
        return sess;
    }

    function loadOrCreateDailyAssessmentSession() {
        const cat = document.getElementById('dailyNilaiCategory').value;
        const date = document.getElementById('dailyNilaiDate').value || new Date().toISOString().slice(0, 10);
        const activityName = document.getElementById('dailyNilaiActivityName').value.trim() || getCategoryMeta(cat).short;
        const topic = document.getElementById('dailyNilaiTopic').value.trim() || '-';
        const curSem = getActiveSemesterCode();

        let existing = dailyAssessmentLogs.find(l =>
            String(l.kelas) === String(activeClass) &&
            String(l.semester || '1') === curSem &&
            l.category === cat &&
            l.date === date &&
            (l.activityName || '').toLowerCase() === activityName.toLowerCase()
        );
        if (!existing) {
            existing = {
                id: 'log-' + Date.now(),
                date,
                semester: curSem,
                kelas: String(activeClass),
                mapel: teacherProfile.shortSubject,
                category: cat,
                activityName,
                topic,
                scores: {}
            };
            dailyAssessmentLogs.unshift(existing);
        } else {
            existing.topic = topic;
        }
        activeDailySessionId = existing.id;
        saveTeacherState();
        renderNilaiModule();
        showToast(`Form nilai kosong siap diisi: ${activityName} (${topic})!`);
    }

    function renderNilaiModule() {
        syncAllClassDropdowns();
        const curSem = getActiveSemesterCode();
        const semLbl = curSem === '2' ? 'Semester 2 (Genap)' : 'Semester 1 (Ganjil)';
        document.getElementById('nilaiActiveClassLabel').textContent = `Kelas ${activeClass} (${teacherProfile.shortSubject} • ${semLbl})`;
        const hc = document.getElementById('histClassSpan');
        if (hc) hc.textContent = `${activeClass} (${semLbl})`;

        const dDateEl = document.getElementById('dailyNilaiDate');
        if (dDateEl && !dDateEl.value) {
            dDateEl.value = new Date().toISOString().slice(0, 10);
        }

        const sess = getActiveOrPendingSession();
        const activeCat = sess ? sess.category : (document.getElementById('dailyNilaiCategory')?.value || 'ULANGAN_HARIAN');
        const activeActName = sess ? sess.activityName : (document.getElementById('dailyNilaiActivityName')?.value.trim() || 'Ulangan ke 1');
        const activeTopic = sess ? sess.topic : (document.getElementById('dailyNilaiTopic')?.value.trim() || '-');
        const dateVal = sess ? sess.date : (dDateEl?.value || new Date().toISOString().slice(0, 10));

        const catMeta = getCategoryMeta(activeCat);
        const badgeEl = document.getElementById('dailyAssessmentCatBadge');
        if (badgeEl) {
            badgeEl.textContent = `${catMeta.label} • ${semLbl.toUpperCase()}`;
            badgeEl.className = `inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black mb-1 ${catMeta.badgeCls}`;
        }
        document.getElementById('dailyAssessmentTableTitle').textContent = `${activeActName} • Materi: ${activeTopic || '-'} (Kelas ${activeClass})`;
        document.getElementById('dailyAssessmentTableSub').textContent = `Tanggal: ${dateVal} • ${semLbl} • Mapel: ${teacherProfile.shortSubject}`;

        const list = studentsByClass[activeClass] || [];

        const dailyRowsEl = document.getElementById('dailyNilaiStudentRows');
        if (dailyRowsEl) {
            if (list.length === 0) {
                dailyRowsEl.innerHTML = `<div class="py-8 text-center text-xs text-slate-400">Belum ada siswa di Kelas ${activeClass}.</div>`;
            } else {
                dailyRowsEl.innerHTML = list.map((s, idx) => {
                    const currentVal = (sess && sess.scores && sess.scores[s.id] !== undefined && sess.scores[s.id] !== null) ? sess.scores[s.id] : '';
                    return `
                        <div class="grid grid-cols-12 items-center px-4 py-2.5 hover:bg-slate-50 transition">
                            <div class="col-span-8 pr-3">
                                <p class="text-xs sm:text-[13px] font-bold text-slate-800 uppercase">${idx + 1}. ${s.name}</p>
                            </div>
                            <div class="col-span-4">
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value="${currentVal}"
                                    onchange="updateDailySessionStudentScore('${s.id}', this.value)"
                                    class="w-full text-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-extrabold text-slate-800 focus:border-[#3b36e0] focus:outline-none"
                                    placeholder="-"
                                >
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }

        const histEl = document.getElementById('dailyAssessmentHistoryBox');
        if (histEl) {
            const filterCat = document.getElementById('dailyHistoryFilterCat')?.value || 'ALL';
            const classLogs = dailyAssessmentLogs.filter(l => String(l.kelas) === String(activeClass) && String(l.semester || '1') === curSem && (filterCat === 'ALL' || l.category === filterCat));
            if (classLogs.length === 0) {
                histEl.innerHTML = `<div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-center">Belum ada kegiatan penilaian tersimpan di Kelas ${activeClass}. Ketik kegiatan &amp; nilai lalu klik Simpan.</div>`;
            } else {
                histEl.innerHTML = classLogs.map(log => {
                    const meta = getCategoryMeta(log.category);
                    const filledCnt = log.scores ? Object.values(log.scores).filter(v => v !== null && v !== '' && v !== undefined).length : 0;
                    const isActive = sess && sess.id === log.id;
                    return `
                        <div class="p-2.5 rounded-xl ${isActive ? 'bg-indigo-50 border-indigo-400' : 'bg-slate-50 hover:bg-indigo-50/50 border-slate-200'} border flex items-center justify-between gap-2 transition">
                            <div onclick="openDailyAssessmentLog('${log.id}')" class="flex-1 min-w-0 cursor-pointer">
                                <div class="flex items-center gap-1.5 flex-wrap">
                                    <span class="px-2 py-0.5 rounded-full text-[9px] font-black ${meta.badgeCls}">${meta.short}</span>
                                    <span class="font-extrabold text-slate-800 truncate">${log.activityName || '-'}</span>
                                </div>
                                <p class="text-[11px] text-slate-500 truncate mt-0.5">${log.date} • Materi: <b>${log.topic || '-'}</b> (${filledCnt}/${list.length} dinilai)</p>
                            </div>
                            <button type="button" onclick="deleteDailyAssessmentLog('${log.id}')" class="px-2 py-1 rounded-lg text-rose-500 hover:bg-rose-100 text-xs font-bold cursor-pointer" title="Hapus Sesi Nilai Ini">✕</button>
                        </div>
                    `;
                }).join('');
            }
        }

        const tbody = document.getElementById('nilaiTableBody');
        const kktp = Number(teacherProfile.kktp) || 75;

        if (list.length === 0) {
            document.getElementById('gradeStatCount').textContent = '0 Siswa';
            document.getElementById('gradeStatAvg').textContent = '—';
            document.getElementById('gradeStatMinMax').textContent = '— / —';
            document.getElementById('gradeStatPass').textContent = '—';
            tbody.innerHTML = `<tr><td colspan="9" class="py-8 text-center text-slate-400">Belum ada siswa di Kelas ${activeClass}.</td></tr>`;
            return;
        }

        const validScores = list.map(s => calcStudentFinalScore(s, activeClass)).filter(v => v !== null);
        const avg = validScores.length ? (validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(1) : '—';
        const max = validScores.length ? Math.max(...validScores) : '—';
        const min = validScores.length ? Math.min(...validScores) : '—';
        const passCount = validScores.filter(sc => sc >= kktp).length;
        const passPct = validScores.length ? Math.round((passCount / validScores.length) * 100) : 0;

        document.getElementById('gradeStatCount').textContent = `${list.length} Siswa`;
        document.getElementById('gradeStatAvg').textContent = validScores.length ? `${avg}%` : '—';
        document.getElementById('gradeStatMinMax').textContent = `${max} / ${min}`;
        document.getElementById('gradeStatPass').textContent = validScores.length ? `${passPct}% (${passCount}/${validScores.length})` : 'Belum Dinilai';

        tbody.innerHTML = list.map((s, i) => {
            const st = getStudentCategoryStats(s, activeClass);
            const finalScore = calcStudentFinalScore(s, activeClass);
            const pred = getScorePredicate(finalScore);
            return `
                <tr class="hover:bg-slate-50 transition">
                    <td class="py-2 px-3 text-center font-bold text-slate-500 border-r border-slate-200">${i + 1}</td>
                    <td class="py-2 px-3 font-bold text-slate-800 border-r border-slate-200">${s.name}</td>
                    <td class="p-2 text-center border-r border-slate-200 font-extrabold text-blue-800 bg-blue-50/30">
                        ${st.uhAvg !== null ? st.uhAvg : '<span class="text-slate-400 font-normal">—</span>'}
                        ${st.uhCount > 0 ? `<span class="block text-[9px] text-slate-500 font-normal">(${st.uhCount} ulangan)</span>` : ''}
                    </td>
                    <td class="p-2 text-center border-r border-slate-200 font-extrabold text-emerald-800 bg-emerald-50/40">
                        ${st.prakAvg !== null ? st.prakAvg : '<span class="text-slate-400 font-normal">—</span>'}
                        ${st.prakCount > 0 ? `<span class="block text-[9px] text-slate-500 font-normal">(${st.prakCount} praktik)</span>` : ''}
                    </td>
                    <td class="p-1.5 text-center bg-blue-50/20">
                        <input type="number" min="0" max="100" placeholder="-" value="${st.sts ?? ''}" onchange="updateStudentGrade('${activeClass}','${s.id}','sts',this.value)" class="w-14 text-center py-1 rounded border border-blue-200 bg-white font-semibold text-blue-900">
                    </td>
                    <td class="p-1.5 text-center border-r border-slate-200 bg-blue-50/20">
                        <input type="number" min="0" max="100" placeholder="-" value="${st.sas ?? ''}" onchange="updateStudentGrade('${activeClass}','${s.id}','sas',this.value)" class="w-14 text-center py-1 rounded border border-blue-200 bg-white font-semibold text-blue-900">
                    </td>
                    <td class="py-2 px-3 text-center font-black text-sm text-purple-900 bg-purple-50/60">${finalScore !== null ? finalScore : '—'}</td>
                    <td class="py-2 px-2 text-center">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${pred.badge}">${pred.short}</span>
                    </td>
                    <td class="p-1.5">
                        <input type="text" placeholder="Deskripsi capaian..." value="${(s.desc || '').replace(/"/g, '&quot;')}" onchange="updateStudentGrade('${activeClass}','${s.id}','desc',this.value)" class="w-full px-2 py-1 rounded border border-transparent hover:border-slate-300 focus:border-blue-500 text-[11px] text-slate-700 bg-transparent focus:bg-white">
                    </td>
                </tr>
            `;
        }).join('');
    }

    function updateDailySessionStudentScore(studentId, val) {
        const sess = ensureCurrentDailySession();
        if (!sess.scores) sess.scores = {};
        if (val === '' || val === null || val === undefined) {
            delete sess.scores[studentId];
        } else {
            sess.scores[studentId] = Math.min(100, Math.max(0, Number(val) || 0));
        }
        saveTeacherState();
        renderOverviewDashboard();
    }

    function clearCurrentSessionGrades() {
        const sess = getActiveOrPendingSession();
        if (sess) sess.scores = {};
        saveTeacherState();
        renderAll();
        showToast('Kolom nilai pada sesi kegiatan ini dikosongkan.');
    }

    function clearClassGrades() {
        if (!confirm(`Kosongkan seluruh nilai siswa & riwayat ulangan di Kelas ${activeClass}?`)) return;
        (studentsByClass[activeClass] || []).forEach(s => {
            s.tp1 = null; s.tp2 = null; s.tp3 = null; s.tp4 = null;
            s.praktik = null; s.sts = null; s.sas = null; s.desc = '';
        });
        dailyAssessmentLogs = dailyAssessmentLogs.filter(l => String(l.kelas) !== String(activeClass));
        activeDailySessionId = null;
        saveTeacherState();
        renderAll();
        showToast(`Semua nilai siswa Kelas ${activeClass} dikosongkan.`);
    }

    function setAllDailyScorePreset(scoreVal) {
        const val = Math.min(100, Math.max(0, Number(scoreVal) || 0));
        const sess = ensureCurrentDailySession();
        if (!sess.scores) sess.scores = {};
        (studentsByClass[activeClass] || []).forEach(s => { sess.scores[s.id] = val; });
        saveTeacherState();
        renderAll();
        showToast(`Nilai ${sess.activityName} Kelas ${activeClass} diisi ${val} semua.`);
    }

    function setAllDailyScore85() {
        setAllDailyScorePreset(85);
    }

    function saveDailyAssessmentScores() {
        const cat = document.getElementById('dailyNilaiCategory').value;
        const date = document.getElementById('dailyNilaiDate').value || new Date().toISOString().slice(0, 10);
        const activityName = document.getElementById('dailyNilaiActivityName').value.trim() || getCategoryMeta(cat).short;
        const topic = document.getElementById('dailyNilaiTopic').value.trim() || '-';

        const sess = ensureCurrentDailySession();
        sess.category = cat;
        sess.date = date;
        sess.activityName = activityName;
        sess.topic = topic;
        sess.mapel = teacherProfile.shortSubject;

        if (cat === 'STS' || cat === 'SAS') {
            const targetKey = cat === 'STS' ? 'sts' : 'sas';
            (studentsByClass[activeClass] || []).forEach(s => {
                if (sess.scores && sess.scores[s.id] !== undefined) {
                    s[targetKey] = sess.scores[s.id];
                }
            });
        }

        saveTeacherState();
        renderAll();
        showToast(`${getCategoryMeta(cat).short}: "${activityName}" (Materi: ${topic}) berhasil disimpan!`);
    }

    function openDailyAssessmentLog(logId) {
        const log = dailyAssessmentLogs.find(l => l.id === logId);
        if (!log) return;
        activeClass = String(log.kelas);
        activeDailySessionId = log.id;
        document.getElementById('dailyNilaiCategory').value = log.category || 'ULANGAN_HARIAN';
        document.getElementById('dailyNilaiDate').value = log.date;
        document.getElementById('dailyNilaiActivityName').value = log.activityName || '';
        document.getElementById('dailyNilaiTopic').value = log.topic || '';
        syncAllClassDropdowns();
        renderAll();
        showToast(`Membuka nilai ${log.activityName} (${log.topic})`);
    }

    function deleteDailyAssessmentLog(logId) {
        if (!confirm('Hapus riwayat kegiatan penilaian ini?')) return;
        dailyAssessmentLogs = dailyAssessmentLogs.filter(l => l.id !== logId);
        if (activeDailySessionId === logId) activeDailySessionId = null;
        saveTeacherState();
        renderAll();
        showToast('Kegiatan penilaian dihapus.');
    }

    function updateStudentGrade(cls, id, field, val) {
        const list = studentsByClass[String(cls)] || [];
        const s = list.find(item => item.id === id);
        if (!s) return;
        if (field === 'desc') {
            s.desc = val;
        } else {
            const cleanVal = (val === '' || val === null || val === undefined) ? null : Math.min(100, Math.max(0, Number(val) || 0));
            s[field] = cleanVal;
            if (field === 'sts' || field === 'sas') {
                const cat = field.toUpperCase();
                const sess = dailyAssessmentLogs.find(l => String(l.kelas) === String(cls) && l.category === cat);
                if (sess) {
                    if (!sess.scores) sess.scores = {};
                    if (cleanVal === null) delete sess.scores[s.id];
                    else sess.scores[s.id] = cleanVal;
                }
            }
        }
        saveTeacherState();
        renderAll();
    }

    function updateActiveSubject(val) {
        if (!val.trim()) return;
        teacherProfile.shortSubject = val.trim();
        teacherProfile.subjectName = val.trim();
        saveTeacherState();
        renderAll();
        showToast(`Mata pelajaran aktif diperbarui menjadi ${teacherProfile.shortSubject}`);
    }

    function updateKktp(val) {
        teacherProfile.kktp = Number(val) || 75;
        saveTeacherState();
        renderAll();
        showToast(`Batas KKTP diperbarui menjadi ${teacherProfile.kktp}`);
    }

    function generateClassDescriptionsWithAI() {
        const list = studentsByClass[activeClass] || [];
        const subj = teacherProfile.shortSubject;
        const kktp = Number(teacherProfile.kktp) || 75;
        list.forEach(s => {
            const finalScore = calcStudentFinalScore(s, activeClass);
            if (finalScore === null) {
                s.desc = '';
            } else if (finalScore >= 90) {
                s.desc = `Sangat mahir dan konsisten dalam menguasai seluruh Tujuan Pembelajaran serta praktik ${subj} Kelas ${activeClass} dengan sikap sportif dan mandiri.`;
            } else if (finalScore >= kktp) {
                s.desc = `Menunjukkan penguasaan yang baik pada konsep dan keterampilan praktik ${subj} Kelas ${activeClass}, serta aktif bekerja sama di kelas.`;
            } else {
                s.desc = `Mampu memahami materi dasar ${subj} Kelas ${activeClass}, namun masih memerlukan penguatan latihan berulang pada ketepatan praktik.`;
            }
        });
        saveTeacherState();
        renderNilaiModule();
        showToast(`Deskripsi capaian rapor Kelas ${activeClass} berhasil disusun otomatis oleh AI!`);
    }

    function exportGradesToExcel() {
        const list = studentsByClass[activeClass] || [];
        const kktp = Number(teacherProfile.kktp) || 75;
        const uhSessions = dailyAssessmentLogs.filter(l => String(l.kelas) === String(activeClass) && l.category === 'ULANGAN_HARIAN');
        const prakSessions = dailyAssessmentLogs.filter(l => String(l.kelas) === String(activeClass) && l.category === 'PRAKTIK_HARIAN');

        const header = [
            'No', 'NIS', 'NISN', 'Nama Siswa', 'Status Absen',
            ...uhSessions.map(l => `PH: ${l.activityName} (${l.topic} - ${l.date})`),
            'Rata-rata Penilaian Harian',
            ...prakSessions.map(l => `Praktik: ${l.activityName} (${l.topic} - ${l.date})`),
            'Rata-rata Praktik Harian',
            'STS', 'SAS', 'Nilai Akhir', 'Predikat', `Ketuntasan (KKTP ${kktp})`, 'Deskripsi Capaian Rapor'
        ];

        const rows = [
            [`DAFTAR NILAI LENGKAP KELAS ${activeClass} — ${teacherProfile.schoolName.toUpperCase()}`],
            [`Mata Pelajaran: ${teacherProfile.subjectName}`, '', `Guru: ${teacherProfile.teacherName}`, '', `Tahun Ajaran: ${teacherProfile.academicYear}`],
            [],
            header
        ];

        list.forEach((s, i) => {
            const st = getStudentCategoryStats(s, activeClass);
            const finalScore = calcStudentFinalScore(s, activeClass);
            const pred = getScorePredicate(finalScore).letter;
            const tuntas = finalScore === null ? '-' : (finalScore >= kktp ? 'Tuntas' : 'Perlu Bimbingan');

            rows.push([
                i + 1,
                s.nis || '',
                s.nisn || '',
                s.name || '',
                getAttendanceBadge(s.attendance || '-').label,
                ...uhSessions.map(l => (l.scores && l.scores[s.id] !== undefined) ? l.scores[s.id] : ''),
                st.uhAvg ?? '',
                ...prakSessions.map(l => (l.scores && l.scores[s.id] !== undefined) ? l.scores[s.id] : ''),
                st.prakAvg ?? '',
                st.sts ?? '',
                st.sas ?? '',
                finalScore ?? '',
                pred,
                tuntas,
                s.desc || ''
            ]);
        });

        const widths = [
            6, 12, 15, 28, 14,
            ...uhSessions.map(() => 24),
            20,
            ...prakSessions.map(() => 24),
            20,
            10, 10, 14, 18, 18, 42
        ];

        exportAoAToExcel(`Daftar_Nilai_Rapi_Kelas_${activeClass}_${teacherProfile.shortSubject.replace(/\s+/g, '_')}.xlsx`, `Nilai Kelas ${activeClass}`, rows, widths);
        showToast(`Daftar Nilai Kelas ${activeClass} (.xlsx) berhasil diunduh dengan kolom rapi!`);
    }

    function exportGradesToCsv() {
        exportGradesToExcel();
    }
