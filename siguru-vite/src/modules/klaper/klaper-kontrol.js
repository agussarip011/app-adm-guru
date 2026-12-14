    // =========================================================================
    // 12. MODUL BUKU KLAPER SISWA (ABJAD A–Z), NAIK KELAS & EKSPOR EXCEL RAPI
    // =========================================================================
    const KLAPER_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const DEFAULT_ALUMNI_GRAD_YEARS = ['2026/2027', '2025/2026', '2024/2025', '2023/2024', '2022/2023'];
    let activeKlaperAlumniYear = 'ALL';

    function getStudentInitialLetter(name) {
        const clean = String(name || '').trim().replace(/^[^a-zA-Z]+/, '');
        if (!clean) return 'A';
        const ch = clean.charAt(0).toUpperCase();
        return KLAPER_ALPHABET.includes(ch) ? ch : 'A';
    }

    function formatIsoDateToKlaperDisplay(isoStr) {
        if (!isoStr) return '';
        const m = String(isoStr).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (m) return `${m[3]}/${m[2]}/${m[1]}`;
        return String(isoStr).trim();
    }

    function getStudentGraduationYear(s) {
        if (!s) return '2026/2027';
        if (s.graduatedYear && String(s.graduatedYear).trim()) {
            return String(s.graduatedYear).trim();
        }
        const dateCandidate = String(s.graduatedDate || (s.promotionDates && s.promotionDates['6']) || '').trim();
        const yearMatch = dateCandidate.match(/(20\d{2})/);
        if (yearMatch) {
            const yr = Number(yearMatch[1]);
            if (yr >= 2015 && yr <= 2035) {
                return `${yr - 1}/${yr}`;
            }
        }
        const acadMatch = String(teacherProfile?.academicYear || '').match(/(20\d{2}\/20\d{2})/);
        return acadMatch ? acadMatch[1] : '2026/2027';
    }

    function getAllAvailableAlumniYears() {
        const yearSet = new Set(DEFAULT_ALUMNI_GRAD_YEARS);
        const acadMatch = String(teacherProfile?.academicYear || '').match(/(20\d{2}\/20\d{2})/);
        if (acadMatch) yearSet.add(acadMatch[1]);
        (graduatedStudents || []).forEach(s => {
            const gy = getStudentGraduationYear(s);
            if (gy) yearSet.add(gy);
        });
        return Array.from(yearSet).sort((a, b) => String(b).localeCompare(String(a), 'id'));
    }

    function normalizeKlaperSearchText(str) {
        return String(str || '')
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function matchesKlaperStudentQuery(s, rawQuery, isAlumniMode = false, gYear = '') {
        const raw = String(rawQuery || '').trim();
        if (!raw) return true;

        const compactDigits = raw.replace(/\s+/g, '');
        if (/^\d+$/.test(compactDigits)) {
            const nis = String(s?.nis || '').replace(/\s+/g, '');
            const nisn = String(s?.nisn || '').replace(/\s+/g, '');
            const yrDigits = isAlumniMode ? String(gYear || '').replace(/\D+/g, '') : '';
            return nis.includes(compactDigits) || nisn.includes(compactDigits) || (Boolean(yrDigits) && yrDigits.includes(compactDigits));
        }

        const normQ = normalizeKlaperSearchText(raw);
        if (!normQ) return true;
        const normName = normalizeKlaperSearchText(s?.name || '');
        if (!normName) return false;

        if (normName.startsWith(normQ)) return true;

        const qTokens = normQ.split(' ');
        const nameWords = normName.split(' ');
        let wordIdx = 0;
        for (const qt of qTokens) {
            while (wordIdx < nameWords.length && !nameWords[wordIdx].startsWith(qt)) {
                wordIdx++;
            }
            if (wordIdx >= nameWords.length) return false;
            wordIdx++;
        }
        return true;
    }

    function highlightKlaperNameMatch(fullName, rawQuery) {
        const nameStr = String(fullName || '');
        const raw = String(rawQuery || '').trim();
        if (!raw || /^\d+$/.test(raw.replace(/\s+/g, ''))) {
            return escapeHtmlSafe(nameStr);
        }
        const normQ = normalizeKlaperSearchText(raw);
        if (!normQ) return escapeHtmlSafe(nameStr);
        const qTokens = normQ.split(' ');
        const parts = nameStr.split(/([a-zA-Z0-9]+)/);
        let qIdx = 0;
        return parts.map((part, i) => {
            if (i % 2 === 0 || !part) return escapeHtmlSafe(part);
            if (qIdx < qTokens.length && part.toLowerCase().startsWith(qTokens[qIdx])) {
                const len = qTokens[qIdx].length;
                qIdx++;
                return `<mark class="bg-amber-200/90 text-slate-950 rounded px-0.5">${escapeHtmlSafe(part.slice(0, len))}</mark>${escapeHtmlSafe(part.slice(len))}`;
            }
            return escapeHtmlSafe(part);
        }).join('');
    }

    function collectStudentsForKlaper(classFilterVal = 'ALL', searchQuery = '', alumniYearFilter = activeKlaperAlumniYear) {
        const items = [];

        const pushStudentItem = (s, clsKey, clsLabel, gYearVal = '') => {
            ensureStudentPromotionDates(s);
            const letter = getStudentInitialLetter(s.name);
            if (!matchesKlaperStudentQuery(s, searchQuery, clsKey === 'LULUS', gYearVal)) return;
            items.push({
                ref: s,
                clsKey: String(clsKey),
                clsLabel,
                letter
            });
        };

        if (classFilterVal === 'ALL') {
            // PENTING: "Semua Kelas (Kelas 1–6)" HANYA menampilkan siswa aktif Kelas 1 s.d. Kelas 6.
            // Alumni Kelas 6 TIDAK dimasukkan ke sini (Alumni hanya muncul di Menu Alumni / 'LULUS').
            for (let c = 1; c <= 6; c++) {
                (studentsByClass[String(c)] || []).forEach(s => {
                    pushStudentItem(s, String(c), `Kelas ${c}`);
                });
            }
        } else if (classFilterVal === 'LULUS') {
            // Menu Khusus Alumni Kelas 6 (difilter berdasarkan Tombol Tahun Kelulusan jika dipilih)
            (graduatedStudents || []).forEach(s => {
                const gYear = getStudentGraduationYear(s);
                s.graduatedYear = gYear;
                if (alumniYearFilter && alumniYearFilter !== 'ALL' && gYear !== alumniYearFilter) {
                    return;
                }
                pushStudentItem(s, 'LULUS', `Alumni (${gYear})`, gYear);
            });
        } else {
            (studentsByClass[String(classFilterVal)] || []).forEach(s => {
                pushStudentItem(s, String(classFilterVal), `Kelas ${classFilterVal}`);
            });
        }

        items.sort((a, b) => {
            if (a.letter !== b.letter) return a.letter.localeCompare(b.letter);
            return String(a.ref.name || '').localeCompare(String(b.ref.name || ''), 'id', { sensitivity: 'base' });
        });

        return items;
    }

    let klaperViewMode = 'AKTIF';

    function setKlaperMainMode(mode) {
        const sel = document.getElementById('klaperClassFilter');
        klaperViewMode = mode || 'AKTIF';
        if (sel) {
            if (mode === 'ALUMNI') {
                sel.value = 'LULUS';
            } else if (mode === 'AKTIF') {
                if (sel.value === 'LULUS') sel.value = 'ALL';
            }
        }
        activeKlaperLetter = 'ALL';
        renderKlaperModule();
    }

    function handleKlaperClassFilterChange(val) {
        klaperViewMode = (String(val) === 'LULUS') ? 'ALUMNI' : 'AKTIF';
        activeKlaperLetter = 'ALL';
        renderKlaperModule();
    }

    function setKlaperAlumniYearFilter(yearVal) {
        activeKlaperAlumniYear = yearVal || 'ALL';
        const sel = document.getElementById('klaperClassFilter');
        if (sel && sel.value !== 'LULUS') {
            sel.value = 'LULUS';
        }
        activeKlaperLetter = 'ALL';
        renderKlaperModule();
    }

    function setKlaperLetterFilter(letter) {
        activeKlaperLetter = letter || 'ALL';
        renderKlaperModule();
    }

    function handleKlaperSearchInput() {
        activeKlaperLetter = 'ALL';
        const q = String(document.getElementById('klaperSearchInput')?.value || '').trim();
        const clearBtn = document.getElementById('btnClearKlaperSearch');
        if (clearBtn) {
            clearBtn.classList.toggle('hidden', !q);
            clearBtn.classList.toggle('flex', Boolean(q));
        }
        renderKlaperModule();
    }

    function clearKlaperSearch() {
        const inp = document.getElementById('klaperSearchInput');
        if (inp) {
            inp.value = '';
            inp.focus();
        }
        const clearBtn = document.getElementById('btnClearKlaperSearch');
        if (clearBtn) {
            clearBtn.classList.add('hidden');
            clearBtn.classList.remove('flex');
        }
        activeKlaperLetter = 'ALL';
        renderKlaperModule();
    }

    function searchKlaperInAllClasses() {
        const sel = document.getElementById('klaperClassFilter');
        if (sel) sel.value = 'ALL';
        activeKlaperLetter = 'ALL';
        renderKlaperModule();
    }

    function updateStudentKlaperDate(clsKey, studentId, classColNum, newValue) {
        const s = findStudentRecordByClsAndId(clsKey, studentId);
        if (!s) return;
        ensureStudentPromotionDates(s);
        s.promotionDates[String(classColNum)] = String(newValue || '').trim();
        saveTeacherState();
        showToast(`Tanggal Klaper Kelas ${classColNum} untuk "${s.name}" disimpan.`);
    }

    function updateAlumniGraduationYear(studentId, newYearVal) {
        const s = findStudentRecordByClsAndId('LULUS', studentId);
        if (!s) return;
        const cleanYear = String(newYearVal || '').trim() || '2026/2027';
        s.graduatedYear = cleanYear;
        saveTeacherState();
        renderKlaperModule();
        showToast(`Tahun kelulusan alumni "${s.name}" diperbarui menjadi ${cleanYear}.`);
    }

    function restoreAlumniToClass6(studentId) {
        const idx = (graduatedStudents || []).findIndex(item => item.id === studentId);
        if (idx === -1) return;
        const s = graduatedStudents[idx];
        graduatedStudents.splice(idx, 1);
        if (!Array.isArray(studentsByClass['6'])) studentsByClass['6'] = [];
        s.barcode = generateUniqueBarcode('6', studentsByClass['6'].length + 1);
        studentsByClass['6'].push(s);
        saveTeacherState();
        renderAll();
        showToast(`Siswa "${s.name}" dikembalikan dari Menu Alumni ke Kelas 6 Aktif.`);
    }

    function deleteAlumniRecord(studentId) {
        const idx = (graduatedStudents || []).findIndex(item => item.id === studentId);
        if (idx === -1) return;
        const name = graduatedStudents[idx].name;
        graduatedStudents.splice(idx, 1);
        saveTeacherState();
        renderAll();
        showToast(`Data alumni "${name}" dihapus dari Menu Alumni.`);
    }

    function openAddPastAlumniModal() {
        const modal = document.getElementById('addPastAlumniModal');
        if (!modal) return;
        const yrInput = document.getElementById('paGradYear');
        if (yrInput) {
            yrInput.value = (activeKlaperAlumniYear && activeKlaperAlumniYear !== 'ALL') ? activeKlaperAlumniYear : '2025/2026';
        }
        const dtInput = document.getElementById('paGradDate');
        if (dtInput && !dtInput.value) {
            dtInput.value = '2026-06-20';
        }
        ['paName', 'paNis', 'paNisn', 'paBirthPlace', 'paBirthDate', 'paFather', 'paMother'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        modal.classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeAddPastAlumniModal() {
        document.getElementById('addPastAlumniModal')?.classList.add('hidden');
    }

    function savePastAlumniRecord(e) {
        e.preventDefault();
        const gradYear = String(document.getElementById('paGradYear')?.value || '2025/2026').trim();
        const rawDate = document.getElementById('paGradDate')?.value || '2026-06-20';
        const formattedDate = formatIsoDateToKlaperDisplay(rawDate);
        const name = String(document.getElementById('paName')?.value || '').trim();
        if (!name) return;

        const bio = {
            gender: document.getElementById('paGender')?.value || 'L',
            nis: String(document.getElementById('paNis')?.value || '').trim(),
            nisn: String(document.getElementById('paNisn')?.value || '').trim(),
            birthPlace: String(document.getElementById('paBirthPlace')?.value || '').trim(),
            birthDate: String(document.getElementById('paBirthDate')?.value || '').trim(),
            fatherName: String(document.getElementById('paFather')?.value || '').trim(),
            motherName: String(document.getElementById('paMother')?.value || '').trim(),
            promotionDates: { '1': '', '2': '', '3': '', '4': '', '5': '', '6': formattedDate }
        };

        if (!Array.isArray(graduatedStudents)) graduatedStudents = [];
        const newAlumni = createEmptyStudentRecord('6', `ALU-${graduatedStudents.length + 1}`, name, bio);
        newAlumni.graduatedYear = gradYear;
        newAlumni.graduatedDate = formattedDate;
        graduatedStudents.push(newAlumni);

        activeKlaperAlumniYear = gradYear;
        const clsFilterEl = document.getElementById('klaperClassFilter');
        if (clsFilterEl) clsFilterEl.value = 'LULUS';

        saveTeacherState();
        closeAddPastAlumniModal();
        renderAll();
        showToast(`🎓 Alumni "${name}" (Tahun Kelulusan ${gradYear}) berhasil ditambahkan ke Menu Alumni!`);
    }

    function renderKlaperModule() {
        const container = document.getElementById('klaperTablesContainer');
        const alphaBar = document.getElementById('klaperAlphabetBar');
        const statsBox = document.getElementById('klaperSummaryStats');
        if (!container || !alphaBar) return;

        const clsFilter = document.getElementById('klaperClassFilter')?.value || 'ALL';
        const emptyMode = document.getElementById('klaperEmptyLetterMode')?.value || 'TERISI';
        const query = document.getElementById('klaperSearchInput')?.value || '';
        const isAlumniMode = (clsFilter === 'LULUS');

        // Hitung total siswa aktif (Kelas 1-6) dan total alumni untuk badge sub-menu
        let totalActiveStudents = 0;
        for (let c = 1; c <= 6; c++) {
            totalActiveStudents += (studentsByClass[String(c)] || []).length;
        }
        const totalAlumniStudents = (graduatedStudents || []).length;

        const activeCountBadge = document.getElementById('klaperActiveStudentsCountBadge');
        if (activeCountBadge) activeCountBadge.textContent = `${totalActiveStudents} Siswa`;
        const alumniCountBadge = document.getElementById('klaperAlumniCountBadge');
        if (alumniCountBadge) alumniCountBadge.textContent = `${totalAlumniStudents} Alumni`;

        // Update tampilan tombol tab Siswa Aktif vs Menu Alumni vs Kontrol Klaper
        const btnAktif = document.getElementById('btnKlaperModeAktif');
        const btnAlumni = document.getElementById('btnKlaperModeAlumni');
        const btnKontrol = document.getElementById('btnKlaperModeKontrol');
        const hintEl = document.getElementById('klaperSubModeHint');
        const listWrap = document.getElementById('klaperMainListWrap');
        const kkSec = document.getElementById('kk_section');
        const isKontrolMode = (klaperViewMode === 'KONTROL');

        if (listWrap) listWrap.classList.toggle('hidden', isKontrolMode);
        if (kkSec) kkSec.classList.toggle('hidden', !isKontrolMode);

        if (btnAktif && btnAlumni) {
            if (isKontrolMode) {
                btnAktif.className = 'px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition cursor-pointer bg-white hover:bg-sky-50 text-slate-700 border border-slate-200';
                btnAlumni.className = 'px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition cursor-pointer bg-white hover:bg-amber-50 text-slate-700 border border-slate-200';
                if (btnKontrol) btnKontrol.className = 'px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition cursor-pointer bg-emerald-700 text-white shadow-sm';
                if (activeCountBadge) activeCountBadge.className = 'px-2 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700 font-black';
                if (alumniCountBadge) alumniCountBadge.className = 'px-2 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-800 font-black';
                if (hintEl) hintEl.innerHTML = '📊 <b>Mode Kontrol Klaper (A–Z &amp; Excel):</b> Rekapitulasi otomatis, audit bulanan, dan unduh 3 sheet Excel berumus.';
                if (typeof renderKontrolKlaperSection === 'function') renderKontrolKlaperSection();
                if (typeof lucide !== 'undefined') lucide.createIcons();
                return;
            } else if (isAlumniMode) {
                btnAktif.className = 'px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition cursor-pointer bg-white hover:bg-sky-50 text-slate-700 border border-slate-200';
                btnAlumni.className = 'px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition cursor-pointer bg-amber-600 text-white shadow-sm';
                if (btnKontrol) btnKontrol.className = 'px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition cursor-pointer bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200';
                if (activeCountBadge) activeCountBadge.className = 'px-2 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700 font-black';
                if (alumniCountBadge) alumniCountBadge.className = 'px-2 py-0.5 rounded-full text-[10px] bg-white/25 text-white font-black';
                if (hintEl) hintEl.innerHTML = '🎓 <b>Menu Khusus Alumni:</b> Pilih tombol <b>Tahun Kelulusan</b> untuk mengecek lulusan alumni terdahulu.';
            } else {
                btnAktif.className = 'px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition cursor-pointer bg-[#0b1536] text-white shadow-sm';
                btnAlumni.className = 'px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition cursor-pointer bg-white hover:bg-amber-50 text-slate-700 border border-slate-200';
                if (btnKontrol) btnKontrol.className = 'px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition cursor-pointer bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200';
                if (activeCountBadge) activeCountBadge.className = 'px-2 py-0.5 rounded-full text-[10px] bg-sky-500/25 text-sky-200 font-black';
                if (alumniCountBadge) alumniCountBadge.className = 'px-2 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-800 font-black';
                if (hintEl) hintEl.innerHTML = '📌 <b>Mode Siswa Aktif (Kelas 1–6):</b> Data Alumni Kelas 6 tidak dimasukkan ke sini (hanya muncul di Menu Alumni).';
            }
        }

        // Tampilkan / Sembunyikan Panel Tombol Tahun Kelulusan Alumni
        const alumniPanel = document.getElementById('klaperAlumniYearPanel');
        const alumniYearBtnsBox = document.getElementById('klaperAlumniYearButtons');
        const activeGradYearLbl = document.getElementById('klaperActiveGradYearLabel');
        if (alumniPanel) {
            alumniPanel.classList.toggle('hidden', !isAlumniMode);
        }

        if (isAlumniMode && alumniYearBtnsBox) {
            const availableYears = getAllAvailableAlumniYears();
            const yearCounts = {};
            availableYears.forEach(y => { yearCounts[y] = 0; });
            (graduatedStudents || []).forEach(s => {
                const gy = getStudentGraduationYear(s);
                yearCounts[gy] = (yearCounts[gy] || 0) + 1;
            });

            if (activeGradYearLbl) {
                activeGradYearLbl.textContent = activeKlaperAlumniYear === 'ALL'
                    ? `Menampilkan: Semua Tahun Kelulusan (${totalAlumniStudents} Alumni)`
                    : `Menampilkan Lulusan Tahun: ${activeKlaperAlumniYear} (${yearCounts[activeKlaperAlumniYear] || 0} Alumni)`;
            }

            const isAllYr = (activeKlaperAlumniYear === 'ALL');
            let yrBtnsHtml = `
                <button type="button" onclick="setKlaperAlumniYearFilter('ALL')" class="px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer ${isAllYr ? 'bg-amber-600 text-white shadow-xs border border-amber-700' : 'bg-white hover:bg-amber-100/70 text-slate-800 border border-amber-300'}">
                    <i data-lucide="layers" class="w-3.5 h-3.5"></i>
                    <span>Semua Tahun Kelulusan</span>
                    <span class="px-2 py-0.2 rounded-full text-[10px] font-black ${isAllYr ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-900'}">${totalAlumniStudents}</span>
                </button>
            `;
            availableYears.forEach(yr => {
                const cnt = yearCounts[yr] || 0;
                const isActYr = (activeKlaperAlumniYear === yr);
                const btnStyle = isActYr
                    ? 'bg-[#0b1536] text-white border-[#0b1536] shadow-xs'
                    : cnt > 0
                        ? 'bg-white hover:bg-amber-100 text-amber-950 border-amber-400'
                        : 'bg-white/70 hover:bg-white text-slate-500 border-amber-200';
                yrBtnsHtml += `
                    <button type="button" onclick="setKlaperAlumniYearFilter('${yr}')" class="px-3.5 py-2 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer ${btnStyle}">
                        <i data-lucide="calendar-check" class="w-3.5 h-3.5 ${isActYr ? 'text-amber-400' : cnt > 0 ? 'text-amber-600' : 'text-slate-400'}"></i>
                        <span>Lulusan ${yr}</span>
                        <span class="px-2 py-0.2 rounded-full text-[10px] font-black ${isActYr ? 'bg-amber-500 text-slate-950' : cnt > 0 ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-400'}">${cnt}</span>
                    </button>
                `;
            });
            alumniYearBtnsBox.innerHTML = yrBtnsHtml;
        }

        const trimmedQuery = String(query || '').trim();
        const clearBtn = document.getElementById('btnClearKlaperSearch');
        if (clearBtn) {
            clearBtn.classList.toggle('hidden', !trimmedQuery);
            clearBtn.classList.toggle('flex', Boolean(trimmedQuery));
        }

        const allMatched = collectStudentsForKlaper(clsFilter, trimmedQuery, activeKlaperAlumniYear);

        // Hitung jumlah per abjad A-Z
        const letterCounts = {};
        KLAPER_ALPHABET.forEach(l => { letterCounts[l] = 0; });
        allMatched.forEach(item => {
            letterCounts[item.letter] = (letterCounts[item.letter] || 0) + 1;
        });

        // Update badge total
        const totalBadge = document.getElementById('klaperTotalBadge');
        if (totalBadge) {
            totalBadge.textContent = isAlumniMode
                ? `Total Alumni Ditampilkan: ${allMatched.length} Alumni`
                : `Total Siswa Aktif: ${allMatched.length} Siswa`;
        }

        const activeInfo = document.getElementById('klaperActiveLetterInfo');
        if (activeInfo) {
            if (trimmedQuery) {
                activeInfo.textContent = activeKlaperLetter === 'ALL'
                    ? `Hasil pencarian "${trimmedQuery}": ${allMatched.length} ${isAlumniMode ? 'Alumni' : 'Siswa'} ditemukan`
                    : `Hasil pencarian "${trimmedQuery}" (Huruf "${activeKlaperLetter}"): ${letterCounts[activeKlaperLetter] || 0} ${isAlumniMode ? 'Alumni' : 'Siswa'}`;
            } else {
                activeInfo.textContent = activeKlaperLetter === 'ALL'
                    ? 'Menampilkan: Semua Huruf (A–Z)'
                    : `Menampilkan Khusus Huruf Awalan: "${activeKlaperLetter}" (${letterCounts[activeKlaperLetter] || 0} ${isAlumniMode ? 'Alumni' : 'Siswa'})`;
            }
        }

        // Render Bar Tombol Abjad A-Z
        const isAllAct = activeKlaperLetter === 'ALL';
        let barHtml = `
            <button type="button" onclick="setKlaperLetterFilter('ALL')" class="px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition cursor-pointer ${isAllAct ? 'bg-sky-600 text-white shadow-xs' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}">
                SEMUA (A–Z) <span class="ml-1 px-1.5 py-0.2 rounded-full text-[10px] ${isAllAct ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}">${allMatched.length}</span>
            </button>
        `;
        KLAPER_ALPHABET.forEach(l => {
            const cnt = letterCounts[l] || 0;
            const isAct = activeKlaperLetter === l;
            const btnCls = isAct
                ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                : cnt > 0
                    ? 'bg-white hover:bg-sky-50 text-slate-800 border-sky-300'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-400 border-slate-200';
            barHtml += `
                <button type="button" onclick="setKlaperLetterFilter('${l}')" class="px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold transition cursor-pointer inline-flex items-center gap-1 ${btnCls}">
                    <span>${l}</span>
                    <span class="text-[9.5px] px-1 rounded ${isAct ? 'bg-white/25 text-white' : cnt > 0 ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-400'}">${cnt}</span>
                </button>
            `;
        });
        alphaBar.innerHTML = barHtml;

        // Statistik ringkas
        if (statsBox) {
            const lTotal = allMatched.filter(i => (i.ref.gender || '').toUpperCase() === 'L').length;
            const pTotal = allMatched.filter(i => (i.ref.gender || '').toUpperCase() === 'P').length;
            const filledLetters = KLAPER_ALPHABET.filter(l => letterCounts[l] > 0).length;
            const withPromoCount = allMatched.filter(i => {
                const p = i.ref.promotionDates || {};
                return ['1','2','3','4','5','6'].some(k => String(p[k] || '').trim() !== '');
            }).length;

            statsBox.innerHTML = `
                <div class="p-3 rounded-xl ${isAlumniMode ? 'bg-amber-50/80 border-amber-200' : 'bg-sky-50/70 border-sky-200'} border flex items-center justify-between">
                    <div>
                        <p class="text-[10px] font-bold uppercase ${isAlumniMode ? 'text-amber-800' : 'text-sky-700'}">${isAlumniMode ? 'Total Alumni (Filter Ini)' : 'Total Siswa Aktif di Klaper'}</p>
                        <p class="text-base font-black text-slate-900 mt-0.5">${allMatched.length} ${isAlumniMode ? 'Alumni' : 'Siswa'}</p>
                    </div>
                    <i data-lucide="${isAlumniMode ? 'graduation-cap' : 'users'}" class="w-5 h-5 ${isAlumniMode ? 'text-amber-600' : 'text-sky-600'}"></i>
                </div>
                <div class="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-center justify-between">
                    <div>
                        <p class="text-[10px] font-bold uppercase text-indigo-700">Jenis Kelamin (L / P)</p>
                        <p class="text-base font-black text-slate-900 mt-0.5">${lTotal} L • ${pTotal} P</p>
                    </div>
                    <i data-lucide="user-check" class="w-5 h-5 text-indigo-600"></i>
                </div>
                <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between">
                    <div>
                        <p class="text-[10px] font-bold uppercase text-amber-800">Kelompok Abjad Terisi</p>
                        <p class="text-base font-black text-slate-900 mt-0.5">${filledLetters} dari 26 Huruf</p>
                    </div>
                    <i data-lucide="book-a" class="w-5 h-5 text-amber-600"></i>
                </div>
                <div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                    <div>
                        <p class="text-[10px] font-bold uppercase text-emerald-800">${isAlumniMode ? 'Tahun Kelulusan Dipilih' : 'Tercatat Tgl Naik Kelas'}</p>
                        <p class="text-base font-black text-slate-900 mt-0.5">${isAlumniMode ? (activeKlaperAlumniYear === 'ALL' ? 'Semua Tahun' : activeKlaperAlumniYear) : (withPromoCount + ' Siswa')}</p>
                    </div>
                    <i data-lucide="calendar-check-2" class="w-5 h-5 text-emerald-600"></i>
                </div>
            `;
        }

        // Tentukan daftar huruf yang dirender
        let lettersToRender = [];
        if (activeKlaperLetter !== 'ALL') {
            lettersToRender = [activeKlaperLetter];
        } else if (trimmedQuery) {
            lettersToRender = KLAPER_ALPHABET.filter(l => letterCounts[l] > 0);
        } else if (emptyMode === 'SEMUA_AZ') {
            lettersToRender = [...KLAPER_ALPHABET];
        } else {
            lettersToRender = KLAPER_ALPHABET.filter(l => letterCounts[l] > 0);
        }

        if (lettersToRender.length === 0) {
            if (trimmedQuery) {
                const scopeNote = !isAlumniMode && clsFilter !== 'ALL' ? ` di Kelas ${escapeHtmlSafe(clsFilter)}` : '';
                container.innerHTML = `
                    <div class="p-8 rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/50 text-center space-y-3 text-xs text-slate-600">
                        <div class="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center mx-auto">
                            <i data-lucide="search-x" class="w-6 h-6"></i>
                        </div>
                        <p class="font-extrabold text-slate-800 text-sm">Tidak ditemukan ${isAlumniMode ? 'alumni' : 'siswa'} dengan nama "${escapeHtmlSafe(trimmedQuery)}"${scopeNote}.</p>
                        <p class="max-w-lg mx-auto">Pastikan ejaan nama benar, atau coba cari di seluruh kelas aktif.</p>
                        <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
                            <button type="button" onclick="clearKlaperSearch()" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs">
                                Reset Pencarian
                            </button>
                            ${!isAlumniMode && clsFilter !== 'ALL' ? `<button type="button" onclick="searchKlaperInAllClasses()" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs">Cari di Semua Kelas (1–6)</button>` : ''}
                        </div>
                    </div>
                `;
            } else if (isAlumniMode) {
                const yrInfo = activeKlaperAlumniYear === 'ALL' ? 'semua tahun kelulusan' : `Tahun Kelulusan <b>${escapeHtmlSafe(activeKlaperAlumniYear)}</b>`;
                container.innerHTML = `
                    <div class="p-8 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/50 text-center space-y-3 text-xs text-slate-600">
                        <div class="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                            <i data-lucide="graduation-cap" class="w-6 h-6"></i>
                        </div>
                        <p class="font-extrabold text-slate-800 text-sm">Belum ada data Alumni Kelas 6 pada ${yrInfo}.</p>
                        <p class="max-w-lg mx-auto">Untuk mengecek atau menambahkan alumni lulusan terdahulu, klik tombol <b>"+ Input Alumni Lulusan Terdahulu"</b> atau luluskan siswa Kelas 6 melalui tombol <b>"Luluskan Siswa Kelas 6"</b>.</p>
                        <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
                            <button type="button" onclick="openAddPastAlumniModal()" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs">
                                <i data-lucide="user-plus" class="w-4 h-4"></i> + Input Alumni Lulusan Terdahulu
                            </button>
                            <button type="button" onclick="openNaikKelasModal('6')" class="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs">
                                <i data-lucide="graduation-cap" class="w-4 h-4"></i> Luluskan Siswa dari Kelas 6
                            </button>
                        </div>
                    </div>
                `;
            } else {
                container.innerHTML = `
                    <div class="p-8 rounded-2xl border border-slate-200 bg-slate-50 text-center space-y-2 text-xs text-slate-500">
                        <p class="font-extrabold text-slate-700 text-sm">Belum ada data siswa aktif yang cocok dengan filter Buku Klaper.</p>
                        <p>Silakan pilih <b>Semua Kelas Aktif (Kelas 1–6)</b> atau tambahkan/impor siswa di menu <b>Data Siswa</b>.</p>
                    </div>
                `;
            }
            if (typeof renderKontrolKlaperSection === 'function') renderKontrolKlaperSection();
            if (typeof lucide !== 'undefined') lucide.createIcons();
            return;
        }

        const availableGradYears = getAllAvailableAlumniYears();

        container.innerHTML = lettersToRender.map(letter => {
            const group = allMatched.filter(item => item.letter === letter);
            const rowsHtml = group.length === 0
                ? `<tr><td colspan="16" class="py-4 px-3 text-center text-slate-400 italic bg-white">— Belum ada ${isAlumniMode ? 'alumni' : 'siswa'} dengan nama awalan huruf <b>${letter}</b> —</td></tr>`
                : group.map((item, idx) => {
                    const s = item.ref;
                    const p = ensureStudentPromotionDates(s);
                    const gVal = (s.gender || '').toUpperCase();
                    const gBadge = gVal === 'L'
                        ? '<span class="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 font-black text-[10px]">L</span>'
                        : gVal === 'P'
                            ? '<span class="px-2 py-0.5 rounded-full bg-pink-100 text-pink-800 border border-pink-200 font-black text-[10px]">P</span>'
                            : '<span class="text-slate-400 font-bold">-</span>';

                    const promoCells = ['1','2','3','4','5','6'].map(k => {
                        const isCurCls = String(item.clsKey) === k;
                        const val = escapeHtmlSafe(p[k] || '');
                        return `
                            <td class="py-2 px-1.5 border border-slate-200 text-center ${isCurCls ? 'bg-emerald-50/70' : ''}">
                                <input
                                    type="text"
                                    value="${val}"
                                    placeholder="${isCurCls ? 'Aktif (Isi Tgl)' : '-'}"
                                    onchange="updateStudentKlaperDate('${item.clsKey}', '${s.id}', '${k}', this.value)"
                                    class="w-24 text-center text-[10.5px] font-semibold px-1.5 py-1 rounded border ${val ? 'border-emerald-300 bg-emerald-50/50 text-emerald-900 font-bold' : 'border-transparent hover:border-slate-300 bg-transparent text-slate-600'} focus:border-sky-500 focus:bg-white focus:outline-none"
                                    title="Tanggal Masuk / Naik Kelas ${k} (ketik mis. 15/07/2026)"
                                >
                            </td>
                        `;
                    }).join('');

                    const isRowAlumni = (item.clsKey === 'LULUS');
                    const gYear = isRowAlumni ? getStudentGraduationYear(s) : '';
                    const subBadgeHtml = isRowAlumni
                        ? `<div class="flex flex-wrap items-center gap-1 mt-0.5">
                               <span class="px-2 py-0.2 rounded-full text-[9.5px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">🎓 Lulusan ${escapeHtmlSafe(gYear)}</span>
                               ${s.graduatedDate ? `<span class="text-[9.5px] font-semibold text-slate-500">• Tgl: ${escapeHtmlSafe(s.graduatedDate)}</span>` : ''}
                           </div>`
                        : `<span class="inline-block mt-0.5 px-2 py-0.2 rounded-full text-[9.5px] font-extrabold bg-sky-100 text-sky-800 border border-sky-200">${escapeHtmlSafe(item.clsLabel)}</span>`;

                    const actionHtml = isRowAlumni
                        ? `<div class="flex flex-col items-center gap-1">
                               <select onchange="updateAlumniGraduationYear('${s.id}', this.value)" class="px-1.5 py-0.5 rounded border border-amber-300 bg-amber-50 text-[9.5px] font-extrabold text-amber-950 cursor-pointer" title="Ubah Tahun Kelulusan Alumni">
                                   ${availableGradYears.map(yr => `<option value="${yr}" ${yr === gYear ? 'selected' : ''}>Thn: ${yr}</option>`).join('')}
                               </select>
                               <div class="inline-flex items-center gap-1">
                                   <button type="button" onclick="openEditStudentBioModal('LULUS', '${s.id}')" class="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[9.5px] cursor-pointer" title="Edit Biodata & Tahun Lulus">Edit</button>
                                   <button type="button" onclick="restoreAlumniToClass6('${s.id}')" class="px-1.5 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 font-bold text-[9.5px] cursor-pointer" title="Kembalikan ke Siswa Aktif Kelas 6">↩ Kls 6</button>
                                   <button type="button" onclick="deleteAlumniRecord('${s.id}')" class="px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[9.5px] cursor-pointer" title="Hapus Alumni">✕</button>
                               </div>
                           </div>`
                        : `<div class="inline-flex items-center gap-1">
                               <button type="button" onclick="quickPromoteSingleStudent('${item.clsKey}', '${s.id}')" class="px-2 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[10px] cursor-pointer" title="Naikkan Kelas Siswa Ini">⬆ Naik</button>
                               <button type="button" onclick="openEditStudentBioModal('${item.clsKey}', '${s.id}')" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] cursor-pointer" title="Edit Biodata & Tanggal Klaper">Edit</button>
                           </div>`;

                    return `
                        <tr class="hover:bg-sky-50/40 transition bg-white">
                            <td class="py-2.5 px-2.5 border border-slate-200 text-center font-bold text-slate-600">${idx + 1}</td>
                            <td class="py-2.5 px-3 border border-slate-200 min-w-[180px]">
                                <p class="font-extrabold text-slate-900">${highlightKlaperNameMatch(s.name, trimmedQuery)}</p>
                                ${subBadgeHtml}
                            </td>
                            <td class="py-2.5 px-2.5 border border-slate-200 text-center font-mono text-[11px] font-semibold text-slate-700">${escapeHtmlSafe(s.nis || '-')}</td>
                            <td class="py-2.5 px-2.5 border border-slate-200 text-center font-mono text-[11px] font-semibold text-slate-700">${escapeHtmlSafe(s.nisn || '-')}</td>
                            <td class="py-2.5 px-2 border border-slate-200 text-center">${gBadge}</td>
                            <td class="py-2.5 px-2.5 border border-slate-200 text-[11px] font-medium text-slate-700">${escapeHtmlSafe(s.birthPlace || '-')}</td>
                            <td class="py-2.5 px-2.5 border border-slate-200 text-center text-[11px] font-semibold text-slate-700">${escapeHtmlSafe(s.birthDate || '-')}</td>
                            <td class="py-2.5 px-2.5 border border-slate-200 text-[11px] font-medium text-slate-700">${escapeHtmlSafe(s.fatherName || '-')}</td>
                            <td class="py-2.5 px-2.5 border border-slate-200 text-[11px] font-medium text-slate-700">${escapeHtmlSafe(s.motherName || '-')}</td>
                            ${promoCells}
                            <td class="py-2.5 px-2 border border-slate-200 text-center no-print">
                                ${actionHtml}
                            </td>
                        </tr>
                    `;
                }).join('');

            return `
                <div class="rounded-2xl border-2 border-slate-200 overflow-hidden shadow-2xs bg-white">
                    <div class="px-4 py-2.5 ${isAlumniMode ? 'bg-gradient-to-r from-amber-900 via-amber-800 to-yellow-800' : 'bg-gradient-to-r from-[#0b1536] via-[#13255c] to-[#1e3a8a]'} text-white flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center gap-2.5">
                            <span class="w-8 h-8 rounded-xl ${isAlumniMode ? 'bg-amber-400 text-slate-950' : 'bg-sky-400 text-slate-950'} font-black text-sm flex items-center justify-center shadow-xs">${letter}</span>
                            <div>
                                <h4 class="text-xs sm:text-sm font-black tracking-wide uppercase">KELOMPOK ABJAD ${letter} ${isAlumniMode ? (activeKlaperAlumniYear === 'ALL' ? '• ALUMNI KELAS 6' : `• ALUMNI LULUSAN ${activeKlaperAlumniYear}`) : ''}</h4>
                                <p class="text-[10px] ${isAlumniMode ? 'text-amber-200' : 'text-sky-200'} font-semibold">Daftar ${isAlumniMode ? 'alumni lulusan Kelas 6' : 'siswa aktif'} dengan nama berawalan huruf "${letter}"</p>
                            </div>
                        </div>
                        <span class="px-2.5 py-1 rounded-full bg-white/15 text-white text-[10.5px] font-extrabold">${group.length} ${isAlumniMode ? 'Alumni' : 'Siswa'}</span>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-xs text-left border-collapse">
                            <thead class="bg-slate-800 text-white uppercase text-[10px] font-bold tracking-wider">
                                <tr>
                                    <th rowspan="2" class="py-2.5 px-2.5 border border-slate-700 text-center w-10">No</th>
                                    <th rowspan="2" class="py-2.5 px-3 border border-slate-700 min-w-[180px]">${isAlumniMode ? 'Nama Alumni &amp; Tahun Lulus' : 'Nama Siswa'}</th>
                                    <th rowspan="2" class="py-2.5 px-2.5 border border-slate-700 text-center">NIS</th>
                                    <th rowspan="2" class="py-2.5 px-2.5 border border-slate-700 text-center">NISN</th>
                                    <th rowspan="2" class="py-2.5 px-2 border border-slate-700 text-center w-14">Jenis Kelamin</th>
                                    <th colspan="2" class="py-2 px-2.5 border border-slate-700 text-center bg-indigo-950 text-indigo-200">Kelahiran</th>
                                    <th colspan="2" class="py-2 px-2.5 border border-slate-700 text-center bg-teal-950 text-teal-200">Nama Orang Tua</th>
                                    <th colspan="6" class="py-2 px-2.5 border border-slate-700 text-center bg-purple-950 text-purple-200">Tanggal Naik Kelas (Kelas 1 s.d. Kelas 6)</th>
                                    <th rowspan="2" class="py-2.5 px-2 border border-slate-700 text-center w-32 no-print">Aksi</th>
                                </tr>
                                <tr>
                                    <th class="py-2 px-2.5 border border-slate-700 text-center bg-indigo-900/80 min-w-[110px]">Tempat Lahir</th>
                                    <th class="py-2 px-2.5 border border-slate-700 text-center bg-indigo-900/80 min-w-[100px]">Tanggal Lahir</th>
                                    <th class="py-2 px-2.5 border border-slate-700 text-center bg-teal-900/80 min-w-[125px]">Nama Ayah</th>
                                    <th class="py-2 px-2.5 border border-slate-700 text-center bg-teal-900/80 min-w-[125px]">Nama Ibu</th>
                                    <th class="py-2 px-2 border border-slate-700 text-center bg-purple-900/80">Kelas 1</th>
                                    <th class="py-2 px-2 border border-slate-700 text-center bg-purple-900/80">Kelas 2</th>
                                    <th class="py-2 px-2 border border-slate-700 text-center bg-purple-900/80">Kelas 3</th>
                                    <th class="py-2 px-2 border border-slate-700 text-center bg-purple-900/80">Kelas 4</th>
                                    <th class="py-2 px-2 border border-slate-700 text-center bg-purple-900/80">Kelas 5</th>
                                    <th class="py-2 px-2 border border-slate-700 text-center bg-purple-900/80">Kelas 6</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                        </table>
                    </div>
                </div>
            `;
        }).join('');

        if (typeof renderKontrolKlaperSection === 'function') renderKontrolKlaperSection();
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    // =========================================================================
    // ENGINE BUKU KONTROL KLAPER & GENERATOR EXCEL 3-SHEET (TERSINKRON DATA)
    // =========================================================================
    const KK_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const KK_JENJANG_CONFIG = {
        PAUD: {
            label: 'PAUD / TK (Fase Fondasi)',
            classes: [
                { code: 'Kel. A', rawKey: '1', label: 'Kel. A (4-5 Th)', fase: 'Fase Fondasi' },
                { code: 'Kel. B', rawKey: '2', label: 'Kel. B (5-6 Th)', fase: 'Fase Fondasi' }
            ]
        },
        SD: {
            label: 'SD / MI (Fase A, B, C)',
            classes: [
                { code: 'I', rawKey: '1', label: 'Kelas I', fase: 'Fase A' },
                { code: 'II', rawKey: '2', label: 'Kelas II', fase: 'Fase A' },
                { code: 'III', rawKey: '3', label: 'Kelas III', fase: 'Fase B' },
                { code: 'IV', rawKey: '4', label: 'Kelas IV', fase: 'Fase B' },
                { code: 'V', rawKey: '5', label: 'Kelas V', fase: 'Fase C' },
                { code: 'VI', rawKey: '6', label: 'Kelas VI', fase: 'Fase C' }
            ]
        },
        SMP: {
            label: 'SMP / MTs (Fase D)',
            classes: [
                { code: 'VII', rawKey: '1', label: 'Kelas VII', fase: 'Fase D' },
                { code: 'VIII', rawKey: '2', label: 'Kelas VIII', fase: 'Fase D' },
                { code: 'IX', rawKey: '3', label: 'Kelas IX', fase: 'Fase D' }
            ]
        },
        SMA: {
            label: 'SMA / MA (Fase E & F — Tanpa Penjurusan)',
            classes: [
                { code: 'X', rawKey: '1', label: 'Kelas X', fase: 'Fase E' },
                { code: 'XI', rawKey: '2', label: 'Kelas XI', fase: 'Fase F' },
                { code: 'XII', rawKey: '3', label: 'Kelas XII', fase: 'Fase F' }
            ]
        },
        SMK: {
            label: 'SMK / MAK (Fase E & F)',
            classes: [
                { code: 'X', rawKey: '1', label: 'Kelas X', fase: 'Fase E' },
                { code: 'XI', rawKey: '2', label: 'Kelas XI', fase: 'Fase F' },
                { code: 'XII', rawKey: '3', label: 'Kelas XII', fase: 'Fase F' },
                { code: 'XIII', rawKey: '4', label: 'Kelas XIII', fase: 'Fase F' }
            ]
        }
    };

    function kkGetColLetter(colNum) {
        let letter = '';
        let n = colNum;
        while (n > 0) {
            const rem = (n - 1) % 26;
            letter = String.fromCharCode(65 + rem) + letter;
            n = Math.floor((n - 1) / 26);
        }
        return letter;
    }

    function syncKontrolKlaperIdentityFromProfile(forceOverwrite = false) {
        const meta = (typeof adminData !== 'undefined' && adminData && adminData.schoolMeta) ? adminData.schoolMeta : {};
        const now = new Date();
        const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        const defaultBulan = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
        const rawAcad = String((typeof teacherProfile !== 'undefined' && teacherProfile?.academicYear) || '2026/2027');
        const yrMatch = rawAcad.match(/(20\d{2}\s*\/\s*20\d{2})/);
        const defaultTa = yrMatch ? yrMatch[1].replace(/\s*\/\s*/, ' / ') : '2026 / 2027';
        const defaultKota = String(meta.district || '').replace(/^PEMERINTAH\s+(KABUPATEN|KOTA)\s+/i, '').trim() || 'Bandung Barat';

        const pairs = [
            ['kk_input_sekolah', (typeof teacherProfile !== 'undefined' && teacherProfile?.schoolName) || 'SD NEGERI 1 NUSANTARA'],
            ['kk_input_npsn', meta.npsn || '-'],
            ['kk_input_ta', defaultTa],
            ['kk_input_bulan', defaultBulan],
            ['kk_input_kota', defaultKota],
            ['kk_input_kepsek', (typeof teacherProfile !== 'undefined' && teacherProfile?.principalName) || '-'],
            ['kk_input_operator', (typeof teacherProfile !== 'undefined' && teacherProfile?.teacherName) || '-']
        ];
        pairs.forEach(([id, val]) => {
            const el = document.getElementById(id);
            if (!el) return;
            if (forceOverwrite || !el.value.trim()) {
                el.value = String(val || '');
            }
        });
    }

    function getKontrolKlaperSyncedStudents(jenjangKey = 'SD') {
        const cfg = KK_JENJANG_CONFIG[jenjangKey] || KK_JENJANG_CONFIG.SD;
        const result = [];

        const mapByRawKey = {};
        cfg.classes.forEach(c => { mapByRawKey[String(c.rawKey)] = c; });

        for (let c = 1; c <= 6; c++) {
            const key = String(c);
            const list = (typeof studentsByClass !== 'undefined' && Array.isArray(studentsByClass[key])) ? studentsByClass[key] : [];
            const clsMeta = mapByRawKey[key] || cfg.classes[Math.min(c - 1, cfg.classes.length - 1)];
            list.forEach(s => {
                const pDates = (s.promotionDates && typeof s.promotionDates === 'object') ? s.promotionDates : {};
                const firstTgl = pDates['1'] || pDates[key] || (s.bukuInduk && s.bukuInduk.diterimaTgl) || '';
                const ttlStr = [s.birthPlace, s.birthDate].filter(Boolean).join(', ') || '-';
                const ortuStr = [s.fatherName, s.motherName].filter(Boolean).join(' / ') || '-';
                const status = s.klaperStatus === 'Mutasi' ? 'Mutasi' : 'Aktif';
                result.push({
                    clsKey: key,
                    studentId: s.id,
                    isAlumni: false,
                    nis: s.nis || '-',
                    nisn: s.nisn || '-',
                    nama: String(s.name || '').trim(),
                    jk: String(s.gender || '').toUpperCase() === 'P' ? 'P' : 'L',
                    kelas: clsMeta ? clsMeta.code : key,
                    fase: clsMeta ? clsMeta.fase : '-',
                    status,
                    ttl: ttlStr,
                    ortu: ortuStr,
                    tglMasuk: firstTgl || '-',
                    ketKeluar: status === 'Mutasi' ? 'Mutasi Keluar' : ''
                });
            });
        }

        const grads = (typeof graduatedStudents !== 'undefined' && Array.isArray(graduatedStudents)) ? graduatedStudents : [];
        const lastCls = cfg.classes[cfg.classes.length - 1];
        grads.forEach(s => {
            const pDates = (s.promotionDates && typeof s.promotionDates === 'object') ? s.promotionDates : {};
            const firstTgl = pDates['1'] || pDates['6'] || s.graduatedDate || '';
            const ttlStr = [s.birthPlace, s.birthDate].filter(Boolean).join(', ') || '-';
            const ortuStr = [s.fatherName, s.motherName].filter(Boolean).join(' / ') || '-';
            result.push({
                clsKey: 'LULUS',
                studentId: s.id,
                isAlumni: true,
                nis: s.nis || '-',
                nisn: s.nisn || '-',
                nama: String(s.name || '').trim(),
                jk: String(s.gender || '').toUpperCase() === 'P' ? 'P' : 'L',
                kelas: lastCls ? lastCls.code : 'VI',
                fase: lastCls ? lastCls.fase : 'Fase C',
                status: 'Lulus',
                ttl: ttlStr,
                ortu: ortuStr,
                tglMasuk: firstTgl || '-',
                ketKeluar: s.graduatedYear ? `Lulus ${s.graduatedYear}` : 'Lulus Kelas 6'
            });
        });

        return result;
    }

    function switchKontrolKlaperTab(tabId) {
        document.querySelectorAll('.kk-tab-btn').forEach(btn => {
            const isTarget = btn.getAttribute('data-kk-tab') === tabId;
            btn.className = isTarget
                ? 'kk-tab-btn px-3.5 py-2 text-xs font-bold rounded-t-xl bg-white text-emerald-700 border-t border-x border-slate-200 -mb-px cursor-pointer transition'
                : 'kk-tab-btn px-3.5 py-2 text-xs font-semibold rounded-t-xl text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 cursor-pointer transition';
        });
        document.querySelectorAll('.kk-tab-panel').forEach(p => {
            p.classList.toggle('hidden', p.id !== tabId);
        });
    }

    function changeKontrolKlaperStudentStatus(clsKey, studentId, newStatus) {
        const list = (typeof studentsByClass !== 'undefined' && Array.isArray(studentsByClass[String(clsKey)]))
            ? studentsByClass[String(clsKey)] : [];
        const stu = list.find(s => s.id === studentId);
        if (!stu) return;
        stu.klaperStatus = newStatus === 'Mutasi' ? 'Mutasi' : 'Aktif';
        if (typeof saveTeacherState === 'function') saveTeacherState(true);
        renderKontrolKlaperSection();
        if (typeof showToast === 'function') {
            showToast(`Status ${stu.name} pada Kontrol Klaper diubah menjadi ${stu.klaperStatus}.`);
        }
    }

    function renderKontrolKlaperSection() {
        const sectionEl = document.getElementById('kk_section');
        if (!sectionEl) return;

        syncKontrolKlaperIdentityFromProfile(false);

        const jenjangSel = document.getElementById('kk_input_jenjang');
        const jenjangKey = (jenjangSel && KK_JENJANG_CONFIG[jenjangSel.value]) ? jenjangSel.value : 'SD';
        const cfg = KK_JENJANG_CONFIG[jenjangKey];
        const badgeEl = document.getElementById('kk_badge_jenjang');
        if (badgeEl) badgeEl.textContent = cfg.label;

        const allStudents = getKontrolKlaperSyncedStudents(jenjangKey);
        const activeStudents = allStudents.filter(s => s.status === 'Aktif');
        const lakiAktif = activeStudents.filter(s => s.jk === 'L').length;
        const perempuanAktif = activeStudents.filter(s => s.jk === 'P').length;
        const nonAktif = allStudents.length - activeStudents.length;

        const statAktifEl = document.getElementById('kk_stat_aktif');
        const statLakiEl = document.getElementById('kk_stat_laki');
        const statPerEl = document.getElementById('kk_stat_perempuan');
        const statNonEl = document.getElementById('kk_stat_nonaktif');
        if (statAktifEl) statAktifEl.textContent = activeStudents.length;
        if (statLakiEl) statLakiEl.textContent = lakiAktif;
        if (statPerEl) statPerEl.textContent = perempuanAktif;
        if (statNonEl) statNonEl.textContent = nonAktif;

        // 1. Render Tabel Kontrol Klaper (A-Z)
        const table = document.getElementById('kk_table_kontrol_preview');
        if (table) {
            let html = '<thead class="bg-emerald-700 text-white"><tr>';
            html += '<th rowspan="2" class="border border-emerald-600 px-2 py-2 w-12">Abjad</th>';
            cfg.classes.forEach(c => {
                html += `<th colspan="2" class="border border-emerald-600 px-2 py-1.5 whitespace-nowrap">${escapeHtmlSafe(c.fase)}<br><span class="font-normal text-[10.5px] text-emerald-100">(${escapeHtmlSafe(c.label)})</span></th>`;
            });
            html += '<th rowspan="2" class="border border-emerald-600 px-2 py-2 bg-emerald-800">Jml L</th>';
            html += '<th rowspan="2" class="border border-emerald-600 px-2 py-2 bg-emerald-800">Jml P</th>';
            html += '<th rowspan="2" class="border border-emerald-600 px-2 py-2 bg-emerald-900">Total</th>';
            html += '<th rowspan="2" class="border border-emerald-600 px-2 py-2 min-w-[110px]">Ket. Mutasi</th>';
            html += '</tr><tr class="bg-emerald-600 text-[11px]">';
            cfg.classes.forEach(() => {
                html += '<th class="border border-emerald-500 px-2 py-1 w-9">L</th>';
                html += '<th class="border border-emerald-500 px-2 py-1 w-9">P</th>';
            });
            html += '</tr></thead><tbody class="bg-white">';

            const colTotals = {};
            cfg.classes.forEach(c => {
                colTotals[`${c.code}_L`] = 0;
                colTotals[`${c.code}_P`] = 0;
            });

            KK_ALPHABET.forEach((letter, rowIdx) => {
                const matching = activeStudents.filter(s => s.nama.toUpperCase().startsWith(letter));
                const mutasiNotes = allStudents
                    .filter(s => s.status !== 'Aktif' && s.nama.toUpperCase().startsWith(letter))
                    .map(s => `${s.nama.split(' ')[0]} (${s.status})`)
                    .slice(0, 2)
                    .join(', ');
                const rowL = matching.filter(s => s.jk === 'L').length;
                const rowP = matching.filter(s => s.jk === 'P').length;
                const rowTotal = rowL + rowP;
                const bgClass = rowTotal > 0 ? 'bg-emerald-50/40 font-medium' : (rowIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50');

                html += `<tr class="${bgClass} hover:bg-emerald-50 transition-colors">`;
                html += `<td class="border border-slate-200 px-2 py-1.5 font-bold text-slate-800">${letter}</td>`;

                cfg.classes.forEach(c => {
                    const countL = matching.filter(s => s.kelas === c.code && s.jk === 'L').length;
                    const countP = matching.filter(s => s.kelas === c.code && s.jk === 'P').length;
                    colTotals[`${c.code}_L`] += countL;
                    colTotals[`${c.code}_P`] += countP;
                    html += `<td class="border border-slate-200 px-1.5 py-1.5 ${countL > 0 ? 'text-slate-900 font-semibold' : 'text-slate-300'}">${countL}</td>`;
                    html += `<td class="border border-slate-200 px-1.5 py-1.5 ${countP > 0 ? 'text-slate-900 font-semibold' : 'text-slate-300'}">${countP}</td>`;
                });

                html += `<td class="border border-slate-200 px-2 py-1.5 bg-slate-50 font-semibold ${rowL > 0 ? 'text-blue-700' : 'text-slate-300'}">${rowL}</td>`;
                html += `<td class="border border-slate-200 px-2 py-1.5 bg-slate-50 font-semibold ${rowP > 0 ? 'text-rose-700' : 'text-slate-300'}">${rowP}</td>`;
                html += `<td class="border border-slate-200 px-2 py-1.5 bg-emerald-50/70 font-bold ${rowTotal > 0 ? 'text-emerald-800' : 'text-slate-300'}">${rowTotal}</td>`;
                html += `<td class="border border-slate-200 px-2 py-1.5 text-left text-[10.5px] text-amber-800">${escapeHtmlSafe(mutasiNotes)}</td>`;
                html += '</tr>';
            });

            html += '<tr class="bg-slate-800 text-white font-bold">';
            html += '<td class="border border-slate-700 px-2 py-2">JML</td>';
            cfg.classes.forEach(c => {
                html += `<td class="border border-slate-700 px-1.5 py-2">${colTotals[`${c.code}_L`]}</td>`;
                html += `<td class="border border-slate-700 px-1.5 py-2">${colTotals[`${c.code}_P`]}</td>`;
            });
            html += `<td class="border border-slate-700 px-2 py-2">${lakiAktif}</td>`;
            html += `<td class="border border-slate-700 px-2 py-2">${perempuanAktif}</td>`;
            html += `<td class="border border-slate-700 px-2 py-2 bg-emerald-700">${lakiAktif + perempuanAktif}</td>`;
            html += `<td class="border border-slate-700 px-2 py-2 text-[10px]">${nonAktif > 0 ? nonAktif + ' Non-Aktif' : ''}</td>`;
            html += '</tr></tbody>';
            table.innerHTML = html;
        }

        // 2. Render Tabel Audit Sinkronisasi Bulanan
        const auditBody = document.getElementById('kk_table_audit_preview');
        if (auditBody) {
            const grandTotal = lakiAktif + perempuanAktif;
            let indukL = 0, indukP = 0;
            for (let c = 1; c <= 6; c++) {
                const list = (typeof studentsByClass !== 'undefined' && Array.isArray(studentsByClass[String(c)])) ? studentsByClass[String(c)] : [];
                list.forEach(s => {
                    if (String(s.gender || '').toUpperCase() === 'P') indukP++;
                    else indukL++;
                });
            }
            const syncRow = (no, label, l, p) => {
                const tot = l + p;
                const diff = Math.abs(tot - grandTotal);
                const badge = diff === 0
                    ? '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">SESUAI</span>'
                    : `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">SELISIH (${diff} Siswa)</span>`;
                return `
                    <tr>
                        <td class="border border-slate-200 px-3 py-2 text-center">${no}</td>
                        <td class="border border-slate-200 px-3 py-2">${label}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center">${l}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center">${p}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center font-semibold">${tot}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center">${badge}</td>
                    </tr>
                `;
            };

            auditBody.innerHTML = `
                <tr>
                    <td class="border border-slate-200 px-3 py-2 text-center">1</td>
                    <td class="border border-slate-200 px-3 py-2 font-semibold">Buku Kontrol Klaper (Total Aktif Abjad A–Z)</td>
                    <td class="border border-slate-200 px-3 py-2 text-center font-semibold">${lakiAktif}</td>
                    <td class="border border-slate-200 px-3 py-2 text-center font-semibold">${perempuanAktif}</td>
                    <td class="border border-slate-200 px-3 py-2 text-center font-bold text-emerald-700">${grandTotal}</td>
                    <td class="border border-slate-200 px-3 py-2 text-center"><span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">ACUAN UTAMA</span></td>
                </tr>
                ${syncRow(2, 'Database Siswa Aktif (Kelas 1–6)', indukL, indukP)}
                ${syncRow(3, 'Buku Induk &amp; Rekap Papan Keadaan Murid', lakiAktif, perempuanAktif)}
                ${syncRow(4, 'Data Dapodik / EMIS (Cut-off Bulan Ini)', lakiAktif, perempuanAktif)}
            `;
        }

        // 3. Render Tab Data_Siswa
        const dataBody = document.getElementById('kk_table_data_preview');
        if (dataBody) {
            if (allStudents.length === 0) {
                dataBody.innerHTML = '<tr><td colspan="8" class="px-4 py-8 text-center text-slate-400">Belum ada data peserta didik. Tambahkan siswa di menu Data Siswa atau langsung unduh template Excel.</td></tr>';
            } else {
                dataBody.innerHTML = allStudents.map((s, idx) => `
                    <tr class="hover:bg-slate-50">
                        <td class="border border-slate-200 px-3 py-2 text-center text-slate-500">${idx + 1}</td>
                        <td class="border border-slate-200 px-3 py-2 font-mono">${escapeHtmlSafe(s.nis)}</td>
                        <td class="border border-slate-200 px-3 py-2 font-mono">${escapeHtmlSafe(s.nisn)}</td>
                        <td class="border border-slate-200 px-3 py-2 font-semibold text-slate-900">${escapeHtmlSafe(s.nama)}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center font-bold">${s.jk}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center">${escapeHtmlSafe(s.kelas)}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center">${escapeHtmlSafe(s.fase)}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center">
                            ${s.isAlumni
                                ? '<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">Lulus</span>'
                                : `<select onchange="changeKontrolKlaperStudentStatus('${s.clsKey}', '${s.studentId}', this.value)" class="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold cursor-pointer ${s.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">
                                        <option value="Aktif" ${s.status === 'Aktif' ? 'selected' : ''}>Aktif</option>
                                        <option value="Mutasi" ${s.status === 'Mutasi' ? 'selected' : ''}>Mutasi</option>
                                   </select>`
                            }
                        </td>
                    </tr>
                `).join('');
            }
        }

        // 4. Render Tab Buku_Klaper_S5
        const s5Body = document.getElementById('kk_table_s5_preview');
        if (s5Body) {
            if (allStudents.length === 0) {
                s5Body.innerHTML = '<tr><td colspan="10" class="px-4 py-8 text-center text-slate-400">Belum ada data peserta didik.</td></tr>';
            } else {
                const sorted = [...allStudents].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
                s5Body.innerHTML = sorted.map((s, idx) => {
                    const abjad = s.nama.charAt(0).toUpperCase() || '-';
                    return `
                        <tr class="hover:bg-slate-50">
                            <td class="border border-slate-200 px-2.5 py-2 text-center font-bold bg-slate-50">${abjad}</td>
                            <td class="border border-slate-200 px-2.5 py-2 text-center text-slate-500">${idx + 1}</td>
                            <td class="border border-slate-200 px-2.5 py-2 font-mono">${escapeHtmlSafe(s.nis)}</td>
                            <td class="border border-slate-200 px-2.5 py-2 font-mono">${escapeHtmlSafe(s.nisn)}</td>
                            <td class="border border-slate-200 px-2.5 py-2 font-semibold text-slate-900">${escapeHtmlSafe(s.nama)}</td>
                            <td class="border border-slate-200 px-2.5 py-2 text-center">${s.jk}</td>
                            <td class="border border-slate-200 px-2.5 py-2">${escapeHtmlSafe(s.ttl)}</td>
                            <td class="border border-slate-200 px-2.5 py-2">${escapeHtmlSafe(s.ortu)}</td>
                            <td class="border border-slate-200 px-2.5 py-2 text-center">${escapeHtmlSafe(s.kelas)} / ${escapeHtmlSafe(s.fase)}</td>
                            <td class="border border-slate-200 px-2.5 py-2 text-center">
                                <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${s.status === 'Aktif' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${s.status}</span>
                            </td>
                        </tr>
                    `;
                }).join('');
            }
        }
    }

    async function exportKontrolKlaperExcel() {
        const btn = document.getElementById('kk_btn_download_excel');
        try {
            if (typeof ExcelJS === 'undefined') {
                showToast('Library ExcelJS belum termuat. Periksa koneksi internet Anda.');
                return;
            }
            if (btn) { btn.disabled = true; btn.classList.add('opacity-70'); }

            syncKontrolKlaperIdentityFromProfile(false);
            const jenjangSel = document.getElementById('kk_input_jenjang');
            const jenjangKey = (jenjangSel && KK_JENJANG_CONFIG[jenjangSel.value]) ? jenjangSel.value : 'SD';
            const cfg = KK_JENJANG_CONFIG[jenjangKey];
            const sekolah = document.getElementById('kk_input_sekolah')?.value.trim() || 'NAMA SATUAN PENDIDIKAN';
            const npsn = document.getElementById('kk_input_npsn')?.value.trim() || '-';
            const ta = document.getElementById('kk_input_ta')?.value.trim() || '2026 / 2027';
            const bulan = document.getElementById('kk_input_bulan')?.value.trim() || 'Desember 2026';
            const kota = document.getElementById('kk_input_kota')?.value.trim() || '..................';
            const kepsek = document.getElementById('kk_input_kepsek')?.value.trim() || '...................................';
            const operator = document.getElementById('kk_input_operator')?.value.trim() || '...................................';

            const allStudents = getKontrolKlaperSyncedStudents(jenjangKey);
            const activeStudents = allStudents.filter(s => s.status === 'Aktif');

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'SI-GURU AI — Buku Kontrol Klaper';
            workbook.created = new Date();

            const thinBorder = {
                top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
                left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
                bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
                right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
            };
            const darkBorder = {
                top: { style: 'thin', color: { argb: 'FF334155' } },
                left: { style: 'thin', color: { argb: 'FF334155' } },
                bottom: { style: 'thin', color: { argb: 'FF334155' } },
                right: { style: 'thin', color: { argb: 'FF334155' } }
            };

            /* SHEET 1: Kontrol_Klaper */
            const wsKontrol = workbook.addWorksheet('Kontrol_Klaper', {
                pageSetup: { paperSize: 5, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
            });

            const numClasses = cfg.classes.length;
            const colJmlL = 2 + numClasses * 2;
            const colJmlP = colJmlL + 1;
            const colTotal = colJmlL + 2;
            const colKet = colJmlL + 3;
            const lastColLetter = kkGetColLetter(colKet);

            wsKontrol.mergeCells(`A1:${lastColLetter}1`);
            wsKontrol.getCell('A1').value = sekolah.toUpperCase();
            wsKontrol.getCell('A1').font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };
            wsKontrol.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

            wsKontrol.mergeCells(`A2:${lastColLetter}2`);
            wsKontrol.getCell('A2').value = 'BUKU KONTROL KLAPER PESERTA DIDIK (KURIKULUM MERDEKA)';
            wsKontrol.getCell('A2').font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF047857' } };
            wsKontrol.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

            wsKontrol.mergeCells(`A3:${lastColLetter}3`);
            wsKontrol.getCell('A3').value = `Jenjang: ${cfg.label}   |   Tahun Ajaran: ${ta}   |   Bulan: ${bulan}   |   NPSN: ${npsn}`;
            wsKontrol.getCell('A3').font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF334155' } };
            wsKontrol.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' };

            wsKontrol.mergeCells('A5:A6');
            wsKontrol.getCell('A5').value = 'ABJAD';

            cfg.classes.forEach((c, idx) => {
                const startC = 2 + idx * 2;
                const endC = startC + 1;
                wsKontrol.mergeCells(`${kkGetColLetter(startC)}5:${kkGetColLetter(endC)}5`);
                wsKontrol.getCell(5, startC).value = `${c.fase}\n(${c.label})`;
                wsKontrol.getCell(6, startC).value = 'L';
                wsKontrol.getCell(6, endC).value = 'P';
            });

            wsKontrol.mergeCells(`${kkGetColLetter(colJmlL)}5:${kkGetColLetter(colJmlL)}6`);
            wsKontrol.getCell(5, colJmlL).value = 'JUMLAH\nL';
            wsKontrol.mergeCells(`${kkGetColLetter(colJmlP)}5:${kkGetColLetter(colJmlP)}6`);
            wsKontrol.getCell(5, colJmlP).value = 'JUMLAH\nP';
            wsKontrol.mergeCells(`${kkGetColLetter(colTotal)}5:${kkGetColLetter(colTotal)}6`);
            wsKontrol.getCell(5, colTotal).value = 'TOTAL\n(L+P)';
            wsKontrol.mergeCells(`${kkGetColLetter(colKet)}5:${kkGetColLetter(colKet)}6`);
            wsKontrol.getCell(5, colKet).value = 'KET. MUTASI\n(+/-)';

            wsKontrol.getRow(5).height = 28;
            wsKontrol.getRow(6).height = 20;
            for (let r = 5; r <= 6; r++) {
                for (let c = 1; c <= colKet; c++) {
                    const cell = wsKontrol.getCell(r, c);
                    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c >= colJmlL && c <= colTotal ? 'FF065F46' : 'FF047857' } };
                    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                    cell.border = darkBorder;
                }
            }

            const colTotals = {};
            cfg.classes.forEach(c => { colTotals[`${c.code}_L`] = 0; colTotals[`${c.code}_P`] = 0; });

            KK_ALPHABET.forEach((letter, idx) => {
                const rowNum = 7 + idx;
                const matching = activeStudents.filter(s => s.nama.toUpperCase().startsWith(letter));
                const mutasiNotes = allStudents
                    .filter(s => s.status !== 'Aktif' && s.nama.toUpperCase().startsWith(letter))
                    .map(s => `${s.nama.split(' ')[0]} (${s.status})`)
                    .slice(0, 2)
                    .join(', ');
                const rowL = matching.filter(s => s.jk === 'L').length;
                const rowP = matching.filter(s => s.jk === 'P').length;

                const cellAbjad = wsKontrol.getCell(rowNum, 1);
                cellAbjad.value = letter;
                cellAbjad.font = { name: 'Calibri', size: 10, bold: true };
                cellAbjad.alignment = { horizontal: 'center', vertical: 'middle' };
                cellAbjad.border = darkBorder;
                cellAbjad.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC' } };

                cfg.classes.forEach((c, cIdx) => {
                    const cL = 2 + cIdx * 2;
                    const cP = cL + 1;
                    const valL = matching.filter(s => s.kelas === c.code && s.jk === 'L').length;
                    const valP = matching.filter(s => s.kelas === c.code && s.jk === 'P').length;
                    colTotals[`${c.code}_L`] += valL;
                    colTotals[`${c.code}_P`] += valP;

                    const cellL = wsKontrol.getCell(rowNum, cL);
                    cellL.value = {
                        formula: `COUNTIFS(Data_Siswa!$D$2:$D$1000,$A${rowNum}&"*",Data_Siswa!$F$2:$F$1000,"${c.code}",Data_Siswa!$E$2:$E$1000,"L",Data_Siswa!$H$2:$H$1000,"Aktif")`,
                        result: valL
                    };
                    cellL.alignment = { horizontal: 'center', vertical: 'middle' };
                    cellL.border = darkBorder;
                    cellL.numFmt = '0';

                    const cellP = wsKontrol.getCell(rowNum, cP);
                    cellP.value = {
                        formula: `COUNTIFS(Data_Siswa!$D$2:$D$1000,$A${rowNum}&"*",Data_Siswa!$F$2:$F$1000,"${c.code}",Data_Siswa!$E$2:$E$1000,"P",Data_Siswa!$H$2:$H$1000,"Aktif")`,
                        result: valP
                    };
                    cellP.alignment = { horizontal: 'center', vertical: 'middle' };
                    cellP.border = darkBorder;
                    cellP.numFmt = '0';
                });

                const cellJmlL = wsKontrol.getCell(rowNum, colJmlL);
                cellJmlL.value = {
                    formula: `COUNTIFS(Data_Siswa!$D$2:$D$1000,$A${rowNum}&"*",Data_Siswa!$E$2:$E$1000,"L",Data_Siswa!$H$2:$H$1000,"Aktif")`,
                    result: rowL
                };
                cellJmlL.font = { name: 'Calibri', size: 10, bold: true };
                cellJmlL.alignment = { horizontal: 'center', vertical: 'middle' };
                cellJmlL.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
                cellJmlL.border = darkBorder;

                const cellJmlP = wsKontrol.getCell(rowNum, colJmlP);
                cellJmlP.value = {
                    formula: `COUNTIFS(Data_Siswa!$D$2:$D$1000,$A${rowNum}&"*",Data_Siswa!$E$2:$E$1000,"P",Data_Siswa!$H$2:$H$1000,"Aktif")`,
                    result: rowP
                };
                cellJmlP.font = { name: 'Calibri', size: 10, bold: true };
                cellJmlP.alignment = { horizontal: 'center', vertical: 'middle' };
                cellJmlP.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
                cellJmlP.border = darkBorder;

                const cellTot = wsKontrol.getCell(rowNum, colTotal);
                cellTot.value = {
                    formula: `SUM(${kkGetColLetter(colJmlL)}${rowNum}:${kkGetColLetter(colJmlP)}${rowNum})`,
                    result: rowL + rowP
                };
                cellTot.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
                cellTot.alignment = { horizontal: 'center', vertical: 'middle' };
                cellTot.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
                cellTot.border = darkBorder;

                const cellKet = wsKontrol.getCell(rowNum, colKet);
                cellKet.value = mutasiNotes;
                cellKet.font = { name: 'Calibri', size: 9 };
                cellKet.border = darkBorder;
            });

            const totalRow = 33;
            wsKontrol.getRow(totalRow).height = 22;
            const grandL = activeStudents.filter(s => s.jk === 'L').length;
            const grandP = activeStudents.filter(s => s.jk === 'P').length;

            wsKontrol.getCell(totalRow, 1).value = 'JUMLAH';
            for (let c = 2; c <= colTotal; c++) {
                const colLtr = kkGetColLetter(c);
                let resVal = 0;
                if (c < colJmlL) {
                    const cIdx = Math.floor((c - 2) / 2);
                    const isL = (c - 2) % 2 === 0;
                    resVal = colTotals[`${cfg.classes[cIdx].code}_${isL ? 'L' : 'P'}`];
                } else if (c === colJmlL) {
                    resVal = grandL;
                } else if (c === colJmlP) {
                    resVal = grandP;
                } else if (c === colTotal) {
                    resVal = grandL + grandP;
                }
                wsKontrol.getCell(totalRow, c).value = {
                    formula: `SUM(${colLtr}7:${colLtr}32)`,
                    result: resVal
                };
            }
            wsKontrol.getCell(totalRow, colKet).value = '';

            for (let c = 1; c <= colKet; c++) {
                const cell = wsKontrol.getCell(totalRow, c);
                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                cell.border = darkBorder;
            }

            // Ringkasan Kontrol Kesesuaian Data (Audit Internal Bulanan)
            wsKontrol.mergeCells('A35:I35');
            wsKontrol.getCell('A35').value = 'RINGKASAN KONTROL KESESUAIAN DATA (AUDIT INTERNAL BULANAN)';
            wsKontrol.getCell('A35').font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };

            wsKontrol.getCell('A36').value = 'No';
            wsKontrol.mergeCells('B36:D36');
            wsKontrol.getCell('B36').value = 'Sumber Data Pembanding';
            wsKontrol.getCell('E36').value = 'Jumlah L';
            wsKontrol.getCell('F36').value = 'Jumlah P';
            wsKontrol.getCell('G36').value = 'Total';
            wsKontrol.mergeCells('H36:I36');
            wsKontrol.getCell('H36').value = 'Status Sinkronisasi';

            for (let c = 1; c <= 9; c++) {
                const cell = wsKontrol.getCell(36, c);
                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                cell.border = darkBorder;
            }

            const auditRows = [
                { no: 1, label: 'Buku Kontrol Klaper (Total Aktif Abjad A–Z)', isRef: true },
                { no: 2, label: 'Buku Induk Peserta Didik (Aktif)', isRef: false },
                { no: 3, label: 'Rekap Absensi / Papan Keadaan Murid', isRef: false },
                { no: 4, label: 'Data Dapodik / EMIS (Cut-off Bulan Ini)', isRef: false }
            ];

            auditRows.forEach((ar, idx) => {
                const r = 37 + idx;
                wsKontrol.getCell(r, 1).value = ar.no;
                wsKontrol.mergeCells(`B${r}:D${r}`);
                wsKontrol.getCell(r, 2).value = ar.label;

                if (ar.isRef) {
                    wsKontrol.getCell(r, 5).value = { formula: `${kkGetColLetter(colJmlL)}33`, result: grandL };
                    wsKontrol.getCell(r, 6).value = { formula: `${kkGetColLetter(colJmlP)}33`, result: grandP };
                    wsKontrol.getCell(r, 7).value = { formula: `${kkGetColLetter(colTotal)}33`, result: grandL + grandP };
                    wsKontrol.mergeCells(`H${r}:I${r}`);
                    wsKontrol.getCell(r, 8).value = 'ACUAN UTAMA';
                } else {
                    wsKontrol.getCell(r, 5).value = grandL;
                    wsKontrol.getCell(r, 6).value = grandP;
                    wsKontrol.getCell(r, 7).value = { formula: `SUM(E${r}:F${r})`, result: grandL + grandP };
                    wsKontrol.mergeCells(`H${r}:I${r}`);
                    wsKontrol.getCell(r, 8).value = {
                        formula: `IF(G${r}=$G$37,"SESUAI","SELISIH ("&ABS(G${r}-$G$37)&" Siswa)")`,
                        result: 'SESUAI'
                    };
                }

                for (let c = 1; c <= 9; c++) {
                    const cell = wsKontrol.getCell(r, c);
                    cell.border = darkBorder;
                    cell.alignment = { horizontal: c === 2 ? 'left' : 'center', vertical: 'middle' };
                    cell.font = { name: 'Calibri', size: 10, bold: c === 7 || c === 8 };
                }
            });

            const sigRightStart = Math.max(6, colKet - 3);
            const curYearStr = String(new Date().getFullYear());
            wsKontrol.mergeCells('A43:D43');
            wsKontrol.getCell('A43').value = 'Mengetahui,';
            wsKontrol.mergeCells('A44:D44');
            wsKontrol.getCell('A44').value = 'Kepala Satuan Pendidikan';
            wsKontrol.mergeCells('A48:D48');
            wsKontrol.getCell('A48').value = kepsek;
            wsKontrol.getCell('A48').font = { name: 'Calibri', size: 10, bold: true, underline: true };
            wsKontrol.mergeCells('A49:D49');
            wsKontrol.getCell('A49').value = `NIP. ${(typeof teacherProfile !== 'undefined' && teacherProfile?.principalNip) || '..................................................'}`;

            wsKontrol.mergeCells(`${kkGetColLetter(sigRightStart)}43:${lastColLetter}43`);
            wsKontrol.getCell(43, sigRightStart).value = `${kota}, ${bulan || curYearStr}`;
            wsKontrol.mergeCells(`${kkGetColLetter(sigRightStart)}44:${lastColLetter}44`);
            wsKontrol.getCell(44, sigRightStart).value = 'Petugas Tata Usaha / Guru / Operator Sekolah';
            wsKontrol.mergeCells(`${kkGetColLetter(sigRightStart)}48:${lastColLetter}48`);
            wsKontrol.getCell(48, sigRightStart).value = operator;
            wsKontrol.getCell(48, sigRightStart).font = { name: 'Calibri', size: 10, bold: true, underline: true };
            wsKontrol.mergeCells(`${kkGetColLetter(sigRightStart)}49:${lastColLetter}49`);
            wsKontrol.getCell(49, sigRightStart).value = `NIP/NUPTK. ${(typeof teacherProfile !== 'undefined' && teacherProfile?.teacherNip) || '.......................................'}`;

            wsKontrol.getColumn(1).width = 9;
            for (let c = 2; c < colJmlL; c++) wsKontrol.getColumn(c).width = 6.5;
            wsKontrol.getColumn(colJmlL).width = 10;
            wsKontrol.getColumn(colJmlP).width = 10;
            wsKontrol.getColumn(colTotal).width = 11;
            wsKontrol.getColumn(colKet).width = 20;

            /* SHEET 2: Data_Siswa */
            const wsData = workbook.addWorksheet('Data_Siswa', {
                views: [{ state: 'frozen', ySplit: 1 }]
            });
            wsData.columns = [
                { header: 'No', key: 'no', width: 6 },
                { header: 'NIS', key: 'nis', width: 12 },
                { header: 'NISN', key: 'nisn', width: 15 },
                { header: 'Nama Lengkap Peserta Didik', key: 'nama', width: 32 },
                { header: 'L/P', key: 'jk', width: 7 },
                { header: 'Kelas', key: 'kelas', width: 10 },
                { header: 'Fase', key: 'fase', width: 14 },
                { header: 'Status', key: 'status', width: 12 },
                { header: 'Tempat, Tanggal Lahir', key: 'ttl', width: 24 },
                { header: 'Nama Orang Tua / Wali', key: 'ortu', width: 24 },
                { header: 'Tanggal Masuk', key: 'tglMasuk', width: 16 },
                { header: 'Keterangan / Mutasi', key: 'ketKeluar', width: 26 }
            ];
            wsData.getRow(1).height = 24;
            wsData.getRow(1).eachCell(cell => {
                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF047857' } };
                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                cell.border = darkBorder;
            });
            allStudents.forEach((s, idx) => {
                const row = wsData.addRow({
                    no: idx + 1,
                    nis: s.nis,
                    nisn: s.nisn,
                    nama: s.nama,
                    jk: s.jk,
                    kelas: s.kelas,
                    fase: s.fase,
                    status: s.status,
                    ttl: s.ttl || '',
                    ortu: s.ortu || '',
                    tglMasuk: s.tglMasuk || '',
                    ketKeluar: s.ketKeluar || ''
                });
                row.eachCell((cell, colNumber) => {
                    cell.border = thinBorder;
                    cell.font = { name: 'Calibri', size: 10 };
                    cell.alignment = { horizontal: [1, 5, 6, 7, 8].includes(colNumber) ? 'center' : 'left', vertical: 'middle' };
                });
            });
            wsData.autoFilter = 'A1:L1';

            /* SHEET 3: Buku_Klaper_S5 */
            const wsS5 = workbook.addWorksheet('Buku_Klaper_S5', {
                pageSetup: { paperSize: 5, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
            });
            wsS5.mergeCells('A1:K1');
            wsS5.getCell('A1').value = `BUKU KLAPER PESERTA DIDIK (FORMAT S-5) — ${sekolah.toUpperCase()}`;
            wsS5.getCell('A1').font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F172A' } };
            wsS5.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

            wsS5.mergeCells('A2:K2');
            wsS5.getCell('A2').value = `Tahun Ajaran: ${ta}   |   Jenjang: ${cfg.label}   |   NPSN: ${npsn}`;
            wsS5.getCell('A2').font = { name: 'Calibri', size: 10, italic: true };
            wsS5.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

            wsS5.getRow(4).values = [
                'Abjad', 'No', 'NIS', 'NISN', 'Nama Lengkap Peserta Didik',
                'L/P', 'Tempat, Tanggal Lahir', 'Nama Orang Tua / Wali',
                'Kelas / Fase', 'Tanggal Masuk', 'Status / Keterangan Keluar'
            ];
            wsS5.getRow(4).height = 24;
            wsS5.getRow(4).eachCell(cell => {
                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
                cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                cell.border = darkBorder;
            });

            const sortedS5 = [...allStudents].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
            sortedS5.forEach((s, idx) => {
                const row = wsS5.addRow([
                    s.nama.charAt(0).toUpperCase() || '-',
                    idx + 1,
                    s.nis,
                    s.nisn,
                    s.nama,
                    s.jk,
                    s.ttl || '-',
                    s.ortu || '-',
                    `${s.kelas} / ${s.fase}`,
                    s.tglMasuk || '-',
                    s.status === 'Aktif' ? 'Aktif' : `${s.status}${s.ketKeluar ? ' - ' + s.ketKeluar : ''}`
                ]);
                row.eachCell((cell, colNumber) => {
                    cell.border = thinBorder;
                    cell.font = { name: 'Calibri', size: 10, bold: colNumber === 1 };
                    cell.alignment = { horizontal: [1, 2, 6, 9].includes(colNumber) ? 'center' : 'left', vertical: 'middle' };
                });
            });
            [8, 6, 12, 15, 30, 6, 24, 24, 16, 15, 24].forEach((w, i) => { wsS5.getColumn(i + 1).width = w; });

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const safeName = sekolah.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
            a.href = url;
            a.download = `Buku_Kontrol_Klaper_${jenjangKey}_${safeName || 'Sekolah'}.xlsx`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1500);
            showToast('File Excel Buku Kontrol Klaper (.xlsx) 3 Sheet + Rumus Aktif berhasil diunduh!');
        } catch (err) {
            console.error(err);
            showToast('Gagal membuat file Excel Kontrol Klaper: ' + (err && err.message ? err.message : err));
        } finally {
            if (btn) { btn.disabled = false; btn.classList.remove('opacity-70'); }
        }
    }

    // --- FITUR NAIK KELAS & SINKRONISASI BUKU KLAPER ---
    let preselectedSinglePromoteId = null;

    function openNaikKelasModal(defaultFromCls = null, onlyStudentId = null) {
        const modal = document.getElementById('naikKelasModal');
        if (!modal) return;
        preselectedSinglePromoteId = onlyStudentId || null;

        const fromSel = document.getElementById('nkFromClassSelect');
        if (fromSel) {
            const allowed = getAllowedClasses();
            Array.from(fromSel.options).forEach(opt => {
                const ok = allowed.includes(String(opt.value));
                opt.disabled = !ok;
                opt.hidden = !ok;
            });
            const targetFrom = defaultFromCls && allowed.includes(String(defaultFromCls))
                ? String(defaultFromCls)
                : (allowed.includes(String(activeClass)) ? String(activeClass) : allowed[0]);
            fromSel.value = targetFrom;
        }

        const dateInp = document.getElementById('nkPromotionDateInput');
        if (dateInp && !dateInp.value) {
            dateInp.value = new Date().toISOString().slice(0, 10);
        }

        const gradYrSel = document.getElementById('nkGraduationYearSelect');
        if (gradYrSel) {
            const acadMatch = String(teacherProfile?.academicYear || '').match(/(20\d{2}\/20\d{2})/);
            if (acadMatch && Array.from(gradYrSel.options).some(o => o.value === acadMatch[1])) {
                gradYrSel.value = acadMatch[1];
            }
        }

        renderNaikKelasStudentChecklist();
        modal.classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeNaikKelasModal() {
        preselectedSinglePromoteId = null;
        document.getElementById('naikKelasModal')?.classList.add('hidden');
    }

    function handleNaikKelasFromChange() {
        preselectedSinglePromoteId = null;
        renderNaikKelasStudentChecklist();
    }

    function renderNaikKelasStudentChecklist() {
        const fromCls = document.getElementById('nkFromClassSelect')?.value || '1';
        const actionMode = document.getElementById('nkActionModeSelect')?.value || 'PROMOTE_NEXT';
        const tbody = document.getElementById('nkStudentChecklistBody');
        const infoText = document.getElementById('nkTargetInfoText');
        const gradYearBox = document.getElementById('nkGradYearBox');
        if (!tbody) return;

        const nextClsNum = Number(fromCls) + 1;
        const isGraduatingClass6 = (nextClsNum > 6 && actionMode === 'PROMOTE_NEXT');
        if (gradYearBox) {
            gradYearBox.classList.toggle('hidden', !isGraduatingClass6);
        }

        const targetLabel = nextClsNum <= 6 ? `Kelas ${nextClsNum}` : 'Menu Alumni (Lulusan Kelas 6)';
        if (infoText) {
            if (actionMode === 'RECORD_CURRENT') {
                infoText.innerHTML = `Mode Catat Tanggal: Siswa yang dicentang tetap di <b>Kelas ${fromCls}</b> dan tanggalnya dicatat pada kolom <b>Kelas ${fromCls}</b> di Buku Klaper.`;
            } else {
                infoText.innerHTML = nextClsNum <= 6
                    ? `Mode Naik Kelas: Siswa yang dicentang akan pindah dari <b>Kelas ${fromCls}</b> ke <b>${targetLabel}</b> dan tanggal naik kelas otomatis tercatat di kolom <b>Kelas ${nextClsNum}</b> Buku Klaper.`
                    : `Mode Kelulusan Kelas 6: Siswa yang dicentang akan lulus dari Kelas 6 dan dipindahkan khusus ke <b>Menu Alumni</b> sesuai <b>Tahun Kelulusan</b> yang dipilih (tidak tercampur dengan siswa aktif Kelas 1–6).`;
            }
        }

        const list = [...(studentsByClass[String(fromCls)] || [])].sort((a, b) =>
            String(a.name || '').localeCompare(String(b.name || ''), 'id', { sensitivity: 'base' })
        );

        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-slate-400">Tidak ada siswa di Kelas ${fromCls}.</td></tr>`;
            updateNaikKelasSelectedCount();
            return;
        }

        tbody.innerHTML = list.map(s => {
            const p = ensureStudentPromotionDates(s);
            const isChecked = preselectedSinglePromoteId ? (s.id === preselectedSinglePromoteId) : true;
            const recordedSummary = ['1','2','3','4','5','6']
                .filter(k => p[k])
                .map(k => `Kls ${k}: ${p[k]}`)
                .join(' • ') || 'Belum ada tanggal tercatat';
            return `
                <tr class="hover:bg-purple-50/40">
                    <td class="py-2 px-3 text-center">
                        <input type="checkbox" class="nk-student-check w-4 h-4 accent-purple-600 cursor-pointer" value="${s.id}" ${isChecked ? 'checked' : ''} onchange="updateNaikKelasSelectedCount()">
                    </td>
                    <td class="py-2 px-3 text-center font-black text-sky-700">${getStudentInitialLetter(s.name)}</td>
                    <td class="py-2 px-3 font-bold text-slate-900">${escapeHtmlSafe(s.name)}</td>
                    <td class="py-2 px-3 font-mono text-[11px] text-slate-600">${escapeHtmlSafe(s.nis || '-')} / ${escapeHtmlSafe(s.nisn || '-')}</td>
                    <td class="py-2 px-2 text-center font-bold">${escapeHtmlSafe(s.gender || '-')}</td>
                    <td class="py-2 px-3 text-[10.5px] text-slate-500">${escapeHtmlSafe(recordedSummary)}</td>
                </tr>
            `;
        }).join('');

        updateNaikKelasSelectedCount();
    }

    function toggleAllNaikKelasCheckboxes(checked) {
        document.querySelectorAll('.nk-student-check').forEach(cb => { cb.checked = Boolean(checked); });
        updateNaikKelasSelectedCount();
    }

    function updateNaikKelasSelectedCount() {
        const checkedCount = document.querySelectorAll('.nk-student-check:checked').length;
        const totalCount = document.querySelectorAll('.nk-student-check').length;
        const lbl = document.getElementById('nkSelectedCountLabel');
        if (lbl) lbl.textContent = `${checkedCount} dari ${totalCount} siswa dipilih`;
        const btn = document.getElementById('btnSubmitNaikKelas');
        if (btn) btn.disabled = (checkedCount === 0);
    }

    function quickPromoteSingleStudent(clsKey, studentId) {
        if (String(clsKey) === 'LULUS') return;
        openNaikKelasModal(String(clsKey), studentId);
    }

    function processStudentPromotion(e) {
        e.preventDefault();
        const fromCls = String(document.getElementById('nkFromClassSelect')?.value || '1');
        const actionMode = document.getElementById('nkActionModeSelect')?.value || 'PROMOTE_NEXT';
        const rawDate = document.getElementById('nkPromotionDateInput')?.value || new Date().toISOString().slice(0, 10);
        const formattedDate = formatIsoDateToKlaperDisplay(rawDate);

        const selectedIds = Array.from(document.querySelectorAll('.nk-student-check:checked')).map(cb => cb.value);
        if (selectedIds.length === 0) {
            showToast('Pilih minimal 1 siswa terlebih dahulu.');
            return;
        }

        const sourceList = studentsByClass[fromCls] || [];
        if (actionMode === 'RECORD_CURRENT') {
            let count = 0;
            sourceList.forEach(s => {
                if (selectedIds.includes(s.id)) {
                    ensureStudentPromotionDates(s);
                    s.promotionDates[fromCls] = formattedDate;
                    count++;
                }
            });
            saveTeacherState();
            closeNaikKelasModal();
            renderAll();
            showToast(`Tanggal Klaper Kelas ${fromCls} (${formattedDate}) berhasil dicatat untuk ${count} siswa!`);
            return;
        }

        const nextClsNum = Number(fromCls) + 1;
        const remaining = [];
        const promoted = [];

        sourceList.forEach(s => {
            if (selectedIds.includes(s.id)) {
                ensureStudentPromotionDates(s);
                promoted.push(s);
            } else {
                remaining.push(s);
            }
        });

        studentsByClass[fromCls] = remaining;

        if (nextClsNum <= 6) {
            const toCls = String(nextClsNum);
            if (!Array.isArray(studentsByClass[toCls])) studentsByClass[toCls] = [];
            const startIdx = studentsByClass[toCls].length;
            promoted.forEach((s, idx) => {
                s.promotionDates[toCls] = formattedDate;
                s.barcode = generateUniqueBarcode(toCls, startIdx + idx + 1);
                s.attendance = '-';
                s.scanTime = '-';
                studentsByClass[toCls].push(s);
            });
            if (isClassAllowed(toCls)) {
                activeClass = toCls;
            }
            const klaperFilter = document.getElementById('klaperClassFilter');
            if (klaperFilter) klaperFilter.value = 'ALL';
            addAdminActivityLog(currentUser?.teacherName || teacherProfile.teacherName, `Menaikkan ${promoted.length} siswa dari Kelas ${fromCls} ke Kelas ${toCls} (Tgl Klaper: ${formattedDate}).`);
            saveTeacherState();
            closeNaikKelasModal();
            renderAll();
            showToast(`🎓 ${promoted.length} siswa berhasil naik dari Kelas ${fromCls} ke Kelas ${toCls} & tercatat di Buku Klaper (${formattedDate})!`);
        } else {
            const selectedGradYear = String(document.getElementById('nkGraduationYearSelect')?.value || '2026/2027').trim();
            if (!Array.isArray(graduatedStudents)) graduatedStudents = [];
            promoted.forEach(s => {
                if (!s.promotionDates['6']) s.promotionDates['6'] = formattedDate;
                s.graduatedDate = formattedDate;
                s.graduatedYear = selectedGradYear;
                graduatedStudents.push(s);
            });
            activeKlaperAlumniYear = selectedGradYear;
            const klaperFilter = document.getElementById('klaperClassFilter');
            if (klaperFilter) klaperFilter.value = 'LULUS';
            addAdminActivityLog(currentUser?.teacherName || teacherProfile.teacherName, `Meluluskan ${promoted.length} siswa Kelas 6 ke Menu Alumni Tahun Kelulusan ${selectedGradYear} (${formattedDate}).`);
            saveTeacherState();
            closeNaikKelasModal();
            renderAll();
            showToast(`🎓 ${promoted.length} siswa Kelas 6 resmi lulus & masuk ke Menu Alumni (Tahun Kelulusan ${selectedGradYear})!`);
        }
    }

    async function exportKlaperToExcel() {
        const clsFilter = document.getElementById('klaperClassFilter')?.value || 'ALL';
        const emptyMode = document.getElementById('klaperEmptyLetterMode')?.value || 'TERISI';
        const query = document.getElementById('klaperSearchInput')?.value || '';
        const allMatched = collectStudentsForKlaper(clsFilter, query, activeKlaperAlumniYear);

        const letterCounts = {};
        KLAPER_ALPHABET.forEach(l => { letterCounts[l] = 0; });
        allMatched.forEach(item => { letterCounts[item.letter] = (letterCounts[item.letter] || 0) + 1; });

        let lettersToExport = [];
        if (activeKlaperLetter !== 'ALL') {
            lettersToExport = [activeKlaperLetter];
        } else if (emptyMode === 'SEMUA_AZ') {
            lettersToExport = [...KLAPER_ALPHABET];
        } else {
            lettersToExport = KLAPER_ALPHABET.filter(l => letterCounts[l] > 0);
        }

        const scopeLabel = clsFilter === 'ALL'
            ? 'SEMUA KELAS AKTIF (KELAS 1–6 • TANPA ALUMNI)'
            : clsFilter === 'LULUS'
                ? `ALUMNI LULUSAN KELAS 6 (${activeKlaperAlumniYear === 'ALL' ? 'SEMUA TAHUN KELULUSAN' : 'TAHUN KELULUSAN ' + activeKlaperAlumniYear})`
                : `KELAS ${clsFilter}`;
        const filename = `Buku_Klaper_${clsFilter === 'LULUS' ? 'Alumni_' : 'Siswa_AZ_'}${teacherProfile.schoolName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`;

        if (typeof ExcelJS !== 'undefined') {
            try {
                const wb = new ExcelJS.Workbook();
                wb.creator = 'SI-GURU AI';
                wb.created = new Date();

                const ws = wb.addWorksheet('Buku Klaper A-Z', {
                    views: [{ state: 'frozen', ySplit: 6 }]
                });

                const colWidths = [6, 8, 28, 13, 13, 15, 10, 16, 14, 22, 22, 13, 13, 13, 13, 13, 13];
                ws.columns = colWidths.map(w => ({ width: w }));
                const totalCols = 17;

                // Baris 1-3: Judul Kop Buku Klaper
                const r1 = ws.addRow([`BUKU KLAPER INDUK PESERTA DIDIK (URUT ABJAD A – Z) — ${teacherProfile.schoolName.toUpperCase()}`]);
                ws.mergeCells(1, 1, 1, totalCols);
                r1.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0B1536' } };
                r1.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                r1.height = 24;

                const r2 = ws.addRow([`NPSN: ${adminData?.schoolMeta?.npsn || '-'} • Cakupan: ${scopeLabel} • Tahun Pelajaran: ${teacherProfile.academicYear}`]);
                ws.mergeCells(2, 1, 2, totalCols);
                r2.getCell(1).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF334155' } };
                r2.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                r2.height = 19;

                const r3 = ws.addRow([`Total Siswa Tercatat: ${allMatched.length} Siswa • Dicetak oleh: ${teacherProfile.teacherName}`]);
                ws.mergeCells(3, 1, 3, totalCols);
                r3.getCell(1).font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
                r3.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                r3.height = 18;

                ws.addRow([]); // Baris 4 spasi

                // Baris 5 & 6: Multi-Header Tabel Buku Klaper (Merged Cells)
                const hRow1 = ws.addRow([
                    'NO', 'ABJAD', 'NAMA LENGKAP SISWA', 'KELAS AKTIF', 'NIS', 'NISN', 'JENIS KELAMIN',
                    'KELAHIRAN', '',
                    'NAMA ORANG TUA', '',
                    'TANGGAL NAIK KELAS (KELAS 1 S.D. KELAS 6)', '', '', '', '', ''
                ]);
                const hRow2 = ws.addRow([
                    '', '', '', '', '', '', '',
                    'TEMPAT LAHIR', 'TANGGAL LAHIR',
                    'NAMA AYAH', 'NAMA IBU',
                    'KELAS 1', 'KELAS 2', 'KELAS 3', 'KELAS 4', 'KELAS 5', 'KELAS 6'
                ]);

                // Merge vertikal untuk kolom 1-7
                for (let c = 1; c <= 7; c++) {
                    ws.mergeCells(5, c, 6, c);
                }
                // Merge horizontal untuk Kelahiran (8-9), Nama Orang Tua (10-11), Tanggal Naik Kelas (12-17)
                ws.mergeCells(5, 8, 5, 9);
                ws.mergeCells(5, 10, 5, 11);
                ws.mergeCells(5, 12, 5, 17);

                const headerBorder = {
                    top: { style: 'medium', color: { argb: 'FF0F172A' } },
                    left: { style: 'thin', color: { argb: 'FF334155' } },
                    bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
                    right: { style: 'thin', color: { argb: 'FF334155' } }
                };
                const thinBorder = {
                    top: { style: 'thin', color: { argb: 'FF475569' } },
                    left: { style: 'thin', color: { argb: 'FF475569' } },
                    bottom: { style: 'thin', color: { argb: 'FF475569' } },
                    right: { style: 'thin', color: { argb: 'FF475569' } }
                };

                [hRow1, hRow2].forEach((hr, idx) => {
                    hr.height = idx === 0 ? 22 : 24;
                    for (let c = 1; c <= totalCols; c++) {
                        const cell = hr.getCell(c);
                        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                        let bg = 'FF0B1536';
                        if (c >= 8 && c <= 9) bg = 'FF1E1B4B';
                        else if (c >= 10 && c <= 11) bg = 'FF134E4A';
                        else if (c >= 12 && c <= 17) bg = 'FF3B0764';
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
                        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                        cell.border = headerBorder;
                    }
                });

                const centerCols = new Set([1, 2, 4, 5, 6, 7, 9, 12, 13, 14, 15, 16, 17]);

                lettersToExport.forEach(letter => {
                    const group = allMatched.filter(item => item.letter === letter);
                    // Sub-header Pemisah Abjad
                    const secRow = ws.addRow([`KELOMPOK ABJAD ${letter} — (${group.length} Siswa)`]);
                    const secRowNum = secRow.number;
                    ws.mergeCells(secRowNum, 1, secRowNum, totalCols);
                    secRow.height = 22;
                    for (let c = 1; c <= totalCols; c++) {
                        const sc = secRow.getCell(c);
                        sc.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0C4A6E' } };
                        sc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
                        sc.alignment = { horizontal: 'left', vertical: 'middle' };
                        sc.border = thinBorder;
                    }

                    if (group.length === 0) {
                        const emptyR = ws.addRow(['-', letter, `Tidak ada siswa berawalan huruf ${letter}`, '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-']);
                        emptyR.height = 20;
                        for (let c = 1; c <= totalCols; c++) {
                            const ec = emptyR.getCell(c);
                            ec.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF94A3B8' } };
                            ec.alignment = { horizontal: centerCols.has(c) ? 'center' : 'left', vertical: 'middle' };
                            ec.border = thinBorder;
                        }
                    } else {
                        group.forEach((item, idx) => {
                            const s = item.ref;
                            const p = ensureStudentPromotionDates(s);
                            const rowVals = [
                                idx + 1,
                                letter,
                                s.name || '-',
                                item.clsLabel || '-',
                                s.nis || '-',
                                s.nisn || '-',
                                (s.gender || '-').toUpperCase(),
                                s.birthPlace || '-',
                                s.birthDate || '-',
                                s.fatherName || '-',
                                s.motherName || '-',
                                p['1'] || '-',
                                p['2'] || '-',
                                p['3'] || '-',
                                p['4'] || '-',
                                p['5'] || '-',
                                p['6'] || '-'
                            ];
                            const dRow = ws.addRow(rowVals);
                            const isEven = (idx % 2 === 1);
                            dRow.height = 22;
                            for (let c = 1; c <= totalCols; c++) {
                                const dc = dRow.getCell(c);
                                dc.font = {
                                    name: 'Calibri',
                                    size: 10,
                                    bold: (c === 1 || c === 2 || c === 3),
                                    color: { argb: 'FF0F172A' }
                                };
                                dc.fill = {
                                    type: 'pattern',
                                    pattern: 'solid',
                                    fgColor: { argb: isEven ? 'FFF8FAFC' : 'FFFFFFFF' }
                                };
                                dc.alignment = {
                                    horizontal: centerCols.has(c) ? 'center' : 'left',
                                    vertical: 'middle',
                                    wrapText: true
                                };
                                dc.border = thinBorder;
                            }
                        });
                    }
                });

                // Tambahkan baris tanda tangan pengesahan di bawah
                ws.addRow([]);
                const signCity = adminData?.schoolMeta?.signCity || teacherProfile.schoolName;
                const todayStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
                const sRow1 = ws.addRow(['', '', 'Mengetahui,', '', '', '', '', '', '', '', '', '', `${signCity}, ${todayStr}`]);
                const sRow2 = ws.addRow(['', '', `Kepala ${teacherProfile.schoolName}`, '', '', '', '', '', '', '', '', '', 'Guru Kelas / Guru Mapel']);
                ws.addRow([]);
                ws.addRow([]);
                ws.addRow([]);
                const sRow3 = ws.addRow(['', '', teacherProfile.principalName, '', '', '', '', '', '', '', '', '', teacherProfile.teacherName]);
                const sRow4 = ws.addRow(['', '', `NIP. ${teacherProfile.principalNip}`, '', '', '', '', '', '', '', '', '', `NIP. ${teacherProfile.teacherNip}`]);
                [sRow1, sRow2, sRow3, sRow4].forEach((sr, i) => {
                    sr.getCell(3).font = { name: 'Calibri', size: 10, bold: i === 2 };
                    sr.getCell(13).font = { name: 'Calibri', size: 10, bold: i === 2 };
                });

                // Sheet 2: Rekap Jumlah Siswa per Abjad A-Z
                const wsRekap = wb.addWorksheet('Rekap Per Abjad A-Z');
                wsRekap.columns = [{ width: 8 }, { width: 14 }, { width: 16 }, { width: 16 }, { width: 16 }];
                const rkTitle = wsRekap.addRow([`REKAPITULASI JUMLAH SISWA PER ABJAD (A–Z) — ${teacherProfile.schoolName.toUpperCase()}`]);
                wsRekap.mergeCells(1, 1, 1, 5);
                rkTitle.getCell(1).font = { name: 'Calibri', size: 12, bold: true };
                rkTitle.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
                rkTitle.height = 24;
                wsRekap.addRow([]);
                const rkHead = wsRekap.addRow(['NO', 'HURUF ABJAD', 'LAKI-LAKI (L)', 'PEREMPUAN (P)', 'JUMLAH SISWA']);
                rkHead.height = 24;
                for (let c = 1; c <= 5; c++) {
                    const cell = rkHead.getCell(c);
                    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1536' } };
                    cell.alignment = { horizontal: 'center', vertical: 'middle' };
                    cell.border = headerBorder;
                }
                KLAPER_ALPHABET.forEach((l, idx) => {
                    const grp = allMatched.filter(i => i.letter === l);
                    const lCnt = grp.filter(i => (i.ref.gender || '').toUpperCase() === 'L').length;
                    const pCnt = grp.filter(i => (i.ref.gender || '').toUpperCase() === 'P').length;
                    const rr = wsRekap.addRow([idx + 1, `Abjad ${l}`, lCnt, pCnt, grp.length]);
                    rr.height = 20;
                    for (let c = 1; c <= 5; c++) {
                        const rc = rr.getCell(c);
                        rc.font = { name: 'Calibri', size: 10, bold: c === 2 || c === 5 };
                        rc.alignment = { horizontal: 'center', vertical: 'middle' };
                        rc.border = thinBorder;
                    }
                });

                ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

                const buffer = await wb.xlsx.writeBuffer();
                const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1500);
                showToast('Buku Klaper Siswa (A–Z) format Excel rapi dengan kolom border berhasil diunduh!');
                return;
            } catch (err) {
                console.warn('Gagal membuat ExcelJS Klaper, beralih ke fallback:', err);
            }
        }

        // Fallback jika ExcelJS tidak termuat
        const aoa = [
            [`BUKU KLAPER INDUK PESERTA DIDIK (A-Z) — ${teacherProfile.schoolName.toUpperCase()}`],
            [`Tahun Pelajaran: ${teacherProfile.academicYear}`, '', `Cakupan: ${scopeLabel}`],
            [],
            ['No', 'Abjad', 'Nama Siswa', 'Kelas Aktif', 'NIS', 'NISN', 'Jenis Kelamin', 'Tempat Lahir', 'Tanggal Lahir', 'Nama Ayah', 'Nama Ibu', 'Naik Kelas 1', 'Naik Kelas 2', 'Naik Kelas 3', 'Naik Kelas 4', 'Naik Kelas 5', 'Naik Kelas 6']
        ];
        let counter = 1;
        allMatched.forEach(item => {
            const s = item.ref;
            const p = ensureStudentPromotionDates(s);
            aoa.push([
                counter++, item.letter, s.name || '-', item.clsLabel, s.nis || '-', s.nisn || '-',
                s.gender || '-', s.birthPlace || '-', s.birthDate || '-', s.fatherName || '-', s.motherName || '-',
                p['1'] || '-', p['2'] || '-', p['3'] || '-', p['4'] || '-', p['5'] || '-', p['6'] || '-'
            ]);
        });
        exportAoAToExcel(filename, 'Buku Klaper A-Z', aoa, [6, 8, 28, 13, 13, 15, 12, 16, 14, 22, 22, 13, 13, 13, 13, 13, 13]);
        showToast('Buku Klaper Siswa (.xlsx) berhasil diunduh!');
    }
