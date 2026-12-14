    // =========================================================================
    // 6. ATTENDANCE MODULE: MANUAL + BUILT-IN BARCODE / QR CAMERA SCANNER
    // =========================================================================
    let _siGuruAudioCtx = null;
    function getSiGuruAudioContext() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            if (!_siGuruAudioCtx) {
                _siGuruAudioCtx = new AudioCtx();
            }
            if (_siGuruAudioCtx.state === 'suspended') {
                _siGuruAudioCtx.resume().catch(() => {});
            }
            return _siGuruAudioCtx;
        } catch (e) {
            return null;
        }
    }

    function playScannerBeep() {
        try {
            const ctx = getSiGuruAudioContext();
            if (!ctx) return;
            const now = ctx.currentTime + 0.01;
            // Bunyi lonceng sukses 2 nada jernih (C6 -> G6) dengan harmonik logam lonceng
            const bellNotes = [
                { freq: 1046.50, delay: 0, duration: 0.65, peak: 0.24 },
                { freq: 1567.98, delay: 0.14, duration: 0.85, peak: 0.28 }
            ];
            const harmonics = [
                { ratio: 1.0, amp: 1.0, decay: 1.0 },
                { ratio: 2.0, amp: 0.42, decay: 0.72 },
                { ratio: 2.76, amp: 0.22, decay: 0.52 },
                { ratio: 4.07, amp: 0.10, decay: 0.35 }
            ];
            bellNotes.forEach(note => {
                const startAt = now + note.delay;
                harmonics.forEach(h => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(note.freq * h.ratio, startAt);
                    const dur = note.duration * h.decay;
                    const vol = note.peak * h.amp;
                    gain.gain.setValueAtTime(0.0001, startAt);
                    gain.gain.linearRampToValueAtTime(vol, startAt + 0.012);
                    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(startAt);
                    osc.stop(startAt + dur + 0.03);
                });
            });
        } catch (e) {}
    }

    function playDuplicateWarningBeep() {
        try {
            const ctx = getSiGuruAudioContext();
            if (!ctx) return;
            [0, 0.16].forEach(delay => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(320, ctx.currentTime + delay);
                gain.gain.setValueAtTime(0.15, ctx.currentTime + delay);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(ctx.currentTime + delay);
                osc.stop(ctx.currentTime + delay + 0.11);
            });
        } catch (e) {}
    }

    function getActiveAbsenSessionKey(clsOverride) {
        const cls = String(clsOverride || activeClass);
        const date = document.getElementById('absenDateInput')?.value || new Date().toISOString().slice(0, 10);
        const pert = document.getElementById('manualAbsPertemuan')?.value || '1';
        return `${cls}|${date}|${pert}`;
    }

    function syncAttendanceForActiveSession(clsOverride) {
        const cls = String(clsOverride || activeClass);
        const key = getActiveAbsenSessionKey(cls);
        const sessionMap = attendanceSessionRecords[key] || {};
        (studentsByClass[cls] || []).forEach(s => {
            if (sessionMap[s.id]) {
                s.attendance = sessionMap[s.id].status || '-';
                s.scanTime = sessionMap[s.id].time || '-';
            } else {
                s.attendance = '-';
                s.scanTime = '-';
            }
        });
    }

    function clearAbsensiStudentSearch() {
        const inp = document.getElementById('absensiStudentSearchInput');
        if (inp) {
            inp.value = '';
            inp.focus();
        }
        renderAbsensiModule();
    }

    function renderAbsensiModule() {
        syncAllClassDropdowns();
        document.getElementById('absenActiveClassTitle').textContent = `Kelas ${activeClass}`;
        document.getElementById('simClassLabel').textContent = `Kelas ${activeClass}`;
        document.getElementById('barcodeCardClassLabel').textContent = `Kelas ${activeClass}`;

        const dateEl = document.getElementById('absenDateInput');
        if (dateEl && !dateEl.value) {
            dateEl.value = new Date().toISOString().slice(0, 10);
        }

        syncAttendanceForActiveSession(activeClass);
        const list = studentsByClass[activeClass] || [];
        const searchRaw = String(document.getElementById('absensiStudentSearchInput')?.value || '').trim();
        const searchQ = searchRaw.toLowerCase();
        const clearBtn = document.getElementById('btnClearAbsensiSearch');
        if (clearBtn) clearBtn.classList.toggle('hidden', !searchRaw);

        const filteredList = searchQ
            ? list.filter(s => `${s.name || ''} ${s.barcode || ''} ${s.nis || ''} ${s.nisn || ''}`.toLowerCase().includes(searchQ))
            : list;

        const cH = list.filter(s => s.attendance === 'H').length;
        const cS = list.filter(s => s.attendance === 'S').length;
        const cI = list.filter(s => s.attendance === 'I').length;
        const cA = list.filter(s => s.attendance === 'A').length;

        document.getElementById('attCountHadir').textContent = cH;
        document.getElementById('attCountSakit').textContent = cS;
        document.getElementById('attCountIzin').textContent = cI;
        document.getElementById('attCountAlfa').textContent = cA;

        document.getElementById('quickSimulateBarcodeButtons').innerHTML = list.map(s => `
            <button type="button" onclick="simulateStudentBarcodeScan('${s.barcode}')" class="px-2.5 py-1 rounded-lg ${s.attendance === 'H' ? 'bg-emerald-600/70 text-white' : 'bg-white/10 text-white'} hover:bg-emerald-500 hover:text-slate-950 text-[11px] font-bold transition cursor-pointer flex items-center gap-1">
                <span class="font-mono text-emerald-300">[${s.barcode}]</span>
                <span>${s.name.split(' ')[0]}</span>
                ${s.attendance !== '-' ? `<span class="text-[9px] px-1 rounded bg-slate-950/50">${s.attendance}</span>` : ''}
            </button>
        `).join('');

        const tbody = document.getElementById('attendanceTableBody');
        if (list.length === 0) {
            tbody.innerHTML = `<div class="py-8 text-center text-xs text-slate-400">Belum ada siswa di Kelas ${activeClass}.</div>`;
        } else if (filteredList.length === 0) {
            tbody.innerHTML = `<div class="py-8 text-center text-xs text-slate-400">Siswa dengan kata kunci <b>"${escapeHtmlSafe(searchRaw)}"</b> tidak ditemukan di Kelas ${activeClass}.</div>`;
        } else {
            tbody.innerHTML = filteredList.map((s) => {
                const att = s.attendance || '-';
                return `
                    <div class="grid grid-cols-12 items-center px-3 sm:px-4 py-2.5 sm:py-3 hover:bg-slate-50/80 transition">
                        <div class="col-span-7 pr-2 min-w-0">
                            <p class="text-xs sm:text-[13px] font-bold text-slate-800 uppercase leading-snug">${s.name}</p>
                            <p class="text-[10px] text-slate-400 font-medium">${s.scanTime && s.scanTime !== '-' ? 'Tercatat: ' + s.scanTime : 'Belum diabsen'}</p>
                        </div>
                        <div class="col-span-5">
                            <select
                                onchange="setManualAttendance('${activeClass}', '${s.id}', this.value)"
                                class="w-full rounded-xl border ${att === '-' ? 'border-slate-300 bg-slate-50 text-slate-500' : att === 'H' ? 'border-emerald-400 bg-emerald-50/40 text-emerald-900 font-bold' : att === 'A' ? 'border-rose-300 bg-rose-50/40 text-rose-900 font-bold' : 'border-amber-300 bg-amber-50/40 text-amber-900 font-bold'} px-3 py-2 text-xs sm:text-sm focus:border-[#3b36e0] focus:outline-none cursor-pointer"
                            >
                                <option value="-" ${att === '-' ? 'selected' : ''}>— (Belum Diabsen)</option>
                                <option value="H" ${att === 'H' ? 'selected' : ''}>Hadir</option>
                                <option value="S" ${att === 'S' ? 'selected' : ''}>Sakit</option>
                                <option value="I" ${att === 'I' ? 'selected' : ''}>Izin</option>
                                <option value="A" ${att === 'A' ? 'selected' : ''}>Alpha</option>
                            </select>
                        </div>
                    </div>
                `;
            }).join('');
        }

        const gridEl = document.getElementById('studentBarcodeCardsGrid');
        gridEl.innerHTML = list.map((s, idx) => `
            <div class="p-4 rounded-2xl border border-slate-200 bg-white hover:border-[#3b36e0] transition flex flex-col items-center justify-between gap-2.5 text-center shadow-2xs">
                <div class="w-full border-b border-slate-100 pb-1.5">
                    <p class="text-[9px] font-black uppercase tracking-wider text-[#3b36e0]">${teacherProfile.schoolName}</p>
                    <p class="text-[10px] font-bold text-slate-400">QR ABSENSI SISWA • KELAS ${activeClass}</p>
                </div>
                <div id="guru-qr-box-${idx}" onclick="simulateStudentBarcodeScan('${s.barcode}')" class="p-2.5 bg-white rounded-xl border border-slate-200 flex items-center justify-center cursor-pointer" title="Klik untuk simulasi scan QR siswa ini"></div>
                <div>
                    <p class="text-xs font-extrabold text-slate-900 uppercase leading-snug">${s.name}</p>
                    <p class="font-mono text-[11px] font-bold text-emerald-700 mt-0.5">ID QR: ${s.barcode}</p>
                </div>
                <button
                    type="button"
                    onclick="downloadSingleStudentQrInGuruApp('${s.barcode}', '${s.name.replace(/'/g, "\\'")}', '${activeClass}', ${idx})"
                    class="w-full py-2 px-3 rounded-xl bg-[#3b36e0] hover:bg-[#312cb8] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs"
                >
                    <i data-lucide="download" class="w-3.5 h-3.5"></i>
                    <span>Download QR Siswa</span>
                </button>
            </div>
        `).join('');

        list.forEach((s, idx) => {
            const holder = document.getElementById(`guru-qr-box-${idx}`);
            if (!holder) return;
            holder.innerHTML = '';
            const payload = `SIABSEN|${activeClass}|${s.barcode}|${s.name}`;
            if (typeof QRCode !== 'undefined') {
                new QRCode(holder, {
                    text: payload,
                    width: 132,
                    height: 132,
                    colorDark: "#0f172a",
                    colorLight: "#ffffff",
                    correctLevel: QRCode.CorrectLevel.M
                });
            } else {
                const c = document.createElement('canvas');
                drawFallbackQrCanvas(c, payload, 132);
                holder.appendChild(c);
            }
        });
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function drawFallbackQrCanvas(canvas, seedText, size = 132) {
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = '#0f172a';
        const cells = 21;
        const cell = Math.floor((size - 12) / cells);
        const offset = 6;
        const finder = (r0, c0) => {
            for (let r = 0; r < 7; r++) {
                for (let c = 0; c < 7; c++) {
                    if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) {
                        ctx.fillRect(offset + (c0 + c) * cell, offset + (r0 + r) * cell, cell, cell);
                    }
                }
            }
        };
        finder(0, 0);
        finder(0, cells - 7);
        finder(cells - 7, 0);
        let h = 2166136261;
        for (let i = 0; i < seedText.length; i++) {
            h ^= seedText.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        for (let r = 0; r < cells; r++) {
            for (let c = 0; c < cells; c++) {
                if ((r < 8 && c < 8) || (r < 8 && c >= cells - 8) || (r >= cells - 8 && c < 8)) continue;
                h ^= (r * 31 + c * 17);
                h = Math.imul(h, 16777619);
                if ((Math.abs(h) % 10) < 5) {
                    ctx.fillRect(offset + c * cell, offset + r * cell, cell, cell);
                }
            }
        }
    }

    function downloadSingleStudentQrInGuruApp(barcode, stuName, kelas, holderIdx) {
        const holder = document.getElementById(`guru-qr-box-${holderIdx}`);
        const outCanvas = document.createElement('canvas');
        outCanvas.width = 360;
        outCanvas.height = 430;
        const ctx = outCanvas.getContext('2d');

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, 340, 410);

        const finishExport = (drawable) => {
            ctx.drawImage(drawable, 40, 30, 280, 280);
            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 15px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(stuName.slice(0, 28), 180, 345);

            ctx.fillStyle = '#475569';
            ctx.font = 'bold 13px Inter, sans-serif';
            ctx.fillText(`KELAS ${kelas} • ID QR: ${barcode}`, 180, 372);

            ctx.fillStyle = '#3b36e0';
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.fillText(teacherProfile.schoolName.toUpperCase().slice(0, 34), 180, 398);

            const a = document.createElement('a');
            a.href = outCanvas.toDataURL('image/png');
            a.download = `QR_Kelas${kelas}_${stuName.replace(/\s+/g, '_')}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            showToast(`QR Code "${stuName}" berhasil di-download (PNG)!`);
        };

        const srcCanvas = holder?.querySelector('canvas');
        const srcImg = holder?.querySelector('img');
        if (srcCanvas) {
            finishExport(srcCanvas);
        } else if (srcImg && srcImg.complete) {
            finishExport(srcImg);
        } else {
            const temp = document.createElement('canvas');
            drawFallbackQrCanvas(temp, `SIABSEN|${kelas}|${barcode}|${stuName}`, 280);
            finishExport(temp);
        }
    }

    function downloadStudentQrByData(kelas, barcode, stuName) {
        const list = studentsByClass[String(kelas)] || [];
        const idx = list.findIndex(s => s.barcode === barcode);
        downloadSingleStudentQrInGuruApp(barcode, stuName, kelas, idx >= 0 ? idx : 0);
    }

    function downloadAllClassQrCodesInGuruApp() {
        const list = studentsByClass[activeClass] || [];
        list.forEach((s, idx) => {
            setTimeout(() => {
                downloadSingleStudentQrInGuruApp(s.barcode, s.name, activeClass, idx);
            }, idx * 280);
        });
    }

    function loadManualAbsensiClick() {
        const pert = document.getElementById('manualAbsPertemuan')?.value || '1';
        renderAbsensiModule();
        showToast(`Daftar hadir Kelas ${activeClass} (Pertemuan ${pert}) berhasil dimuat!`);
    }

    function saveManualAttendanceConfirm() {
        saveTeacherState();
        const tag = document.getElementById('manualAbsenSavedTag');
        if (tag) tag.textContent = '✓ Tersimpan';
        showToast(`Absensi Kelas ${activeClass} berhasil disimpan!`);
    }

    function setManualAttendance(cls, studentId, status) {
        const list = studentsByClass[String(cls)] || [];
        const s = list.find(item => item.id === studentId);
        if (!s) return;
        const key = getActiveAbsenSessionKey(cls);
        if (!attendanceSessionRecords[key]) attendanceSessionRecords[key] = {};

        s.attendance = status;
        const nowStr = new Date().toTimeString().slice(0, 5) + ' WIB';
        const timeText = status === '-' ? '-' : status === 'H' ? `${nowStr} (Manual)` : (status === 'S' ? 'Sakit (Manual)' : (status === 'I' ? 'Izin (Manual)' : 'Alfa (Manual)'));
        s.scanTime = timeText;
        attendanceSessionRecords[key][s.id] = { status, time: timeText };

        saveTeacherState();
        renderAll();
    }

    function markAllPresentInClass() {
        const list = studentsByClass[activeClass] || [];
        const key = getActiveAbsenSessionKey(activeClass);
        if (!attendanceSessionRecords[key]) attendanceSessionRecords[key] = {};
        const nowStr = new Date().toTimeString().slice(0, 5) + ' WIB';
        list.forEach(s => {
            s.attendance = 'H';
            s.scanTime = `${nowStr} (Semua Hadir)`;
            attendanceSessionRecords[key][s.id] = { status: 'H', time: s.scanTime };
        });
        saveTeacherState();
        renderAll();
        showToast(`Semua siswa Kelas ${activeClass} ditandai Hadir! Jangan lupa klik Simpan.`);
    }

    function resetAttendanceToDash() {
        const list = studentsByClass[activeClass] || [];
        const key = getActiveAbsenSessionKey(activeClass);
        attendanceSessionRecords[key] = {};
        list.forEach(s => {
            s.attendance = '-';
            s.scanTime = '-';
        });
        saveTeacherState();
        renderAll();
        showToast(`Status absensi Kelas ${activeClass} direset ke strip (-).`);
    }

    function exportAttendanceToExcel() {
        const list = studentsByClass[activeClass] || [];
        const date = document.getElementById('absenDateInput')?.value || new Date().toISOString().slice(0, 10);
        const pert = document.getElementById('manualAbsPertemuan')?.value || '1';
        const rows = [
            [`REKAP KEHADIRAN SISWA KELAS ${activeClass} — ${teacherProfile.schoolName.toUpperCase()}`],
            [`Mata Pelajaran: ${teacherProfile.shortSubject}`, '', `Tanggal: ${date}`, '', `Pertemuan Ke-: ${pert}`],
            [],
            ['No', 'Kode QR', 'NIS', 'Nama Siswa', 'Kelas', 'Status Kehadiran', 'Waktu / Keterangan']
        ];
        list.forEach((s, i) => {
            const badge = getAttendanceBadge(s.attendance || '-').label;
            rows.push([i + 1, s.barcode || '', s.nis || '', s.name || '', `Kelas ${activeClass}`, badge, s.scanTime || '-']);
        });
        exportAoAToExcel(`Rekap_Absensi_Kelas_${activeClass}_${date}.xlsx`, `Absen Kls ${activeClass}`, rows, [6, 12, 12, 30, 12, 18, 24]);
        showToast(`Rekap Absensi Kelas ${activeClass} (.xlsx) berhasil diunduh!`);
    }

    function processBarcodeScannedCode(rawCode, fromCamera = false) {
        let code = (rawCode || '').trim();
        if (!code) return;

        if (code.startsWith('SIABSEN|')) {
            const parts = code.split('|');
            if (parts[2]) code = parts[2].trim();
        }
        code = code.toUpperCase();

        // Hardware camera frame debounce (1.8 detik) agar tidak memicu notif berulang per frame
        const nowMs = Date.now();
        if (fromCamera && lastQrCooldownMap[code] && (nowMs - lastQrCooldownMap[code]) < 1800) {
            return;
        }
        lastQrCooldownMap[code] = nowMs;

        let foundStudent = null;
        let foundClass = null;

        for (const cKey of getAllowedClasses()) {
            const list = studentsByClass[cKey] || [];
            const match = list.find(s =>
                (s.barcode || '').toUpperCase() === code ||
                s.name.toUpperCase() === code
            );
            if (match) {
                foundStudent = match;
                foundClass = String(cKey);
                break;
            }
        }

        const bannerWrap = document.getElementById('lastScanResultBanner');
        const bannerText = document.getElementById('lastScanText');
        const modalBannerWrap = document.getElementById('qrModalLastScanBanner');
        const modalBannerText = document.getElementById('qrModalLastScanText');

        const updateBothScanBanners = (wrapCls, textCls, html) => {
            if (bannerWrap) bannerWrap.className = wrapCls;
            if (bannerText) { bannerText.className = textCls; bannerText.innerHTML = html; }
            if (modalBannerWrap) modalBannerWrap.className = wrapCls;
            if (modalBannerText) { modalBannerText.className = textCls; modalBannerText.innerHTML = html; }
        };

        const relayPopupFeedback = (ok, html) => {
            try {
                if (qrScannerPopupWin && !qrScannerPopupWin.closed) {
                    qrScannerPopupWin.postMessage({ type: 'SIGURU_QR_FEEDBACK', ok, html }, '*');
                }
            } catch (e) {}
        };

        const isPopupRelayActive = Boolean(fromCamera && qrScannerPopupWin && !qrScannerPopupWin.closed);

        if (foundStudent) {
            const key = getActiveAbsenSessionKey(foundClass);
            if (!attendanceSessionRecords[key]) attendanceSessionRecords[key] = {};
            const existingRec = attendanceSessionRecords[key][foundStudent.id];
            const currentStatus = existingRec ? existingRec.status : (foundStudent.attendance || '-');

            // BLOKIR SCAN DOBEL: hanya boleh 1 kali scan per sesi/hari!
            if (currentStatus && currentStatus !== '-') {
                if (!isPopupRelayActive) playDuplicateWarningBeep();
                const statusLabel = getAttendanceBadge(currentStatus).label;
                const timeInfo = existingRec?.time || foundStudent.scanTime || '-';
                const msgHtml = `⛔ <b>ABSEN DITOLAK (SUDAH ABSEN 1x):</b> Siswa <b>${foundStudent.name}</b> (Kelas ${foundClass}) sudah tercatat <b>${statusLabel}</b> (${timeInfo}). Tidak bisa absen dobel!`;
                updateBothScanBanners(
                    'p-3.5 rounded-2xl bg-rose-500/20 border border-rose-400/50 text-xs flex items-center gap-3',
                    'text-xs text-rose-100',
                    msgHtml
                );
                relayPopupFeedback(false, msgHtml);
                showToast(`⛔ ${foundStudent.name} sudah tercatat ${statusLabel}! Scan QR hanya berlaku 1 kali.`);
                return;
            }

            if (!isPopupRelayActive) playScannerBeep();
            const nowStr = new Date().toTimeString().slice(0, 8) + ' WIB';
            const recTime = `${nowStr} (Scan QR)`;
            foundStudent.attendance = 'H';
            foundStudent.scanTime = recTime;
            attendanceSessionRecords[key][foundStudent.id] = { status: 'H', time: recTime };
            activeClass = foundClass;
            syncAllClassDropdowns();

            saveTeacherState();
            renderAll();

            const okHtml = `✅ <b>QR TERBACA (${foundStudent.barcode}):</b> Siswa <b>${foundStudent.name}</b> (Kelas ${foundClass}) tercatat <b>HADIR</b> pukul ${nowStr}!`;
            updateBothScanBanners(
                'p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-xs flex items-center gap-3',
                'text-xs text-emerald-100',
                okHtml
            );
            relayPopupFeedback(true, okHtml);
            showToast(`🔔 ${foundStudent.name} (Kelas ${foundClass}) HADIR via Scan QR!`);
        } else {
            const errHtml = `⚠️ Kode QR <b>"${code}"</b> tidak ditemukan pada kelas Anda.`;
            updateBothScanBanners(
                'p-3.5 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-xs flex items-center gap-3',
                'text-xs text-amber-100',
                errHtml
            );
            relayPopupFeedback(false, errHtml);
            showToast(`Kode QR "${code}" tidak ditemukan pada kelas Anda.`);
        }
    }

    function handleManualBarcodeScanSubmit(e) {
        e.preventDefault();
        const inp = document.getElementById('barcodeGunInput');
        const val = inp.value.trim();
        if (!val) return;
        processBarcodeScannedCode(val);
        inp.value = '';
        inp.focus();
    }

    function simulateStudentBarcodeScan(barcode) {
        switchTab('absensi');
        processBarcodeScannedCode(barcode);
    }

    function openPrintBarcodeCardsModal() {
        const sec = document.getElementById('printableBarcodeCardsSection');
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
        showToast(`Menu Download QR Code Siswa Kelas ${activeClass} siap digunakan!`);
    }

    let qrScannerPopupWin = null;
    let qrAvailableCameras = [];
    let qrSelectedCameraId = '';

    function isLikelyAppsScriptIframe() {
        try {
            const host = (window.location.hostname || '').toLowerCase();
            return (window.self !== window.top) || host.includes('googleusercontent.com') || host.includes('script.google.com');
        } catch (e) {
            return true;
        }
    }

    function showQrFullscreenModal() {
        const modal = document.getElementById('qrFullscreenScannerModal');
        if (modal) {
            modal.classList.remove('hidden');
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
    }

    function hideQrFullscreenModal() {
        const modal = document.getElementById('qrFullscreenScannerModal');
        if (modal) modal.classList.add('hidden');
    }

    function setQrModalStatus(text, isError = false) {
        const modalBadge = document.getElementById('qrModalStatusBadge');
        const cardBadge = document.getElementById('scannerStatusBadge');
        if (modalBadge) {
            modalBadge.textContent = text;
            modalBadge.className = isError
                ? 'text-[11px] font-bold px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/30'
                : 'text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30';
        }
        if (cardBadge) cardBadge.textContent = text;
    }

    async function populateQrCameraDropdown() {
        const selectEl = document.getElementById('qrCameraSelect');
        if (!selectEl || typeof Html5Qrcode === 'undefined') return [];
        try {
            const cams = await Html5Qrcode.getCameras();
            qrAvailableCameras = Array.isArray(cams) ? cams : [];
            selectEl.innerHTML = '';
            if (qrAvailableCameras.length === 0) {
                selectEl.innerHTML = '<option value="">Kamera tidak terdeteksi</option>';
                return [];
            }
            qrAvailableCameras.forEach((cam, idx) => {
                const opt = document.createElement('option');
                opt.value = cam.id;
                opt.textContent = cam.label || `Kamera ${idx + 1}`;
                selectEl.appendChild(opt);
            });
            // Pilih kamera belakang jika ada (mobile), jika tidak pakai kamera pertama (laptop webcam)
            const rearCam = qrAvailableCameras.find(c => /back|rear|environment|belakang/i.test(c.label || ''));
            qrSelectedCameraId = rearCam ? rearCam.id : qrAvailableCameras[0].id;
            selectEl.value = qrSelectedCameraId;
            return qrAvailableCameras;
        } catch (e) {
            selectEl.innerHTML = '<option value="">Izin kamera diperlukan</option>';
            return [];
        }
    }

    let qrModalFlipped = false;
    function toggleQrModalCameraFlip() {
        qrModalFlipped = !qrModalFlipped;
        const box = document.getElementById('qrFullscreenReaderBox');
        const btn = document.getElementById('btnToggleQrMirrorModal');
        if (box) box.classList.toggle('qr-camera-flipped', qrModalFlipped);
        if (btn) {
            btn.innerHTML = qrModalFlipped
                ? '<span>Kamera: Dibalik</span>'
                : '<span>Kamera: Normal</span>';
        }
    }

    async function startHtml5QrWithFallback(targetBoxId, preferredCamId = '') {
        if (typeof Html5Qrcode === 'undefined') {
            throw new Error('Library Html5Qrcode tidak tersedia.');
        }

        // Minta izin kamera terlebih dahulu secara eksplisit agar prompt browser muncul
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            const probeStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
            probeStream.getTracks().forEach(t => t.stop());
        } else {
            throw new Error('Browser tidak mendukung akses kamera (HTTPS/localhost diperlukan).');
        }

        const cams = await populateQrCameraDropdown();
        const chosenId = preferredCamId || qrSelectedCameraId || (cams[0] && cams[0].id) || '';

        if (html5QrScanner && isCameraScanning) {
            try {
                await html5QrScanner.stop();
                html5QrScanner.clear();
            } catch (e) {}
        }

        html5QrScanner = new Html5Qrcode(targetBoxId);
        const boxEl = document.getElementById(targetBoxId);
        if (boxEl) boxEl.classList.toggle('qr-camera-flipped', qrModalFlipped);
        const scanCfg = {
            fps: 15,
            disableFlip: false,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
                const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
                const maxAllowed = Math.max(140, minEdge - 24);
                const target = Math.floor(minEdge * 0.82);
                const size = Math.min(maxAllowed, Math.max(160, Math.min(480, target)));
                return { width: size, height: size };
            }
        };
        const onSuccess = (decodedText) => processBarcodeScannedCode(decodedText, true);
        const onErr = () => {};

        const attempts = [];
        if (chosenId) attempts.push(chosenId);
        attempts.push({ facingMode: 'environment' });
        attempts.push({ facingMode: 'user' });

        let lastErr = null;
        for (const source of attempts) {
            try {
                await html5QrScanner.start(source, scanCfg, onSuccess, onErr);
                isCameraScanning = true;
                return;
            } catch (e) {
                lastErr = e;
            }
        }
        throw lastErr || new Error('Gagal menyalakan kamera.');
    }

    async function switchQrScannerCamera(camId) {
        if (!camId) return;
        qrSelectedCameraId = camId;
        const blockedEl = document.getElementById('qrIframeBlockedNotice');
        if (blockedEl) blockedEl.classList.add('hidden');
        setQrModalStatus('Mengganti Kamera...');
        try {
            await startHtml5QrWithFallback('qrFullscreenReaderBox', camId);
            setQrModalStatus('Kamera Aktif (Siap Scan)');
        } catch (err) {
            handleCameraPermissionFailure(err, false);
        }
    }

    function handleCameraPermissionFailure(err, allowAutoPopup = true) {
        isCameraScanning = false;
        const errMsg = String((err && (err.name || err.message)) || err || '');
        const isPermBlocked = /NotAllowed|Permission|denied|policy|iframe/i.test(errMsg);
        const inIframe = isLikelyAppsScriptIframe();

        const blockedEl = document.getElementById('qrIframeBlockedNotice');
        const titleEl = document.getElementById('qrBlockedTitle');
        const descEl = document.getElementById('qrBlockedDesc');

        if (blockedEl) blockedEl.classList.remove('hidden');
        if (titleEl && descEl) {
            if (inIframe || isPermBlocked) {
                titleEl.textContent = inIframe
                    ? 'Kamera Diblokir oleh Frame Google Apps Script'
                    : 'Izin Kamera Belum Diaktifkan di Browser';
                descEl.innerHTML = inIframe
                    ? 'Google Apps Script memblokir akses kamera di dalam iframe. Klik tombol hijau di bawah untuk membuka <b>Jendela Kamera Pop-Up Lebar</b> yang bisa meminta izin kamera secara langsung.'
                    : 'Klik ikon <b>Kamera / Gembok</b> di sebelah kiri URL address bar browser lalu pilih <b>Izinkan (Allow)</b>, atau gunakan tombol <b>Buka Jendela Kamera Pop-Up</b> di bawah.';
            } else {
                titleEl.textContent = 'Kamera Tidak Terdeteksi';
                descEl.textContent = 'Pastikan perangkat memiliki webcam/kamera aktif dan tidak sedang dipakai aplikasi lain (' + errMsg + ').';
            }
        }

        setQrModalStatus(inIframe ? 'Gunakan Jendela Pop-Up' : 'Izin Kamera Diperlukan', true);

        if (allowAutoPopup && inIframe) {
            openDedicatedQrPopupWindow(true);
        } else {
            showToast('Klik "Buka Jendela Kamera Pop-Up" atau izinkan kamera di browser.');
        }
    }

    function openDedicatedQrPopupWindow(isAuto = false) {
        try {
            if (qrScannerPopupWin && !qrScannerPopupWin.closed) {
                qrScannerPopupWin.focus();
                return;
            }
            const w = Math.min(960, Math.max(720, Math.floor(window.screen.availWidth * 0.72)));
            const h = Math.min(820, Math.max(660, Math.floor(window.screen.availHeight * 0.85)));
            const left = Math.max(0, Math.floor((window.screen.availWidth - w) / 2));
            const top = Math.max(0, Math.floor((window.screen.availHeight - h) / 2));

            qrScannerPopupWin = window.open(
                '',
                'SiGuruQrScannerPopup',
                `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
            );

            if (!qrScannerPopupWin) {
                if (!isAuto) showToast('Pop-up diblokir browser! Izinkan pop-up di pojok kanan atas address bar.');
                return;
            }

            const popupHtml = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Pemindai QR Absensi Siswa — SI-GURU AI</title>
<script src="https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"><\/script>
<style>
  * { box-sizing: border-box; font-family: 'Segoe UI', system-ui, sans-serif; }
  body { margin: 0; background: #070e24; color: #f8fafc; display: flex; flex-direction: column; min-height: 100vh; }
  header { padding: 14px 20px; background: #0b1536; border-bottom: 1px solid rgba(255,255,255,0.12); display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .title { font-size: 15px; font-weight: 800; letter-spacing: 0.4px; }
  .sub { font-size: 12px; color: #7dd3fc; margin-top: 2px; }
  .btn-stop { background: #e11d48; color: #fff; border: none; border-radius: 10px; padding: 10px 16px; font-weight: 800; font-size: 12px; cursor: pointer; }
  .btn-stop:hover { background: #be123c; }
  main { flex: 1; padding: 16px 20px; display: flex; flex-direction: column; gap: 14px; max-width: 900px; width: 100%; margin: 0 auto; }
  .toolbar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; background: rgba(255,255,255,0.05); padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1); }
  select { flex: 1; min-width: 200px; background: #0f172a; color: #fff; border: 1px solid rgba(255,255,255,0.2); border-radius: 8px; padding: 8px 10px; font-size: 12px; font-weight: 700; }
  .btn-retry { background: #10b981; color: #052e16; border: none; border-radius: 8px; padding: 8px 14px; font-weight: 800; font-size: 12px; cursor: pointer; }
  .btn-flip { background: rgba(255,255,255,0.12); color: #f8fafc; border: 1px solid rgba(255,255,255,0.2); border-radius: 8px; padding: 8px 12px; font-weight: 700; font-size: 12px; cursor: pointer; }
  .btn-bell { background: rgba(245,158,11,0.2); color: #fde68a; border: 1px solid rgba(251,191,36,0.45); border-radius: 8px; padding: 8px 12px; font-weight: 800; font-size: 12px; cursor: pointer; }
  #reader { width: 100%; min-height: 440px; background: #020617; border-radius: 16px; overflow: hidden; border: 2px solid rgba(56,189,248,0.45); }
  #reader video { transform: scaleX(1) !important; -webkit-transform: scaleX(1) !important; }
  #reader.qr-camera-flipped video { transform: scaleX(-1) !important; -webkit-transform: scaleX(-1) !important; }
  .banner { padding: 12px 16px; border-radius: 12px; background: rgba(16,185,129,0.15); border: 1px solid rgba(52,211,153,0.35); font-size: 13px; color: #d1fae5; }
  .banner.err { background: rgba(244,63,94,0.2); border-color: rgba(251,113,133,0.45); color: #ffe4e6; }
</style>
</head>
<body>
  <header>
    <div>
      <div class="title">PEMINDAI QR ABSENSI SISWA (JENDELA KHUSUS)</div>
      <div class="sub">Klik "Izinkan / Allow" jika browser meminta izin kamera, lalu arahkan QR Code siswa ke kotak besar</div>
    </div>
    <button class="btn-stop" onclick="closeScanner()">Berhenti &amp; Tutup</button>
  </header>
  <main>
    <div class="toolbar">
      <select id="camSelect" onchange="switchCam(this.value)"><option value="">Mendeteksi kamera...</option></select>
      <button type="button" id="btnFlipCam" class="btn-flip" onclick="toggleFlip()" title="Default kamera Normal (Non-Mirror). Klik jika kamera terbalik.">Kamera: Normal (Non-Mirror)</button>
      <button type="button" class="btn-bell" onclick="playBellChime()" title="Uji bunyi lonceng sukses scan">&#128276; Tes Lonceng</button>
      <button type="button" class="btn-retry" onclick="initScanner()">Aktifkan Ulang Kamera</button>
    </div>
    <div id="reader"></div>
    <div id="statusBanner" class="banner">Menunggu izin kamera dari browser...</div>
  </main>
  <script>
    let qrObj = null;
    let scanning = false;
    let audioCtx = null;
    let isFlipped = false;
    function getAudioCtx() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(function(){});
        return audioCtx;
      } catch(e) { return null; }
    }
    ['click', 'touchstart', 'pointerdown'].forEach(function(evName) {
      window.addEventListener(evName, function() { getAudioCtx(); }, { passive: true });
    });
    function playBellChime() {
      try {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime + 0.01;
        const notes = [
          { freq: 1046.50, delay: 0, duration: 0.65, peak: 0.24 },
          { freq: 1567.98, delay: 0.14, duration: 0.85, peak: 0.28 }
        ];
        const harmonics = [
          { ratio: 1.0, amp: 1.0, decay: 1.0 },
          { ratio: 2.0, amp: 0.42, decay: 0.72 },
          { ratio: 2.76, amp: 0.22, decay: 0.52 },
          { ratio: 4.07, amp: 0.10, decay: 0.35 }
        ];
        notes.forEach(function(n) {
          const st = now + n.delay;
          harmonics.forEach(function(h) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(n.freq * h.ratio, st);
            const dur = n.duration * h.decay;
            const vol = n.peak * h.amp;
            gain.gain.setValueAtTime(0.0001, st);
            gain.gain.linearRampToValueAtTime(vol, st + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, st + dur);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(st);
            osc.stop(st + dur + 0.03);
          });
        });
      } catch(e) {}
    }
    function playWarnBeep() {
      try {
        const ctx = getAudioCtx();
        if (!ctx) return;
        [0, 0.16].forEach(function(delay) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(320, ctx.currentTime + delay);
          gain.gain.setValueAtTime(0.15, ctx.currentTime + delay);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + delay);
          osc.stop(ctx.currentTime + delay + 0.11);
        });
      } catch(e) {}
    }
    function toggleFlip() {
      isFlipped = !isFlipped;
      const r = document.getElementById('reader');
      const b = document.getElementById('btnFlipCam');
      if (r) r.classList.toggle('qr-camera-flipped', isFlipped);
      if (b) b.textContent = isFlipped ? 'Kamera: Dibalik (Mirror)' : 'Kamera: Normal (Non-Mirror)';
    }
    function setBanner(html, isErr) {
      const b = document.getElementById('statusBanner');
      b.className = isErr ? 'banner err' : 'banner';
      b.innerHTML = html;
    }
    window.addEventListener('message', (ev) => {
      if (ev.data && ev.data.type === 'SIGURU_QR_FEEDBACK') {
        setBanner(ev.data.html, !ev.data.ok);
        if (ev.data.ok) playBellChime();
        else playWarnBeep();
      }
    });
    async function startWithSource(source) {
      if (qrObj && scanning) {
        try { await qrObj.stop(); qrObj.clear(); } catch(e) {}
      }
      qrObj = new Html5Qrcode('reader');
      await qrObj.start(
        source,
        {
          fps: 15,
          disableFlip: false,
          qrbox: function(viewfinderWidth, viewfinderHeight) {
            const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
            const maxAllowed = Math.max(160, minEdge - 24);
            const target = Math.floor(minEdge * 0.82);
            const size = Math.min(maxAllowed, Math.max(220, Math.min(500, target)));
            return { width: size, height: size };
          }
        },
        (txt) => {
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage({ type: 'SIGURU_QR_SCANNED', code: txt }, '*');
          }
        },
        () => {}
      );
      const r = document.getElementById('reader');
      if (r) r.classList.toggle('qr-camera-flipped', isFlipped);
      scanning = true;
      setBanner('Kamera aktif (Non-Mirror)! Silakan arahkan QR Code siswa ke kotak besar.', false);
    }
    async function switchCam(id) {
      if (!id) return;
      try { await startWithSource(id); } catch(e) { setBanner('Gagal mengganti kamera: ' + e, true); }
    }
    async function initScanner() {
      try {
        setBanner('Meminta izin kamera browser...', false);
        const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        s.getTracks().forEach(t => t.stop());
        const cams = await Html5Qrcode.getCameras();
        const sel = document.getElementById('camSelect');
        sel.innerHTML = '';
        cams.forEach((c, i) => {
          const o = document.createElement('option');
          o.value = c.id;
          o.textContent = c.label || ('Kamera ' + (i + 1));
          sel.appendChild(o);
        });
        const rear = cams.find(c => /back|rear|environment|belakang/i.test(c.label || ''));
        const chosen = rear ? rear.id : (cams[0] && cams[0].id);
        if (chosen) { sel.value = chosen; await startWithSource(chosen); }
        else { await startWithSource({ facingMode: 'user' }); }
      } catch (err) {
        setBanner('Izin kamera ditolak atau tidak ditemukan (' + (err.message || err) + '). Cek ikon gembok/kamera di sebelah kiri address bar browser lalu pilih Izinkan.', true);
      }
    }
    async function closeScanner() {
      if (qrObj && scanning) {
        try { await qrObj.stop(); qrObj.clear(); } catch(e) {}
      }
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage({ type: 'SIGURU_QR_POPUP_CLOSED' }, '*');
      }
      window.close();
    }
    window.addEventListener('beforeunload', () => {
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage({ type: 'SIGURU_QR_POPUP_CLOSED' }, '*');
      }
    });
    window.onload = initScanner;
  <\/script>
</body>
</html>`;
            qrScannerPopupWin.document.open();
            qrScannerPopupWin.document.write(popupHtml);
            qrScannerPopupWin.document.close();
            setQrModalStatus('Jendela Pop-Up Kamera Aktif');
            showToast('Jendela Kamera Pop-Up dibuka! Klik "Izinkan / Allow" pada jendela baru.');
        } catch (e) {
            showToast('Gagal membuka jendela kamera pop-up: ' + e.message);
        }
    }

    async function retryCameraPermissionInModal() {
        const blockedEl = document.getElementById('qrIframeBlockedNotice');
        if (blockedEl) blockedEl.classList.add('hidden');
        setQrModalStatus('Meminta Izin Kamera...');
        try {
            await startHtml5QrWithFallback('qrFullscreenReaderBox');
            setQrModalStatus('Kamera Aktif (Siap Scan)');
        } catch (err) {
            handleCameraPermissionFailure(err, false);
        }
    }

    async function startCameraScanner() {
        getSiGuruAudioContext();
        if (isCameraScanning) {
            showQrFullscreenModal();
            return;
        }
        const btnStart = document.getElementById('btnStartCamera');
        const btnStop = document.getElementById('btnStopCamera');
        const blockedEl = document.getElementById('qrIframeBlockedNotice');

        if (blockedEl) blockedEl.classList.add('hidden');
        showQrFullscreenModal();
        setQrModalStatus('Meminta Izin Kamera...');

        if (btnStart) btnStart.classList.add('hidden');
        if (btnStop) btnStop.classList.remove('hidden');

        try {
            await startHtml5QrWithFallback('qrFullscreenReaderBox');
            setQrModalStatus('Kamera Aktif (Siap Scan)');
        } catch (err) {
            if (btnStart) btnStart.classList.remove('hidden');
            if (btnStop) btnStop.classList.add('hidden');
            handleCameraPermissionFailure(err, true);
        }
    }

    async function stopCameraScanner() {
        const placeholder = document.getElementById('cameraPlaceholderInfo');
        const btnStart = document.getElementById('btnStartCamera');
        const btnStop = document.getElementById('btnStopCamera');
        const blockedEl = document.getElementById('qrIframeBlockedNotice');

        if (html5QrScanner && isCameraScanning) {
            try {
                await html5QrScanner.stop();
                html5QrScanner.clear();
            } catch (e) {}
        }
        try {
            if (qrScannerPopupWin && !qrScannerPopupWin.closed) {
                qrScannerPopupWin.close();
            }
        } catch (e) {}
        qrScannerPopupWin = null;
        isCameraScanning = false;

        if (blockedEl) blockedEl.classList.add('hidden');
        hideQrFullscreenModal();
        if (placeholder) placeholder.classList.remove('hidden');
        if (btnStart) btnStart.classList.remove('hidden');
        if (btnStop) btnStop.classList.add('hidden');
        setQrModalStatus('Siap Scan');
    }

    window.addEventListener('message', (ev) => {
        if (!ev || !ev.data) return;
        if (ev.data.type === 'SIGURU_QR_SCANNED' && ev.data.code) {
            processBarcodeScannedCode(ev.data.code, true);
        } else if (ev.data.type === 'SIGURU_QR_POPUP_CLOSED') {
            qrScannerPopupWin = null;
            if (!isCameraScanning) {
                stopCameraScanner();
            }
        }
    });

    document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') {
            const modal = document.getElementById('qrFullscreenScannerModal');
            if (modal && !modal.classList.contains('hidden')) {
                stopCameraScanner();
            }
        }
    });
