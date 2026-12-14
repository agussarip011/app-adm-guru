    // =========================================================================
    // 4. MASTER RENDER & ANTI-LAG SMART ACTIVE-TAB ENGINE (LAPIS 6)
    // =========================================================================
    const _dirtyTabRenderFlags = new Set();

    function renderSpecificTabById(tabId) {
        if (tabId === 'dashboard') {
            renderOverviewDashboard();
        } else if (tabId === 'siswa') {
            renderSiswaModule();
        } else if (tabId === 'klaper') {
            if (typeof renderKlaperModule === 'function') renderKlaperModule();
        } else if (tabId === 'buku-induk') {
            if (typeof renderBukuIndukModule === 'function') renderBukuIndukModule();
        } else if (tabId === 'nilai') {
            renderNilaiModule();
        } else if (tabId === 'absensi') {
            renderAbsensiModule();
        } else if (tabId === 'jurnal') {
            renderJurnalModule();
            renderKonselingModule();
        } else if (tabId === 'jadwal') {
            renderScheduleModule();
        } else if (tabId === 'rapat') {
            renderRapatGuruModule();
        } else if (tabId === 'kalender') {
            renderKalenderModule();
        } else if (tabId === 'kurikulum') {
            renderKurikulumModule();
        } else if (tabId === 'profil-guru') {
            if (typeof renderProfilGuruModule === 'function') renderProfilGuruModule();
        } else if (tabId === 'admin-dapodik') {
            if (!currentUser || currentUser.role !== 'ADMIN') return;
            if (typeof renderAdminDapodikTab === 'function') renderAdminDapodikTab();
            if (typeof renderAdminAll === 'function') renderAdminAll();
        } else if (String(tabId).startsWith('admin-')) {
            if (!currentUser || currentUser.role !== 'ADMIN') return;
            if (typeof renderAdminAll === 'function') renderAdminAll();
        }
    }

    function renderAll(forceAll = false) {
        applyTeacherProfileUI();
        if (typeof syncAttendanceForActiveSession === 'function') {
            getAllowedClasses().forEach(c => syncAttendanceForActiveSession(c));
        }

        const activeTab = typeof getCurrentVisibleTabId === 'function' ? getCurrentVisibleTabId() : 'dashboard';
        const allTabs = ['dashboard', 'siswa', 'klaper', 'buku-induk', 'nilai', 'absensi', 'jurnal', 'jadwal', 'rapat', 'kalender', 'kurikulum', 'profil-guru', 'admin-overview'];

        if (forceAll) {
            _dirtyTabRenderFlags.clear();
            renderOverviewDashboard();
            renderSiswaModule();
            if (typeof renderKlaperModule === 'function') renderKlaperModule();
            if (typeof renderBukuIndukModule === 'function') renderBukuIndukModule();
            renderNilaiModule();
            renderAbsensiModule();
            renderJurnalModule();
            renderKonselingModule();
            renderScheduleModule();
            renderRapatGuruModule();
            renderKalenderModule();
            renderKurikulumModule();
            if (typeof renderProfilGuruModule === 'function') renderProfilGuruModule();
            if (typeof renderAdminAll === 'function') renderAdminAll();
        } else {
            // Anti-Lag: Hanya render tab yang sedang terlihat di layar + ringkasan header/badge
            allTabs.forEach(t => {
                if (t !== activeTab) _dirtyTabRenderFlags.add(t);
            });
            renderOverviewDashboard();
            if (activeTab !== 'dashboard') {
                renderSpecificTabById(activeTab);
            }
            if (currentUser && currentUser.role === 'ADMIN' && typeof renderAdminAll === 'function' && !String(activeTab).startsWith('admin-')) {
                // Pastikan badge admin selalu sinkron tanpa render berat
                const pendingCount = (adminData.adminDocumentsQueue || []).filter(d => d.status === 'PENDING').length;
                const bPending = document.getElementById('badgeAdminPendingDocs');
                if (bPending) bPending.textContent = pendingCount;
            }
        }
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function applyTeacherProfileUI() {
        const activeLabelName = currentUser ? currentUser.teacherName : teacherProfile.teacherName;
        const activeLabelSubj = currentUser && currentUser.role === 'ADMIN' ? 'ADMIN SEKOLAH' : (currentUser ? currentUser.shortSubject : teacherProfile.shortSubject);
        document.getElementById('sidebarTeacherLabel').textContent = `${activeLabelName} • ${activeLabelSubj}`;
        syncHeaderAcademicSemesterUI();

        // Update Sidebar Brand Header (Nama Sekolah & Logo)
        const brandTitleEl = document.getElementById('sidebarBrandTitle');
        const brandSubEl = document.getElementById('sidebarBrandSubtitleText');
        const brandLogoImg = document.getElementById('sidebarBrandLogoImg');
        const brandIcon = document.getElementById('sidebarBrandFallbackIcon');
        const meta = adminData?.schoolMeta || {};
        if (brandTitleEl) brandTitleEl.textContent = (teacherProfile.schoolName || 'SDN CIPTAGUMATI').toUpperCase();
        if (brandSubEl) brandSubEl.textContent = (meta.brandSubtitle || 'DASHBOARD').toUpperCase();
        const bestLogo = meta.logoRight || meta.logoLeft || '';
        if (brandLogoImg && brandIcon) {
            if (bestLogo) {
                brandLogoImg.src = bestLogo;
                brandLogoImg.classList.remove('hidden');
                brandIcon.classList.add('hidden');
            } else {
                brandLogoImg.classList.add('hidden');
                brandIcon.classList.remove('hidden');
            }
        }

        // Update Sidebar Bottom Avatar Foto Profil Guru
        const avImg = document.getElementById('sidebarProfileAvatarImg');
        const avIcon = document.getElementById('sidebarProfileAvatarIcon');
        const photoUrl = currentUser?.photoUrl || teacherProfile.photoUrl || '';
        if (avImg && avIcon) {
            if (photoUrl) {
                avImg.src = photoUrl;
                avImg.classList.remove('hidden');
                avIcon.classList.add('hidden');
            } else {
                avImg.classList.add('hidden');
                avIcon.classList.remove('hidden');
            }
        }

        const kopEl = document.getElementById('printHeaderKop');
        if (kopEl && typeof buildSchoolKopHtml === 'function') {
            kopEl.innerHTML = buildSchoolKopHtml(false);
        } else {
            const pSch = document.getElementById('printSchoolName');
            if (pSch) pSch.textContent = teacherProfile.schoolName.toUpperCase();
        }
        document.getElementById('printHeaderMeta').textContent = `Guru: ${teacherProfile.teacherName} (NIP. ${teacherProfile.teacherNip}) • Mapel: ${teacherProfile.subjectName} • ${teacherProfile.academicYear}`;
        document.getElementById('nilaiSubjectInput').value = teacherProfile.shortSubject;
        document.getElementById('nilaiKktpInput').value = teacherProfile.kktp || 75;
        document.getElementById('barChartSubjBadge').textContent = teacherProfile.shortSubject;
    }

    function getStudentCategoryStats(s, clsOverride) {
        const cls = String(clsOverride || activeClass);
        const curSem = getActiveSemesterCode();
        const sessions = (dailyAssessmentLogs || []).filter(l => String(l.kelas) === cls && String(l.semester || '1') === curSem);

        const collectCatValues = (cat, fallbackFields) => {
            const vals = [];
            sessions.filter(l => l.category === cat).forEach(l => {
                const raw = l.scores ? l.scores[s.id] : null;
                if (raw !== null && raw !== undefined && raw !== '' && !isNaN(Number(raw))) {
                    vals.push(Number(raw));
                }
            });
            if (vals.length === 0 && Array.isArray(fallbackFields)) {
                fallbackFields.forEach(f => {
                    const v = s[f];
                    if (v !== null && v !== undefined && v !== '' && !isNaN(Number(v))) {
                        vals.push(Number(v));
                    }
                });
            }
            if (vals.length === 0) return { avg: null, count: 0, values: [] };
            const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
            return { avg, count: vals.length, values: vals };
        };

        const uh = collectCatValues('ULANGAN_HARIAN', ['tp1', 'tp2', 'tp3', 'tp4']);
        const prak = collectCatValues('PRAKTIK_HARIAN', ['praktik']);
        const stsData = collectCatValues('STS', ['sts']);
        const sasData = collectCatValues('SAS', ['sas']);

        return {
            uhAvg: uh.avg,
            uhCount: uh.count,
            prakAvg: prak.avg,
            prakCount: prak.count,
            sts: stsData.avg,
            sas: sasData.avg
        };
    }

    function calcStudentFinalScore(s, clsOverride) {
        const st = getStudentCategoryStats(s, clsOverride);
        const parts = [
            { val: st.uhAvg, w: 0.30 },
            { val: st.prakAvg, w: 0.30 },
            { val: st.sts, w: 0.20 },
            { val: st.sas, w: 0.20 }
        ].filter(p => p.val !== null && !isNaN(p.val));

        if (parts.length === 0) return null;
        const totalW = parts.reduce((acc, p) => acc + p.w, 0);
        const weighted = parts.reduce((acc, p) => acc + (p.val * p.w), 0);
        return Math.round(weighted / totalW);
    }

    function getScorePredicate(score) {
        if (score === null || score === undefined || isNaN(score)) {
            return { letter: '—', short: '—', badge: 'bg-slate-100 text-slate-500' };
        }
        const kktp = Number(teacherProfile.kktp) || 75;
        if (score >= 90) return { letter: 'A (Distinction)', short: 'A', badge: 'bg-purple-100 text-purple-800' };
        if (score >= 80) return { letter: 'B (Credit)', short: 'B', badge: 'bg-emerald-100 text-emerald-800' };
        if (score >= kktp) return { letter: 'C (Pass)', short: 'C', badge: 'bg-blue-100 text-blue-800' };
        return { letter: 'D (Remedial)', short: 'D', badge: 'bg-orange-100 text-orange-800' };
    }

    function normalizeDataUrlForExcel(dataUrl) {
        return new Promise((resolve) => {
            if (!dataUrl || typeof dataUrl !== 'string') return resolve(null);
            if (dataUrl.startsWith('data:image/jpeg;base64,') || dataUrl.startsWith('data:image/jpg;base64,')) {
                return resolve({ base64: dataUrl.split(',')[1], extension: 'jpeg' });
            }
            if (dataUrl.startsWith('data:image/png;base64,')) {
                return resolve({ base64: dataUrl.split(',')[1], extension: 'png' });
            }
            const img = new Image();
            img.onload = () => {
                const c = document.createElement('canvas');
                c.width = img.width;
                c.height = img.height;
                c.getContext('2d').drawImage(img, 0, 0);
                const jpg = c.toDataURL('image/jpeg', 0.92);
                resolve({ base64: jpg.split(',')[1], extension: 'jpeg' });
            };
            img.onerror = () => resolve(null);
            img.src = dataUrl;
        });
    }

    async function exportAoAToExcel(filename, sheetName, aoaRows, colWidths, options = {}) {
        if (typeof ExcelJS !== 'undefined') {
            try {
                const wb = new ExcelJS.Workbook();
                wb.creator = 'SI-GURU AI';
                wb.created = new Date();
                const ws = wb.addWorksheet((sheetName || 'Data').slice(0, 31), {
                    views: [{ state: 'frozen', ySplit: 0 }]
                });

                const numCols = Math.max(
                    1,
                    (colWidths || []).length,
                    ...aoaRows.map(r => (Array.isArray(r) ? r.length : 0))
                );

                // Deteksi baris header tabel (setelah baris kosong kop, atau baris 0 jika langsung tabel)
                let headerRowIdx = 0;
                for (let i = 0; i < Math.min(5, aoaRows.length - 1); i++) {
                    if (!aoaRows[i] || aoaRows[i].length === 0) {
                        headerRowIdx = i + 1;
                        break;
                    }
                }

                // Hitung lebar kolom optimal agar tulisan rapi & tidak terpotong
                const finalWidths = [];
                for (let c = 0; c < numCols; c++) {
                    let w = (colWidths && colWidths[c]) ? Number(colWidths[c]) : 14;
                    for (let r = headerRowIdx; r < aoaRows.length; r++) {
                        const val = aoaRows[r]?.[c];
                        if (val !== null && val !== undefined) {
                            const longestLine = String(val).split(/\r?\n/).reduce((mx, ln) => Math.max(mx, ln.length), 0);
                            if (r === headerRowIdx) w = Math.max(w, Math.min(34, longestLine + 4));
                            else w = Math.max(w, Math.min(48, longestLine + 3));
                        }
                    }
                    finalWidths.push(Math.max(6, Math.min(54, w)));
                }
                ws.columns = finalWidths.map(w => ({ width: w }));

                const thinBorder = {
                    top: { style: 'thin', color: { argb: 'FF475569' } },
                    left: { style: 'thin', color: { argb: 'FF475569' } },
                    bottom: { style: 'thin', color: { argb: 'FF475569' } },
                    right: { style: 'thin', color: { argb: 'FF475569' } }
                };
                const headerBorder = {
                    top: { style: 'medium', color: { argb: 'FF0F172A' } },
                    left: { style: 'thin', color: { argb: 'FF334155' } },
                    bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
                    right: { style: 'thin', color: { argb: 'FF334155' } }
                };

                const centerKeywords = ['no', 'nis', 'nisn', 'kelas', 'kode', 'status', 'tanggal', 'tg', 'tb', 'bb', 'tinggi', 'berat', 'sts', 'sas', 'nilai', 'predikat', 'rata', 'hadir', 'kelengkapan', 'foto', 'jenis kelamin', 'l/p'];
                const headerArr = aoaRows[headerRowIdx] || [];
                const colCenterMap = headerArr.map(h => {
                    const low = String(h || '').toLowerCase();
                    return centerKeywords.some(k => low === k || low.startsWith(k + ' ') || low.includes('(' + k) || low.includes('rata') || low.includes('nilai') || low.includes('foto'));
                });

                aoaRows.forEach((rawRow, rIdx) => {
                    const rowNum = rIdx + 1;
                    const rowVals = Array.isArray(rawRow) ? [...rawRow] : [];
                    if (rIdx >= headerRowIdx) {
                        while (rowVals.length < numCols) rowVals.push('');
                    }
                    const excelRow = ws.addRow(rowVals);

                    if (rIdx < headerRowIdx) {
                        if (rowVals.length === 0) {
                            excelRow.height = 10;
                            return;
                        }
                        if (rowVals.length === 1 && numCols > 1) {
                            ws.mergeCells(rowNum, 1, rowNum, numCols);
                            const cell = excelRow.getCell(1);
                            cell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0B1536' } };
                            cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                            excelRow.height = 26;
                        } else {
                            excelRow.eachCell(cell => {
                                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF334155' } };
                                cell.alignment = { vertical: 'middle' };
                            });
                            excelRow.height = 20;
                        }
                    } else if (rIdx === headerRowIdx) {
                        let maxHeaderLines = 1;
                        for (let c = 1; c <= numCols; c++) {
                            const cell = excelRow.getCell(c);
                            const txt = String(cell.value ?? '');
                            const lines = Math.ceil(Math.max(1, txt.length) / Math.max(6, finalWidths[c - 1] - 2));
                            maxHeaderLines = Math.max(maxHeaderLines, lines);
                            cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
                            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1536' } };
                            cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                            cell.border = headerBorder;
                        }
                        excelRow.height = Math.max(28, maxHeaderLines * 15 + 10);
                    } else {
                        const isEvenData = ((rIdx - headerRowIdx) % 2 === 0);
                        let maxLines = 1;
                        for (let c = 1; c <= numCols; c++) {
                            const cell = excelRow.getCell(c);
                            const txt = String(cell.value ?? '');
                            const colW = finalWidths[c - 1] || 14;
                            const segs = txt.split(/\r?\n/);
                            const cellLines = segs.reduce((acc, seg) => acc + Math.ceil(Math.max(1, seg.length) / Math.max(6, colW - 2)), 0);
                            maxLines = Math.max(maxLines, cellLines);

                            cell.font = { name: 'Calibri', size: 10, bold: c === 1, color: { argb: 'FF0F172A' } };
                            cell.fill = {
                                type: 'pattern',
                                pattern: 'solid',
                                fgColor: { argb: isEvenData ? 'FFF8FAFC' : 'FFFFFFFF' }
                            };
                            cell.alignment = {
                                horizontal: colCenterMap[c - 1] ? 'center' : 'left',
                                vertical: 'middle',
                                wrapText: true
                            };
                            cell.border = thinBorder;
                        }
                        const minH = (options.minRowHeights && options.minRowHeights[rowNum]) ? options.minRowHeights[rowNum] : 22;
                        excelRow.height = Math.max(minH, maxLines * 14.5 + 8);
                    }
                });

                // Sisipkan gambar/foto asli ke dalam sel Excel jika ada
                if (Array.isArray(options.images) && options.images.length > 0) {
                    for (const imgSpec of options.images) {
                        const norm = await normalizeDataUrlForExcel(imgSpec.dataUrl);
                        if (!norm || !norm.base64) continue;
                        const imgId = wb.addImage({ base64: norm.base64, extension: norm.extension });
                        ws.addImage(imgId, {
                            tl: { col: imgSpec.colZeroBased + 0.08, row: imgSpec.rowZeroBased + 0.08 },
                            ext: { width: imgSpec.widthPx || 142, height: imgSpec.heightPx || 100 },
                            editAs: 'oneCell'
                        });
                    }
                }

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
                return true;
            } catch (err) {
                console.warn('ExcelJS fallback ke SheetJS:', err);
            }
        }

        if (typeof XLSX !== 'undefined') {
            const wb = XLSX.utils.book_new();
            const ws = XLSX.utils.aoa_to_sheet(aoaRows);
            if (Array.isArray(colWidths)) {
                ws['!cols'] = colWidths.map(w => ({ wch: w }));
            }
            XLSX.utils.book_append_sheet(wb, ws, (sheetName || 'Data').slice(0, 31));
            XLSX.writeFile(wb, filename);
            return true;
        }
        const csv = '\ufeff' + aoaRows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename.replace(/\.xlsx$/i, '.csv');
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        return false;
    }

    function parseSiGuruMonthNumber(dateStr) {
        if (!dateStr) return null;
        const s = String(dateStr).trim();
        const isoMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
        if (isoMatch) {
            const m = Number(isoMatch[2]);
            return (m >= 1 && m <= 12) ? m : null;
        }
        const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
        if (dmyMatch) {
            const m = Number(dmyMatch[2]);
            return (m >= 1 && m <= 12) ? m : null;
        }
        const lower = s.toLowerCase();
        const monthTokens = [
            ['januari', 1], ['jan', 1],
            ['februari', 2], ['feb', 2],
            ['maret', 3], ['mar', 3],
            ['april', 4], ['apr', 4],
            ['mei', 5], ['may', 5],
            ['juni', 6], ['jun', 6],
            ['juli', 7], ['jul', 7],
            ['agustus', 8], ['agu', 8], ['ags', 8], ['aug', 8],
            ['september', 9], ['sep', 9],
            ['oktober', 10], ['okt', 10], ['oct', 10],
            ['november', 11], ['nov', 11],
            ['desember', 12], ['des', 12], ['dec', 12]
        ];
        for (let i = 0; i < monthTokens.length; i++) {
            if (lower.includes(monthTokens[i][0])) return monthTokens[i][1];
        }
        return null;
    }

    function parseSiGuruTimeRangeMinutes(jamLabel) {
        if (!jamLabel) return null;
        const m = String(jamLabel).match(/(\d{1,2})[:.](\d{2})\s*[–\-]\s*(\d{1,2})[:.](\d{2})/);
        if (!m) return null;
        const start = Number(m[1]) * 60 + Number(m[2]);
        const end = Number(m[3]) * 60 + Number(m[4]);
        if (isNaN(start) || isNaN(end)) return null;
        return { start, end };
    }

    function computeSiGuruRealAttendanceStats(allowedClasses = []) {
        const perClass = {};
        const monthlySessions = {};
        for (let m = 1; m <= 12; m++) monthlySessions[m] = 0;

        allowedClasses.forEach(cKey => {
            const list = studentsByClass[String(cKey)] || [];
            const todayPresent = list.filter(s => (s.attendance || '-') === 'H').length;
            const todayMarked = list.filter(s => ['H', 'S', 'I', 'A'].includes(s.attendance || '-')).length;
            perClass[String(cKey)] = {
                todayPresent,
                todayTotal: list.length,
                todayMarked,
                todayPct: todayMarked > 0 ? Math.round((todayPresent / todayMarked) * 100) : 0,
                histSessions: 0,
                histPresent: 0,
                histMarked: 0,
                histPct: 0,
                effectivePct: 0,
                hasData: false
            };
        });

        let sessionCount = 0;
        let totalHistPresent = 0;
        let totalHistMarked = 0;

        Object.entries(attendanceSessionRecords || {}).forEach(([key, recMap]) => {
            if (!recMap || typeof recMap !== 'object') return;
            const parts = String(key).split('|');
            const cls = String(parts[0] || '');
            const dateStr = parts[1] || '';
            if (!perClass[cls]) return;

            const entries = Object.values(recMap);
            const markedEntries = entries.filter(v => v && ['H', 'S', 'I', 'A'].includes(v.status));
            if (markedEntries.length === 0) return;

            const presEntries = markedEntries.filter(v => v.status === 'H').length;
            sessionCount++;
            perClass[cls].histSessions++;
            perClass[cls].histPresent += presEntries;
            perClass[cls].histMarked += markedEntries.length;
            totalHistPresent += presEntries;
            totalHistMarked += markedEntries.length;

            const mNum = parseSiGuruMonthNumber(dateStr);
            if (mNum) monthlySessions[mNum] = (monthlySessions[mNum] || 0) + 1;
        });

        let totalTodayPresent = 0;
        let totalTodayMarked = 0;
        allowedClasses.forEach(cKey => {
            const info = perClass[String(cKey)];
            totalTodayPresent += info.todayPresent;
            totalTodayMarked += info.todayMarked;
            if (info.histMarked > 0) {
                info.histPct = Math.round((info.histPresent / info.histMarked) * 100);
                info.effectivePct = info.histPct;
                info.hasData = true;
            } else if (info.todayMarked > 0) {
                info.effectivePct = info.todayPct;
                info.hasData = true;
            }
        });

        let overallPct = null;
        if (totalHistMarked > 0) {
            overallPct = Math.round((totalHistPresent / totalHistMarked) * 100);
        } else if (totalTodayMarked > 0) {
            overallPct = Math.round((totalTodayPresent / totalTodayMarked) * 100);
        }

        return {
            perClass,
            sessionCount,
            monthlySessions,
            overallPct,
            hasAnyAttendance: overallPct !== null
        };
    }

    function buildSmoothSvgCurveFromSeries(rawValues, width, height, padX = 2, padTop = 4, padBottom = 5) {
        const vals = Array.isArray(rawValues) && rawValues.length > 0 ? rawValues.map(v => Math.max(0, Math.min(100, Number(v) || 0))) : [0, 0];
        if (vals.length === 1) vals.push(vals[0]);
        const n = vals.length;
        const usableW = Math.max(10, width - padX * 2);
        const usableH = Math.max(6, height - padTop - padBottom);
        const points = vals.map((v, i) => ({
            x: padX + (i / (n - 1)) * usableW,
            y: (height - padBottom) - (v / 100) * usableH
        }));

        let lineD = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
        for (let i = 0; i < points.length - 1; i++) {
            const p0 = points[i];
            const p1 = points[i + 1];
            const dx = (p1.x - p0.x) * 0.45;
            const c1x = p0.x + dx;
            const c2x = p1.x - dx;
            lineD += ` C ${c1x.toFixed(1)} ${p0.y.toFixed(1)}, ${c2x.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
        }
        const firstPt = points[0];
        const lastPt = points[points.length - 1];
        const areaD = `${lineD} L ${lastPt.x.toFixed(1)} ${(height - 2).toFixed(1)} L ${firstPt.x.toFixed(1)} ${(height - 2).toFixed(1)} Z`;
        const midIdx = Math.max(0, Math.min(points.length - 2, Math.floor(points.length * 0.7)));
        return {
            lineD,
            areaD,
            points,
            midPoint: points[midIdx],
            endPoint: lastPt
        };
    }

    function updateSiGuruKpiSparkline(idx, values) {
        const curve = buildSmoothSvgCurveFromSeries(values, 160, 32, 2, 4, 5);
        const areaEl = document.getElementById(`v35KpiArea${idx}`);
        const pathEl = document.getElementById(`v35KpiPath${idx}`);
        const glowEl = document.getElementById(`v35KpiGlow${idx}`);
        const sheenEl = document.getElementById(`v35KpiSheen${idx}`);
        const haloEl = document.getElementById(`v35KpiHalo${idx}`);
        const dotEl = document.getElementById(`v35KpiDot${idx}`);
        if (areaEl) areaEl.setAttribute('d', curve.areaD);
        if (pathEl) pathEl.setAttribute('d', curve.lineD);
        if (glowEl) glowEl.setAttribute('d', curve.lineD);
        if (sheenEl) sheenEl.setAttribute('d', curve.lineD);
        if (haloEl) {
            haloEl.setAttribute('cx', curve.endPoint.x.toFixed(1));
            haloEl.setAttribute('cy', curve.endPoint.y.toFixed(1));
        }
        if (dotEl) {
            dotEl.setAttribute('cx', curve.endPoint.x.toFixed(1));
            dotEl.setAttribute('cy', curve.endPoint.y.toFixed(1));
        }
    }

    function buildClassTrendSeries(cKey, kktp, classAttInfo) {
        const curSem = getActiveSemesterCode();
        const list = studentsByClass[String(cKey)] || [];
        let series = [];
        let sourceMode = 'NONE';
        let tooltip = 'Belum ada data nilai atau absensi';

        // 1. Cek riwayat penilaian harian kelas secara kronologis
        const classLogs = (dailyAssessmentLogs || [])
            .filter(l => String(l.kelas) === String(cKey) && String(l.semester || '1') === curSem)
            .slice()
            .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
        const logAvgs = [];
        classLogs.forEach(l => {
            const vals = Object.values(l.scores || {}).map(Number).filter(v => !isNaN(v));
            if (vals.length > 0) {
                logAvgs.push(Math.round(vals.reduce((a, b) => a + b, 0) / vals.length));
            }
        });

        if (logAvgs.length >= 2) {
            const recent = logAvgs.slice(-5);
            series = recent;
            sourceMode = 'SCORE';
            tooltip = `Tren ${recent.length} sesi penilaian (rata-rata terbaru ${recent[recent.length - 1]}%)`;
        } else if (list.length > 0) {
            // 2. Cek komponen nilai siswa (UH, Praktik, STS, SAS, Akhir)
            const compSums = { uh: [], prak: [], sts: [], sas: [], fin: [] };
            list.forEach(s => {
                const st = getStudentCategoryStats(s, cKey);
                const fin = calcStudentFinalScore(s, cKey);
                if (st.uhAvg !== null) compSums.uh.push(st.uhAvg);
                if (st.prakAvg !== null) compSums.prak.push(st.prakAvg);
                if (st.sts !== null) compSums.sts.push(st.sts);
                if (st.sas !== null) compSums.sas.push(st.sas);
                if (fin !== null) compSums.fin.push(fin);
            });
            const meanOf = (arr) => arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null;
            const pts = [meanOf(compSums.uh), meanOf(compSums.prak), meanOf(compSums.sts), meanOf(compSums.sas), meanOf(compSums.fin)].filter(v => v !== null);
            if (pts.length > 0) {
                series = pts;
                sourceMode = 'SCORE';
                tooltip = `Tren komponen nilai (akhir ${pts[pts.length - 1]}%)`;
            }
        }

        // 3. Jika nilai belum ada, gunakan data kehadiran riil kelas
        if (series.length === 0 && classAttInfo && classAttInfo.hasData) {
            sourceMode = 'ATT';
            if (classAttInfo.histMarked > 0 && classAttInfo.todayMarked > 0) {
                series = [classAttInfo.histPct, classAttInfo.histPct, classAttInfo.todayPct];
            } else {
                series = [classAttInfo.effectivePct, classAttInfo.effectivePct];
            }
            tooltip = `Kehadiran riil kelas ${classAttInfo.effectivePct}%`;
        }

        if (series.length === 0) {
            return {
                hasData: false,
                pointsStr: '2,15 15,15 28,15 42,15 58,15',
                motionPath: 'M 2 15 L 15 15 L 28 15 L 42 15 L 58 15',
                endX: 58,
                endY: 15,
                stroke: '#94a3b8',
                glow: '#cbd5e1',
                orbStroke: '#64748b',
                tooltip
            };
        }

        // Resample ke tepat 5 titik X agar selaras dengan polyline 60x20
        const xCoords = [2, 15, 28, 42, 58];
        const fiveVals = xCoords.map((_, idx) => {
            if (series.length === 1) return series[0];
            const pos = (idx / 4) * (series.length - 1);
            const lo = Math.floor(pos);
            const hi = Math.min(series.length - 1, Math.ceil(pos));
            const t = pos - lo;
            return series[lo] * (1 - t) + series[hi] * t;
        });

        const coords = fiveVals.map((v, i) => {
            const clamped = Math.max(0, Math.min(100, v));
            const y = 17 - (clamped / 100) * 14;
            return { x: xCoords[i], y: Number(y.toFixed(1)) };
        });

        const lastVal = fiveVals[fiveVals.length - 1];
        const isHealthy = sourceMode === 'ATT' ? (lastVal >= 80) : (lastVal >= kktp);

        return {
            hasData: true,
            pointsStr: coords.map(p => `${p.x},${p.y}`).join(' '),
            motionPath: 'M ' + coords.map(p => `${p.x} ${p.y}`).join(' L '),
            endX: coords[coords.length - 1].x,
            endY: coords[coords.length - 1].y,
            stroke: isHealthy ? '#10b981' : '#f59e0b',
            glow: isHealthy ? '#34d399' : '#fbbf24',
            orbStroke: isHealthy ? '#059669' : '#b45309',
            tooltip
        };
    }

    function renderOverviewDashboard() {
        const kktp = Number(teacherProfile.kktp) || 75;
        const allowedClasses = getAllowedClasses();
        const attStats = computeSiGuruRealAttendanceStats(allowedClasses);
        let allStudents = [];
        allowedClasses.forEach(cKey => {
            const list = studentsByClass[cKey] || [];
            list.forEach(s => allStudents.push({ ...s, kelasNum: Number(cKey), finalScore: calcStudentFinalScore(s, cKey) }));
        });

        const total = allStudents.length;
        const presentCount = allStudents.filter(s => (s.attendance || '-') === 'H').length;
        const presentPct = total ? ((presentCount / total) * 100).toFixed(1) : '0.0';

        const gradedStudents = allStudents.filter(s => s.finalScore !== null);
        const gradedTotal = gradedStudents.length;
        const countA = gradedStudents.filter(s => s.finalScore >= 90).length;
        const countB = gradedStudents.filter(s => s.finalScore >= 80 && s.finalScore < 90).length;
        const countC = gradedStudents.filter(s => s.finalScore >= kktp && s.finalScore < 80).length;
        const countD = gradedStudents.filter(s => s.finalScore < kktp).length;

        const passCount = countA + countB + countC;
        const passRatePct = gradedTotal ? ((passCount / gradedTotal) * 100).toFixed(1) : '0.0';
        const avgAll = gradedTotal ? (gradedStudents.reduce((acc, s) => acc + s.finalScore, 0) / gradedTotal).toFixed(1) : '0.0';
        const distPct = gradedTotal ? ((countA / gradedTotal) * 100).toFixed(1) : '0.0';

        document.getElementById('badgeCountSiswa').textContent = total;
        document.getElementById('kpiTotalStudents').textContent = total;
        document.getElementById('kpiPresentCount').textContent = `${presentCount} / ${total}`;
        document.getElementById('kpiPassRateSub').textContent = `${presentPct}% Hadir Hari Ini`;
        document.getElementById('kpiDistinctions').textContent = countA;
        document.getElementById('kpiDistinctionsSub').textContent = gradedTotal ? `${distPct}% dari ${gradedTotal} Dinilai` : 'Belum ada nilai';
        document.getElementById('kpiAverageScore').textContent = gradedTotal ? `${avgAll}%` : '—';
        document.getElementById('kpiKonselingRate').textContent = gradedTotal ? `${passRatePct}%` : '—';
        document.getElementById('kpiKonselingSub').textContent = `${konselingSiswa.length} Catatan Konseling`;

        document.getElementById('donutTotalCenter').textContent = total;
        const pA = gradedTotal ? Math.round((countA / gradedTotal) * 100) : 0;
        const pB = gradedTotal ? Math.round((countB / gradedTotal) * 100) : 0;
        const pC = gradedTotal ? Math.round((countC / gradedTotal) * 100) : 0;
        const pD = gradedTotal ? Math.max(0, 100 - pA - pB - pC) : 0;

        document.getElementById('donutSegA').setAttribute('stroke-dasharray', `${pA} 100`);
        document.getElementById('donutSegB').setAttribute('stroke-dasharray', `${pB} 100`);
        document.getElementById('donutSegB').setAttribute('stroke-dashoffset', `-${pA}`);
        document.getElementById('donutSegC').setAttribute('stroke-dasharray', `${pC} 100`);
        document.getElementById('donutSegC').setAttribute('stroke-dashoffset', `-${pA + pB}`);
        document.getElementById('donutSegD').setAttribute('stroke-dasharray', `${pD} 100`);
        document.getElementById('donutSegD').setAttribute('stroke-dashoffset', `-${pA + pB + pC}`);

        document.getElementById('donutLegendList').innerHTML = `
            <div class="flex items-center justify-between">
                <span class="flex items-center gap-2 font-semibold text-slate-700"><span class="w-2.5 h-2.5 rounded-full bg-purple-600"></span>Distinction A (90–100)</span>
                <span class="font-bold text-slate-900">${countA} (${pA}%)</span>
            </div>
            <div class="flex items-center justify-between">
                <span class="flex items-center gap-2 font-semibold text-slate-700"><span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>Credit B (80–89)</span>
                <span class="font-bold text-slate-900">${countB} (${pB}%)</span>
            </div>
            <div class="flex items-center justify-between">
                <span class="flex items-center gap-2 font-semibold text-slate-700"><span class="w-2.5 h-2.5 rounded-full bg-blue-600"></span>Pass C (${kktp}–79)</span>
                <span class="font-bold text-slate-900">${countC} (${pC}%)</span>
            </div>
            <div class="flex items-center justify-between">
                <span class="flex items-center gap-2 font-semibold text-slate-700"><span class="w-2.5 h-2.5 rounded-full bg-orange-500"></span>Remedial (< ${kktp})</span>
                <span class="font-bold text-slate-900">${countD} (${pD}%)</span>
            </div>
        `;

        const barColors = [
            'linear-gradient(180deg, #3b82f6 0%, #1d4ed8 100%)',
            'linear-gradient(180deg, #10b981 0%, #059669 100%)',
            'linear-gradient(180deg, #8b5cf6 0%, #6d28d9 100%)',
            'linear-gradient(180deg, #f97316 0%, #ea580c 100%)',
            'linear-gradient(180deg, #06b6d4 0%, #0284c7 100%)',
            'linear-gradient(180deg, #6366f1 0%, #4338ca 100%)'
        ];
        const barContainer = document.getElementById('verticalBarChartContainer');
        let barHtml = '';
        let tableHtml = '';
        let miniLegendHtml = '';
        const dotColors = ['bg-blue-600', 'bg-emerald-500', 'bg-purple-600', 'bg-orange-500', 'bg-cyan-500', 'bg-indigo-600'];

        allowedClasses.forEach((cKey, clsIdx) => {
            const c = Number(cKey);
            const list = studentsByClass[cKey] || [];
            const cTotal = list.length;
            const cScores = list.map(s => calcStudentFinalScore(s, cKey)).filter(v => v !== null);
            const cAvg = cScores.length ? Math.round(cScores.reduce((a, b) => a + b, 0) / cScores.length) : 0;
            const cPass = cScores.filter(sc => sc >= kktp).length;
            const cPassPct = cScores.length ? ((cPass / cScores.length) * 100).toFixed(1) : '0.0';
            const cDist = cScores.filter(sc => sc >= 90).length;
            const cDistPct = cScores.length ? Math.round((cDist / cScores.length) * 100) : 0;
            const cPresent = list.filter(s => (s.attendance || '-') === 'H').length;
            const barHeight = cScores.length ? Math.max(12, Math.min(100, cAvg)) : 8;
            const barBg = cScores.length ? barColors[(c - 1) % 6] : 'linear-gradient(180deg, #e2e8f0 0%, #cbd5e1 100%)';
            const clsAttInfo = attStats.perClass[String(cKey)] || { hasData: false, effectivePct: 0, histSessions: 0 };
            const tr = buildClassTrendSeries(cKey, kktp, clsAttInfo);
            const hadirBadgeCls = cPresent > 0
                ? 'bg-emerald-100 text-emerald-800'
                : (clsAttInfo.histSessions > 0 ? 'bg-blue-50 text-blue-700 border border-blue-200/80' : 'bg-slate-100 text-slate-500');
            const hadirBadgeText = cPresent > 0
                ? `${cPresent}/${cTotal} Hadir`
                : (clsAttInfo.histSessions > 0 ? `${clsAttInfo.effectivePct}% (${clsAttInfo.histSessions} sesi)` : `0/${cTotal} Hadir`);

            barHtml += `
                <div onclick="setActiveClass('${c}', 'nilai')" title="Kelas ${c}: ${cScores.length ? `Rata-rata ${cAvg}% (${cScores.length}/${cTotal} siswa dinilai)` : 'Belum ada nilai tercatat'}" class="flex-1 flex flex-col items-center justify-end h-full cursor-pointer group">
                    <span class="v35-bar-label-rise text-[11px] font-black ${cScores.length ? 'text-slate-800' : 'text-slate-400'} mb-1 group-hover:scale-110 transition" style="--bar-delay: ${clsIdx * 70}ms;">${cScores.length ? cAvg + '%' : '—'}</span>
                    <div class="v35-bar-grow w-full max-w-[34px] rounded-t-xl transition-all duration-300 group-hover:opacity-90 shadow-sm" style="height: ${barHeight}%; background: ${barBg}; --bar-delay: ${clsIdx * 70}ms; --bar-sheen-delay: ${clsIdx * 240}ms;"></div>
                </div>
            `;

            tableHtml += `
                <tr onclick="setActiveClass('${c}', 'siswa')" class="hover:bg-blue-50/50 transition cursor-pointer">
                    <td class="py-2.5 px-3 text-left font-black text-slate-900">Kelas ${c}</td>
                    <td class="py-2.5 px-3 font-bold text-slate-700">${cTotal} Siswa</td>
                    <td class="py-2.5 px-3 font-extrabold ${cScores.length ? 'text-blue-700' : 'text-slate-400'}">${cScores.length ? cAvg + '%' : '—'}</td>
                    <td class="py-2.5 px-3 font-bold ${cScores.length ? 'text-emerald-700' : 'text-slate-400'}">${cScores.length ? cPassPct + '%' : '—'}</td>
                    <td class="py-2.5 px-3 text-slate-700 font-semibold">${cDist} (${cDistPct}%)</td>
                    <td class="py-2.5 px-3">
                        <span class="px-2 py-0.5 rounded-full ${hadirBadgeCls} font-bold text-[10px]" title="Hari ini: ${cPresent}/${cTotal} hadir${clsAttInfo.histSessions > 0 ? ` • Riwayat ${clsAttInfo.histSessions} sesi: ${clsAttInfo.effectivePct}%` : ''}">${hadirBadgeText}</span>
                    </td>
                    <td class="py-2.5 px-3" title="${escapeHtmlSafe(tr.tooltip)}">
                        <svg class="w-16 h-5 mx-auto overflow-visible" viewBox="0 0 60 20" fill="none">
                            <polyline class="v35-trend-draw" style="--trend-delay: ${clsIdx * 90}ms;" pathLength="100" points="${tr.pointsStr}" stroke="${tr.stroke}" stroke-width="${tr.hasData ? '2.3' : '1.8'}" stroke-linecap="round" stroke-linejoin="round" ${tr.hasData ? '' : 'stroke-dasharray="3 3"'}/>
                            ${tr.hasData ? `
                            <polyline class="v35-trend-beam-glow" style="--trend-sheen-delay: ${clsIdx * 350}ms;" pathLength="100" points="${tr.pointsStr}" stroke="${tr.glow}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.78"/>
                            <polyline class="v35-trend-sheen" style="--trend-sheen-delay: ${clsIdx * 350}ms;" pathLength="100" points="${tr.pointsStr}" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
                            <circle class="v35-trend-dot" style="--trend-dot-delay: ${clsIdx * 90 + 500}ms;" cx="${tr.endX}" cy="${tr.endY}" r="2.6" fill="${tr.stroke}"/>
                            <g class="v35-trend-orb" style="opacity:0;" pointer-events="none">
                                <circle r="4.4" fill="${tr.glow}" opacity="0.62"/>
                                <circle r="2.2" fill="#ffffff" stroke="${tr.orbStroke}" stroke-width="0.9"/>
                                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.88;1" dur="2.8s" begin="${(clsIdx * 0.35).toFixed(2)}s" repeatCount="indefinite"/>
                                <animateMotion dur="2.8s" begin="${(clsIdx * 0.35).toFixed(2)}s" repeatCount="indefinite" path="${tr.motionPath}" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.2 1"/>
                            </g>
                            ` : `<circle cx="${tr.endX}" cy="${tr.endY}" r="2.1" fill="#94a3b8"/>`}
                        </svg>
                    </td>
                </tr>
            `;

            miniLegendHtml += `
                <div class="flex items-center justify-between">
                    <span class="flex items-center gap-1.5 font-bold text-slate-700">
                        <span class="w-2 h-2 rounded-full ${dotColors[c - 1]}"></span>Kls ${c}
                    </span>
                    <span class="font-extrabold text-slate-900">${cScores.length ? cPassPct + '%' : '—'}</span>
                </div>
            `;
        });
        barContainer.innerHTML = barHtml;
        document.getElementById('classOverviewTableBody').innerHTML = tableHtml;
        document.getElementById('miniClassPassLegend').innerHTML = miniLegendHtml;
        document.getElementById('overallPassRateLabel').textContent = gradedTotal ? `${passRatePct}%` : '—';

        renderTop5PerClassCards(allowedClasses);

        if (typeof renderV35DashboardExtras === 'function') {
            renderV35DashboardExtras({
                total,
                presentCount,
                presentPct: Number(presentPct) || 0,
                gradedTotal,
                avgAll: Number(avgAll) || 0,
                passRatePct: Number(passRatePct) || 0,
                allowedClasses,
                attStats
            });
        }
    }

    let activeTop5ClassFilter = 'ALL';

    function setTop5ClassFilter(clsVal = 'ALL') {
        activeTop5ClassFilter = String(clsVal || 'ALL');
        renderTop5PerClassCards(getAllowedClasses());
    }

    function renderTop5PerClassCards(allowedClassesOverride = null) {
        const container = document.getElementById('topStudentsContainer');
        if (!container) return;
        const allowed = allowedClassesOverride || getAllowedClasses();

        // Update tombol filter kelas Top 5
        document.querySelectorAll('.top5-cls-btn').forEach(btn => {
            const cAttr = btn.getAttribute('data-cls');
            if (cAttr !== 'ALL') {
                const ok = allowed.includes(String(cAttr));
                btn.classList.toggle('hidden', !ok);
            }
            const isAct = (cAttr === activeTop5ClassFilter);
            btn.className = `top5-cls-btn px-2.5 py-1 rounded-lg text-[10.5px] transition cursor-pointer ${isAct ? 'font-extrabold bg-[#0B1437] text-white shadow-2xs' : 'font-bold bg-slate-100 hover:bg-slate-200 text-slate-700'} ${cAttr !== 'ALL' && !allowed.includes(String(cAttr)) ? 'hidden' : ''}`;
        });

        const classesToShow = (activeTop5ClassFilter !== 'ALL' && allowed.includes(activeTop5ClassFilter))
            ? [activeTop5ClassFilter]
            : allowed;

        const rankColors = [
            'bg-amber-400 text-slate-950',
            'bg-slate-300 text-slate-900',
            'bg-amber-600 text-white',
            'bg-blue-100 text-blue-800',
            'bg-slate-100 text-slate-700'
        ];
        const headerAccents = [
            'from-blue-600 to-indigo-700',
            'from-emerald-600 to-teal-700',
            'from-purple-600 to-indigo-800',
            'from-orange-500 to-amber-600',
            'from-cyan-600 to-blue-700',
            'from-indigo-600 to-slate-900'
        ];

        container.className = classesToShow.length === 1
            ? 'grid grid-cols-1 gap-3.5'
            : (classesToShow.length === 2
                ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4');

        container.innerHTML = classesToShow.map(cKey => {
            const c = Number(cKey);
            const fase = c <= 2 ? 'Fase A' : c <= 4 ? 'Fase B' : 'Fase C';
            const rawList = studentsByClass[cKey] || [];
            const withScores = rawList.map(s => ({
                ...s,
                kelasNum: c,
                finalScore: calcStudentFinalScore(s, cKey)
            }));

            // Urutkan siswa yang sudah punya nilai dari tertinggi ke terendah, lalu diikuti siswa lainnya
            const sorted = [...withScores].sort((a, b) => {
                const aHas = (a.finalScore !== null && !isNaN(a.finalScore));
                const bHas = (b.finalScore !== null && !isNaN(b.finalScore));
                if (aHas && bHas) return b.finalScore - a.finalScore;
                if (aHas) return -1;
                if (bHas) return 1;
                return String(a.name || '').localeCompare(String(b.name || ''), 'id', { sensitivity: 'base' });
            });

            const top5Class = sorted.slice(0, 5);
            const gradedInClass = withScores.filter(s => s.finalScore !== null && !isNaN(s.finalScore));
            const avgClass = gradedInClass.length
                ? (gradedInClass.reduce((acc, s) => acc + s.finalScore, 0) / gradedInClass.length).toFixed(1)
                : null;

            const rowsHtml = top5Class.length === 0
                ? `<div class="py-4 text-center text-[11px] text-slate-400">Belum ada data siswa di Kelas ${c}.</div>`
                : top5Class.map((s, idx) => {
                    const hasScore = (s.finalScore !== null && !isNaN(s.finalScore));
                    const pred = hasScore ? getScorePredicate(s.finalScore) : null;
                    return `
                        <div onclick="setActiveClass('${c}', 'nilai')" class="flex items-center justify-between py-1.5 px-2.5 rounded-xl bg-white hover:bg-blue-50/60 border border-slate-200/70 transition cursor-pointer">
                            <div class="flex items-center gap-2.5 min-w-0">
                                <span class="w-5 h-5 rounded-full ${rankColors[idx]} font-black text-[10px] flex items-center justify-center shrink-0 shadow-2xs">${idx + 1}</span>
                                <div class="min-w-0">
                                    <p class="text-[11.5px] font-bold text-slate-800 truncate">${escapeHtmlSafe(s.name)}</p>
                                    <p class="text-[9.5px] text-slate-400 font-semibold">NIS: ${escapeHtmlSafe(s.nis || '-')} • QR: ${escapeHtmlSafe(s.barcode)}</p>
                                </div>
                            </div>
                            <div class="text-right shrink-0 pl-2">
                                ${hasScore
                                    ? `<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-black">${s.finalScore}% (${pred.short})</span>`
                                    : `<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">Isi Nilai ></span>`
                                }
                            </div>
                        </div>
                    `;
                }).join('');

            return `
                <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 overflow-hidden shadow-2xs flex flex-col justify-between">
                    <div class="px-3.5 py-2.5 bg-gradient-to-r ${headerAccents[(c - 1) % 6]} text-white flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <span class="w-6 h-6 rounded-lg bg-white/20 font-black text-[11px] flex items-center justify-center">K${c}</span>
                            <div>
                                <h5 class="text-xs font-extrabold tracking-wide uppercase">Top 5 Nilai Tertinggi — Kelas ${c}</h5>
                                <p class="text-[9.5px] text-white/80 font-medium">${fase} • ${gradedInClass.length}/${rawList.length} Siswa Dinilai</p>
                            </div>
                        </div>
                        <span class="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-extrabold">
                            ${avgClass ? `Rata-rata: ${avgClass}%` : 'Belum Dinilai'}
                        </span>
                    </div>
                    <div class="p-2.5 space-y-1.5 flex-1">
                        ${rowsHtml}
                    </div>
                </div>
            `;
        }).join('');
    }
