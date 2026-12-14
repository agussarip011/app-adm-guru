    // =========================================================================
    // 9. SCHEDULE, RAPAT, KALDIK & KURIKULUM MERDEKA AI
    // =========================================================================
    function getClassColorBadge(kelasText) {
        if (!kelasText || kelasText === 'KOSONG') return 'bg-slate-50 text-slate-400 border-slate-200';
        if (kelasText.includes('Kelas 1')) return 'bg-blue-50 text-blue-900 border-blue-300';
        if (kelasText.includes('Kelas 2')) return 'bg-emerald-50 text-emerald-900 border-emerald-300';
        if (kelasText.includes('Kelas 3')) return 'bg-purple-50 text-purple-900 border-purple-300';
        if (kelasText.includes('Kelas 4')) return 'bg-orange-50 text-orange-900 border-orange-300';
        if (kelasText.includes('Kelas 5')) return 'bg-cyan-50 text-cyan-900 border-cyan-300';
        if (kelasText.includes('Kelas 6')) return 'bg-indigo-50 text-indigo-900 border-indigo-300';
        return 'bg-amber-50 text-amber-900 border-amber-300';
    }

    function renderScheduleModule() {
        const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const counts = { 'Kelas 1': 0, 'Kelas 2': 0, 'Kelas 3': 0, 'Kelas 4': 0, 'Kelas 5': 0, 'Kelas 6': 0 };
        let totalJp = 0;

        scheduleRows.forEach(r => {
            if (r.isBreak) return;
            days.forEach(d => {
                const k = r[d]?.kelas || 'KOSONG';
                if (counts[k] !== undefined) {
                    counts[k]++;
                    totalJp++;
                }
            });
        });

        document.getElementById('scheduleClassSummary').innerHTML = [1, 2, 3, 4, 5, 6].map(c => `
            <div class="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-center">
                <p class="text-[11px] font-bold text-slate-600">Kelas ${c}</p>
                <p class="text-sm font-extrabold text-blue-700">${counts['Kelas ' + c]} JP</p>
            </div>
        `).join('') + `
            <div class="p-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-center">
                <p class="text-[11px] font-bold text-emerald-800">Total Beban</p>
                <p class="text-sm font-extrabold text-emerald-950">${totalJp} JP / Minggu</p>
            </div>
        `;

        document.getElementById('scheduleTableBody').innerHTML = scheduleRows.map((row, rIdx) => {
            if (row.isBreak) {
                return `
                    <tr class="bg-amber-50/80">
                        <td onclick="openEditScheduleTimesModal(${rIdx})" title="Klik untuk edit jam istirahat" class="py-2 px-3 text-center font-bold text-amber-900 border-r border-amber-200 cursor-pointer hover:bg-amber-100 transition">
                            ${row.jamLabel}
                            <span class="block text-[9px] font-semibold text-amber-700 no-print">✎ Edit Jam</span>
                        </td>
                        <td colspan="6" class="py-2 px-3 text-center font-extrabold tracking-wider text-amber-800 uppercase">${row.breakTitle}</td>
                    </tr>
                `;
            }
            return `
                <tr>
                    <td onclick="openEditScheduleTimesModal(${rIdx})" title="Klik untuk edit jam pelajaran" class="py-2.5 px-3 text-center font-bold text-slate-700 bg-slate-50 border-r border-slate-200 cursor-pointer hover:bg-amber-50 hover:text-amber-900 transition">
                        ${row.jamLabel}
                        <span class="block text-[9px] font-semibold text-blue-600 no-print mt-0.5">✎ Edit Jam</span>
                    </td>
                    ${days.map(day => {
                        const cell = row[day] || { kelas: 'KOSONG', info: '-' };
                        const empty = !cell.kelas || cell.kelas === 'KOSONG';
                        const badgeCls = getClassColorBadge(cell.kelas);
                        return `
                            <td onclick="quickEditScheduleCell('${day}', ${rIdx})" class="p-1.5 border-r border-slate-200 cursor-pointer hover:bg-slate-100/70 transition align-top">
                                <div class="p-2 rounded-lg border ${badgeCls} min-h-[50px] flex flex-col justify-center text-center">
                                    <p class="font-extrabold text-xs">${empty ? '—' : cell.kelas}</p>
                                    <p class="text-[10px] opacity-80 mt-0.5">${empty ? 'Klik isi' : cell.info}</p>
                                </div>
                            </td>
                        `;
                    }).join('')}
                </tr>
            `;
        }).join('');
        populateSlotRowIndexOptions();
    }

    function populateSlotRowIndexOptions() {
        const sel = document.getElementById('slotRowIndex');
        if (!sel) return;
        const prev = sel.value;
        sel.innerHTML = scheduleRows.map((r, idx) => r.isBreak ? '' : `<option value="${idx}">${r.jamLabel}</option>`).join('');
        if (prev && Array.from(sel.options).some(o => o.value === prev)) {
            sel.value = prev;
        }
    }

    function openEditScheduleTimesModal(focusIdx = null) {
        renderEditScheduleTimesRows();
        document.getElementById('editScheduleTimesModal').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
        if (focusIdx !== null && focusIdx !== undefined) {
            setTimeout(() => {
                const inp = document.getElementById(`schTimeLabel-${focusIdx}`);
                if (inp) { inp.focus(); inp.select(); }
            }, 60);
        }
    }

    function closeEditScheduleTimesModal() {
        document.getElementById('editScheduleTimesModal').classList.add('hidden');
    }

    function renderEditScheduleTimesRows() {
        const box = document.getElementById('editScheduleTimesList');
        if (!box) return;
        box.innerHTML = scheduleRows.map((row, idx) => {
            if (row.isBreak) {
                return `
                    <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 grid grid-cols-12 gap-2 items-center">
                        <span class="col-span-2 font-extrabold text-amber-800 text-[11px]">ISTIRAHAT</span>
                        <input type="text" id="schTimeLabel-${idx}" value="${(row.jamLabel || '').replace(/"/g, '&quot;')}" class="col-span-4 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white font-bold" placeholder="09.10–09.30">
                        <input type="text" id="schBreakTitle-${idx}" value="${(row.breakTitle || '').replace(/"/g, '&quot;')}" class="col-span-5 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white font-semibold" placeholder="Keterangan Istirahat">
                        <button type="button" onclick="deleteScheduleTimeRow(${idx})" class="col-span-1 text-rose-500 hover:text-rose-700 font-bold cursor-pointer" title="Hapus Baris">✕</button>
                    </div>
                `;
            }
            return `
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-12 gap-2 items-center">
                    <span class="col-span-2 font-bold text-slate-600 text-[11px]">Baris #${idx + 1}</span>
                    <input type="text" id="schTimeLabel-${idx}" value="${(row.jamLabel || '').replace(/"/g, '&quot;')}" class="col-span-9 px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-slate-800" placeholder="Jam 1 (06.30–07.05)">
                    <button type="button" onclick="deleteScheduleTimeRow(${idx})" class="col-span-1 text-rose-500 hover:text-rose-700 font-bold cursor-pointer" title="Hapus Baris">✕</button>
                </div>
            `;
        }).join('');
    }

    function autoRecalculateScheduleTimes() {
        const startStr = document.getElementById('schStartTimeInput').value || '06:30';
        const jpMin = Math.max(10, Number(document.getElementById('schJpDurationInput').value) || 35);
        const breakMin = Math.max(5, Number(document.getElementById('schBreakDurationInput').value) || 20);
        const [hh, mm] = startStr.split(':').map(n => Number(n) || 0);
        let curMin = hh * 60 + mm;

        const fmt = (totalM) => {
            const h = Math.floor(totalM / 60) % 24;
            const m = totalM % 60;
            return `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`;
        };

        let jpNum = 1;
        scheduleRows.forEach((row, idx) => {
            const lblInp = document.getElementById(`schTimeLabel-${idx}`);
            const brInp = document.getElementById(`schBreakTitle-${idx}`);
            if (row.isBreak) {
                const s = fmt(curMin);
                curMin += breakMin;
                const e = fmt(curMin);
                if (lblInp) lblInp.value = `${s}–${e}`;
                if (brInp) brInp.value = `ISTIRAHAT (${breakMin} MENIT)`;
            } else {
                const s = fmt(curMin);
                curMin += jpMin;
                const e = fmt(curMin);
                if (lblInp) lblInp.value = `Jam ${jpNum} (${s}–${e})`;
                jpNum++;
            }
        });
        showToast(`Jam pelajaran dihitung otomatis mulai pukul ${startStr.replace(':', '.')} (${jpMin} mnt/JP)! Klik Simpan untuk menerapkan.`);
    }

    function addNewScheduleRow(isBreak) {
        if (isBreak) {
            scheduleRows.push({ jamLabel: '10.00–10.15', isBreak: true, breakTitle: 'ISTIRAHAT' });
        } else {
            const nextNum = scheduleRows.filter(r => !r.isBreak).length + 1;
            const emptyCell = () => ({ kelas: 'KOSONG', info: '-' });
            scheduleRows.push({
                jamLabel: `Jam ${nextNum} (12.00–12.35)`,
                Senin: emptyCell(), Selasa: emptyCell(), Rabu: emptyCell(),
                Kamis: emptyCell(), Jumat: emptyCell(), Sabtu: emptyCell()
            });
        }
        renderEditScheduleTimesRows();
    }

    function deleteScheduleTimeRow(idx) {
        if (scheduleRows.length <= 1) {
            showToast('Minimal harus ada 1 baris jam pelajaran.');
            return;
        }
        scheduleRows.splice(idx, 1);
        renderEditScheduleTimesRows();
    }

    function saveEditScheduleTimes(e) {
        e.preventDefault();
        scheduleRows.forEach((row, idx) => {
            const lblInp = document.getElementById(`schTimeLabel-${idx}`);
            if (lblInp && lblInp.value.trim()) row.jamLabel = lblInp.value.trim();
            if (row.isBreak) {
                const brInp = document.getElementById(`schBreakTitle-${idx}`);
                if (brInp && brInp.value.trim()) row.breakTitle = brInp.value.trim();
            }
        });
        saveTeacherState();
        closeEditScheduleTimesModal();
        renderAll();
        showToast('Jam pelajaran pada jadwal berhasil diperbarui!');
    }

    function populateSlotClassOptions() {
        const group = document.getElementById('slotCustomActivitiesOptgroup');
        if (!group) return;
        const customList = Array.isArray(teacherProfile.customScheduleActivities) ? teacherProfile.customScheduleActivities : [];
        group.innerHTML = customList.map(act => `<option value="${act.replace(/"/g, '&quot;')}">${act}</option>`).join('');
        group.classList.toggle('hidden', customList.length === 0);

        // Terapkan kembali pembatasan kelas untuk Guru Kelas jika aktif
        if (currentUser && currentUser.role === 'GURU_KELAS') {
            const allowed = getAllowedClasses();
            const sel = document.getElementById('slotClass');
            if (sel) {
                Array.from(sel.options).forEach(opt => {
                    const m = String(opt.value).match(/^Kelas (\d)$/);
                    if (m) { const ok = allowed.includes(m[1]); opt.disabled = !ok; opt.hidden = !ok; }
                });
            }
        }
    }

    function handleSlotClassChange() {
        const val = document.getElementById('slotClass')?.value;
        const box = document.getElementById('slotCustomClassBox');
        const infoInp = document.getElementById('slotSubjectRoom');
        if (box) box.classList.toggle('hidden', val !== '__CUSTOM__');
        if (val === '__CUSTOM__') {
            setTimeout(() => document.getElementById('slotCustomClassName')?.focus(), 40);
            if (infoInp && infoInp.value.includes('PJOK')) infoInp.value = 'Pembiasaan Sekolah • Halaman / Kelas';
        } else if (infoInp && val && !val.startsWith('Kelas ') && val !== 'KOSONG') {
            if (infoInp.value.startsWith(teacherProfile.shortSubject)) {
                infoInp.value = 'Pembiasaan Sekolah • Seluruh Siswa';
            }
        } else if (infoInp && val && val.startsWith('Kelas ') && infoInp.value.startsWith('Pembiasaan')) {
            infoInp.value = `${teacherProfile.shortSubject} • Lapangan & Kelas`;
        }
    }

    function toggleQuickAddCustomActivity() {
        const sel = document.getElementById('slotClass');
        if (sel) {
            sel.value = '__CUSTOM__';
            handleSlotClassChange();
        }
    }

    function openScheduleSlotModal() {
        populateSlotRowIndexOptions();
        populateSlotClassOptions();
        document.getElementById('slotCustomClassName').value = '';
        handleSlotClassChange();
        document.getElementById('scheduleSlotModal').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }
    function closeScheduleSlotModal() {
        document.getElementById('scheduleSlotModal').classList.add('hidden');
    }
    function quickEditScheduleCell(day, rowIdx) {
        const row = scheduleRows[rowIdx];
        if (!row || row.isBreak) return;
        populateSlotRowIndexOptions();
        populateSlotClassOptions();
        document.getElementById('slotDay').value = day;
        document.getElementById('slotRowIndex').value = String(rowIdx);
        const current = row[day] || { kelas: 'Kelas 1', info: `${teacherProfile.shortSubject} • Lapangan & Kelas` };
        const sel = document.getElementById('slotClass');
        const targetVal = current.kelas || 'Kelas 1';
        const hasOpt = Array.from(sel.options).some(o => o.value === targetVal);
        if (hasOpt) {
            sel.value = targetVal;
            document.getElementById('slotCustomClassName').value = '';
        } else {
            sel.value = '__CUSTOM__';
            document.getElementById('slotCustomClassName').value = targetVal;
        }
        handleSlotClassChange();
        document.getElementById('slotSubjectRoom').value = current.info && current.info !== '-' ? current.info : `${teacherProfile.shortSubject} • Lapangan & Kelas`;
        document.getElementById('scheduleSlotModal').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }
    function saveScheduleSlot(e) {
        e.preventDefault();
        const day = document.getElementById('slotDay').value;
        const rowIdx = Number(document.getElementById('slotRowIndex').value);
        let kelas = document.getElementById('slotClass').value;
        if (kelas === '__CUSTOM__') {
            const customName = document.getElementById('slotCustomClassName').value.trim();
            if (!customName) {
                showToast('Harap isi nama kegiatan pembiasaan sekolah terlebih dahulu.');
                document.getElementById('slotCustomClassName').focus();
                return;
            }
            kelas = customName;
            const saveToList = document.getElementById('slotSaveCustomToList')?.checked;
            if (saveToList) {
                if (!Array.isArray(teacherProfile.customScheduleActivities)) teacherProfile.customScheduleActivities = [];
                if (!teacherProfile.customScheduleActivities.includes(customName)) {
                    teacherProfile.customScheduleActivities.push(customName);
                }
            }
        }
        const info = document.getElementById('slotSubjectRoom').value.trim() || teacherProfile.shortSubject;
        if (scheduleRows[rowIdx] && !scheduleRows[rowIdx].isBreak) {
            scheduleRows[rowIdx][day] = { kelas, info: kelas === 'KOSONG' ? '-' : info };
            saveTeacherState();
            closeScheduleSlotModal();
            renderAll();
            showToast(`Jadwal hari ${day} (${kelas}) diperbarui!`);
        }
    }
    function autoGenerateScheduleWithAI() {
        const subj = teacherProfile.shortSubject;
        const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        scheduleRows.forEach((r, idx) => {
            if (r.isBreak) return;
            days.forEach((d, dIdx) => {
                const classNum = dIdx + 1;
                if (idx === 0 && d === 'Senin') {
                    r[d] = { kelas: 'Upacara Bendera', info: 'Lapangan Sekolah' };
                } else if (idx <= 3) {
                    r[d] = { kelas: `Kelas ${classNum}`, info: `${subj} • Praktik & Teori` };
                } else if (idx === 5 && d === 'Senin') {
                    r[d] = { kelas: 'Kelas 1', info: `${subj} • Penguatan` };
                } else {
                    r[d] = { kelas: 'KOSONG', info: '-' };
                }
            });
        });
        saveTeacherState();
        renderAll();
        showToast('Jadwal 24 JP (Kelas 1–6) berhasil disusun otomatis!');
    }

    let pendingRapatPhotos = [];
    let targetExistingRapatIdx = null;
    let rgCurrentZoom = 1;
    let rgLiveStream = null;
    let rgLiveCameraTargetIdx = null;
    let rgLiveFacingMode = 'environment';

    function compressImageFileToDataUrl(file, maxWidth = 2048, quality = 0.92) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = reject;
            reader.onload = (ev) => {
                // Jika ukuran file asli sudah ringkas (<= 900 KB), simpan dataUrl asli agar tidak turun kualitasnya sama sekali!
                if (file.size && file.size <= 900 * 1024) {
                    resolve(ev.target.result);
                    return;
                }
                const img = new Image();
                img.onerror = () => resolve(ev.target.result);
                img.onload = () => {
                    let w = img.width;
                    let h = img.height;
                    if (w > maxWidth) {
                        h = Math.round((h * maxWidth) / w);
                        w = maxWidth;
                    }
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';
                    ctx.drawImage(img, 0, 0, w, h);
                    resolve(canvas.toDataURL('image/jpeg', quality));
                };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    async function exportRapatToExcel() {
        const list = rapatGuru || [];
        const maxPhotos = Math.max(1, ...list.map(r => (Array.isArray(r.photos) ? r.photos.length : 0)));
        const photoHeaders = Array.from({ length: maxPhotos }, (_, idx) => `Foto Dokumentasi ${idx + 1}`);

        const rows = [
            [`REKAP NOTULEN, KEGIATAN & DOKUMENTASI FOTO RAPAT GURU — ${teacherProfile.schoolName.toUpperCase()}`],
            [`Tahun Ajaran: ${teacherProfile.academicYear}`, '', `Guru / Penyusun: ${teacherProfile.teacherName}`],
            [],
            ['No', 'Tanggal Rapat', 'Jenis Forum Rapat', 'Agenda / Judul Rapat', 'Pimpinan & Tempat', 'Ringkasan Pembahasan & Tindak Lanjut', ...photoHeaders]
        ];

        const images = [];
        const minRowHeights = {};
        const headerRowsCount = 4;

        list.forEach((r, i) => {
            const photos = Array.isArray(r.photos) ? r.photos : [];
            const rowZeroBased = headerRowsCount + i;
            const photoCols = Array.from({ length: maxPhotos }, (_, pIdx) => (photos[pIdx] ? '' : '-'));

            rows.push([
                i + 1,
                r.date || '',
                r.type || '',
                r.title || '',
                r.leader || '',
                r.summary || '',
                ...photoCols
            ]);

            if (photos.length > 0) {
                minRowHeights[rowZeroBased + 1] = 94;
                photos.forEach((ph, pIdx) => {
                    if (ph?.dataUrl) {
                        images.push({
                            rowZeroBased,
                            colZeroBased: 6 + pIdx,
                            dataUrl: ph.dataUrl,
                            widthPx: 142,
                            heightPx: 102
                        });
                    }
                });
            }
        });

        await exportAoAToExcel(
            `Rekap_Notulen_Foto_Rapat_${new Date().toISOString().slice(0, 10)}.xlsx`,
            'Notulen & Foto Rapat',
            rows,
            [6, 14, 24, 34, 28, 48, ...Array(maxPhotos).fill(23)],
            { images, minRowHeights }
        );
        showToast('Excel Notulen & Foto Rapat (.xlsx) dengan border rapi berhasil diunduh!');
    }

    async function handleRapatPhotoUpload(event) {
        const files = Array.from(event.target.files || []).filter(f => f.type.startsWith('image/'));
        if (!files.length) return;
        for (const f of files) {
            try {
                const dataUrl = await compressImageFileToDataUrl(f);
                pendingRapatPhotos.push({
                    id: 'ph-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                    name: f.name,
                    dataUrl
                });
            } catch (e) {}
        }
        event.target.value = '';
        renderPendingRapatPhotosPreview();
        showToast(`${files.length} foto rapat berhasil ditambahkan dengan kualitas tajam!`);
    }

    function removePendingRapatPhoto(idx) {
        pendingRapatPhotos.splice(idx, 1);
        renderPendingRapatPhotosPreview();
    }

    function renderPendingRapatPhotosPreview() {
        const grid = document.getElementById('rgPhotoPreviewGrid');
        if (!grid) return;
        if (!pendingRapatPhotos.length) {
            grid.innerHTML = `<p class="col-span-full text-[10.5px] text-slate-400 italic">Belum ada foto rapat yang dipilih. Pilih dari Galeri atau ambil langsung via Kamera.</p>`;
            return;
        }
        grid.innerHTML = pendingRapatPhotos.map((p, idx) => `
            <div class="relative rounded-xl overflow-hidden border border-amber-300 bg-white aspect-square group">
                <img onclick="openPhotoViewerDirect('Pratinjau Foto Rapat #${idx + 1}', pendingRapatPhotos[${idx}].dataUrl, 'Foto_Rapat_${idx + 1}.jpg')" src="${p.dataUrl}" alt="${(p.name || 'Foto Rapat').replace(/"/g, '&quot;')}" class="w-full h-full object-cover cursor-pointer">
                <button type="button" onclick="removePendingRapatPhoto(${idx})" class="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shadow cursor-pointer" title="Hapus Foto">✕</button>
            </div>
        `).join('');
    }

    function triggerAddPhotoToExistingRapat(idx) {
        targetExistingRapatIdx = idx;
        const inp = document.getElementById('rgExistingPhotoInput');
        if (inp) {
            inp.value = '';
            inp.click();
        }
    }

    async function handleAddPhotoToExistingRapat(event) {
        const idx = targetExistingRapatIdx;
        targetExistingRapatIdx = null;
        if (idx === null || !rapatGuru[idx]) return;
        const files = Array.from(event.target.files || []).filter(f => f.type.startsWith('image/'));
        if (!files.length) return;
        if (!Array.isArray(rapatGuru[idx].photos)) rapatGuru[idx].photos = [];
        for (const f of files) {
            try {
                const dataUrl = await compressImageFileToDataUrl(f);
                rapatGuru[idx].photos.push({
                    id: 'ph-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                    name: f.name,
                    dataUrl
                });
            } catch (e) {}
        }
        event.target.value = '';
        saveTeacherState();
        renderAll();
        showToast(`${files.length} foto dokumentasi rapat ditambahkan ke notulen!`);
    }

    async function openLiveCameraCaptureModal(rapatIdx = null) {
        rgLiveCameraTargetIdx = rapatIdx;
        const modal = document.getElementById('rgLiveCameraModal');
        const video = document.getElementById('rgLiveCameraVideo');
        const statusEl = document.getElementById('rgLiveCameraStatus');
        modal.classList.remove('hidden');
        statusEl.classList.add('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();

        await startRgLiveCameraStream();
    }

    async function startRgLiveCameraStream() {
        const video = document.getElementById('rgLiveCameraVideo');
        const statusEl = document.getElementById('rgLiveCameraStatus');
        if (rgLiveStream) {
            rgLiveStream.getTracks().forEach(t => t.stop());
            rgLiveStream = null;
        }
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error('Browser tidak mendukung kamera langsung.');
            }
            rgLiveStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: rgLiveFacingMode, width: { ideal: 1920 }, height: { ideal: 1080 } },
                audio: false
            });
            video.srcObject = rgLiveStream;
            statusEl.classList.add('hidden');
        } catch (err) {
            statusEl.innerHTML = `<p class="font-bold text-amber-300">Kamera Live tidak dapat diakses di browser ini.</p><p class="text-slate-300">Gunakan tombol <b>Kamera HP</b> (untuk membuka aplikasi kamera ponsel langsung) atau <b>Galeri / File</b>.</p>`;
            statusEl.classList.remove('hidden');
        }
    }

    async function switchLiveCameraFacing() {
        rgLiveFacingMode = rgLiveFacingMode === 'environment' ? 'user' : 'environment';
        await startRgLiveCameraStream();
    }

    function captureLiveCameraPhoto() {
        const video = document.getElementById('rgLiveCameraVideo');
        if (!rgLiveStream || !video.videoWidth) {
            showToast('Kamera belum siap. Pastikan izin kamera diaktifkan.');
            return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        const photoObj = {
            id: 'ph-cam-' + Date.now(),
            name: `Kamera_Rapat_${new Date().toISOString().slice(0, 10)}.jpg`,
            dataUrl
        };

        if (rgLiveCameraTargetIdx !== null && rapatGuru[rgLiveCameraTargetIdx]) {
            if (!Array.isArray(rapatGuru[rgLiveCameraTargetIdx].photos)) rapatGuru[rgLiveCameraTargetIdx].photos = [];
            rapatGuru[rgLiveCameraTargetIdx].photos.push(photoObj);
            saveTeacherState();
            renderAll();
            showToast('Foto kamera langsung tersimpan ke notulen rapat!');
        } else {
            pendingRapatPhotos.push(photoObj);
            renderPendingRapatPhotosPreview();
            showToast('Foto kamera berhasil dijepret! Siap disimpan ke notulen.');
        }
        closeLiveCameraCaptureModal();
    }

    function closeLiveCameraCaptureModal() {
        if (rgLiveStream) {
            rgLiveStream.getTracks().forEach(t => t.stop());
            rgLiveStream = null;
        }
        const video = document.getElementById('rgLiveCameraVideo');
        if (video) video.srcObject = null;
        document.getElementById('rgLiveCameraModal').classList.add('hidden');
    }

    function deleteExistingRapatPhoto(rapatIdx, photoIdx) {
        if (!rapatGuru[rapatIdx]?.photos) return;
        if (!confirm('Hapus foto dokumentasi rapat ini?')) return;
        rapatGuru[rapatIdx].photos.splice(photoIdx, 1);
        saveTeacherState();
        renderAll();
        showToast('Foto rapat dihapus.');
    }

    function openPhotoViewerDirect(title, dataUrl, downloadName) {
        document.getElementById('rgViewerTitle').textContent = title;
        const imgEl = document.getElementById('rgViewerImg');
        imgEl.src = dataUrl;
        const dl = document.getElementById('rgViewerDownloadLink');
        dl.href = dataUrl;
        dl.download = downloadName || 'Foto_Rapat.jpg';
        document.getElementById('rgPhotoViewerModal').classList.remove('hidden');
        resetRapatPhotoZoom();
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function openRapatPhotoViewer(rapatIdx, photoIdx) {
        const r = rapatGuru[rapatIdx];
        const ph = r?.photos?.[photoIdx];
        if (!ph) return;
        openPhotoViewerDirect(`${r.title} (${r.date})`, ph.dataUrl, `Foto_Rapat_${r.date}_${photoIdx + 1}.jpg`);
    }

    function updateRapatViewerNaturalSize() {
        const img = document.getElementById('rgViewerImg');
        const lbl = document.getElementById('rgViewerResLabel');
        if (img && lbl && img.naturalWidth) {
            lbl.textContent = `Resolusi Asli: ${img.naturalWidth} × ${img.naturalHeight} px • Zoom Tanpa Mengubah Kualitas Gambar`;
        }
        applyRapatViewerDisplaySize();
    }

    function applyRapatViewerDisplaySize() {
        const img = document.getElementById('rgViewerImg');
        const scrollArea = document.getElementById('rgViewerScrollArea');
        if (!img || !img.naturalWidth) return;
        // Hitung ukuran dasar pas-layar di 100%, lalu skalakan tanpa re-encoding/ubah kualitas gambar
        const maxW = Math.max(300, (scrollArea?.clientWidth || 760) - 40);
        const maxH = Math.max(260, (scrollArea?.clientHeight || 500) - 40);
        const fitRatio = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
        const baseW = Math.round(img.naturalWidth * fitRatio);
        img.style.width = Math.round(baseW * rgCurrentZoom) + 'px';
        img.style.height = 'auto';
        const pct = Math.round(rgCurrentZoom * 100);
        const slider = document.getElementById('rgZoomSlider');
        const pctLbl = document.getElementById('rgZoomPctLabel');
        if (slider) slider.value = pct;
        if (pctLbl) pctLbl.textContent = `${pct}%`;
    }

    function setRapatPhotoZoom(scale) {
        rgCurrentZoom = Math.min(4, Math.max(0.4, Number(scale) || 1));
        applyRapatViewerDisplaySize();
    }

    function adjustRapatPhotoZoom(delta) {
        setRapatPhotoZoom(rgCurrentZoom + delta);
    }

    function resetRapatPhotoZoom() {
        rgCurrentZoom = 1;
        applyRapatViewerDisplaySize();
    }

    function handleRapatViewerWheel(e) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.15 : -0.15;
        adjustRapatPhotoZoom(delta);
    }

    function closeRapatPhotoViewer() {
        document.getElementById('rgPhotoViewerModal').classList.add('hidden');
    }

    function renderRapatGuruModule() {
        const container = document.getElementById('rapatGuruListContainer');
        container.innerHTML = rapatGuru.map((r, idx) => {
            const photos = Array.isArray(r.photos) ? r.photos : [];
            const photosHtml = photos.length
                ? `
                    <div class="pt-1 space-y-1.5">
                        <p class="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                            <i data-lucide="images" class="w-3.5 h-3.5 text-amber-600"></i>
                            <span>Dokumentasi Foto Rapat (${photos.length} Foto — klik foto untuk Perbesar/Perkecil):</span>
                        </p>
                        <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                            ${photos.map((ph, pIdx) => `
                                <div class="relative rounded-xl overflow-hidden border border-slate-200 bg-white aspect-[4/3] group shadow-2xs">
                                    <img onclick="openRapatPhotoViewer(${idx}, ${pIdx})" src="${ph.dataUrl}" alt="Foto Rapat ${pIdx + 1}" class="w-full h-full object-cover cursor-pointer hover:scale-105 transition duration-200">
                                    <button type="button" onclick="deleteExistingRapatPhoto(${idx}, ${pIdx})" class="no-print absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-rose-600/90 hover:bg-rose-700 text-white text-[10px] font-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer" title="Hapus Foto">✕</button>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `
                : '';
            return `
                <div class="p-4 rounded-xl border border-amber-200 bg-amber-50/30 space-y-2.5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="px-2.5 py-0.5 rounded-lg bg-amber-600 text-white text-xs font-extrabold">${r.type}</span>
                            <span class="text-xs font-bold text-slate-600">${r.date} • ${r.leader}</span>
                        </div>
                        <div class="flex flex-wrap items-center gap-1.5 no-print">
                            <button type="button" onclick="triggerAddPhotoToExistingRapat(${idx})" class="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer" title="Upload / Impor Foto dari Galeri">
                                <i data-lucide="image-plus" class="w-3.5 h-3.5"></i> + Galeri
                            </button>
                            <button type="button" onclick="openLiveCameraCaptureModal(${idx})" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer" title="Foto Langsung dengan Kamera">
                                <i data-lucide="camera" class="w-3.5 h-3.5"></i> + Kamera
                            </button>
                            <button onclick="deleteRapatGuru(${idx})" class="text-slate-400 hover:text-rose-600 p-1 cursor-pointer" title="Hapus Notulen">
                                <i data-lucide="trash-2" class="w-4 h-4"></i>
                            </button>
                        </div>
                    </div>
                    <h4 class="text-sm font-extrabold text-slate-900">${r.title}</h4>
                    <div class="p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 whitespace-pre-line leading-relaxed">${r.summary}</div>
                    ${photosHtml}
                </div>
            `;
        }).join('');
    }
    function openRapatGuruModal() {
        document.getElementById('rgDate').value = new Date().toISOString().slice(0, 10);
        document.getElementById('rgTitle').value = '';
        document.getElementById('rgSummary').value = '';
        pendingRapatPhotos = [];
        const inp = document.getElementById('rgPhotoInput');
        if (inp) inp.value = '';
        const camInp = document.getElementById('rgCameraFileInput');
        if (camInp) camInp.value = '';
        renderPendingRapatPhotosPreview();
        document.getElementById('rapatGuruModal').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }
    function closeRapatGuruModal() {
        document.getElementById('rapatGuruModal').classList.add('hidden');
    }
    function generateRapatGuruNotesWithAI() {
        const type = document.getElementById('rgType').value;
        const title = document.getElementById('rgTitle').value.trim() || 'Koordinasi Pembelajaran & Evaluasi Capaian Siswa Kelas 1–6';
        document.getElementById('rgTitle').value = title;
        document.getElementById('rgSummary').value = `1. Evaluasi capaian pembelajaran ${teacherProfile.shortSubject} Kelas 1–6 pada forum ${type}.\n2. Pemanfaatan absensi barcode kelas dan penyusunan Modul Ajar berdiferensiasi.\n3. Penyelesaian nilai formatif & sumatif tepat waktu.`;
        showToast('Notulen rapat berhasil dibuat oleh AI!');
    }
    function saveRapatGuru(e) {
        e.preventDefault();
        rapatGuru.unshift({
            id: 'rg-' + Date.now(),
            date: document.getElementById('rgDate').value,
            type: document.getElementById('rgType').value,
            title: document.getElementById('rgTitle').value.trim(),
            leader: document.getElementById('rgLeader').value.trim(),
            summary: document.getElementById('rgSummary').value.trim(),
            photos: [...pendingRapatPhotos]
        });
        pendingRapatPhotos = [];
        saveTeacherState();
        closeRapatGuruModal();
        renderAll();
        showToast('Notulen & dokumentasi foto rapat guru disimpan!');
    }
    function deleteRapatGuru(idx) {
        rapatGuru.splice(idx, 1);
        saveTeacherState();
        renderAll();
    }

    function getKaldikCategoryBadge(cat) {
        switch (cat) {
            case 'LIBUR_NASIONAL': return { label: 'Hari Libur Nasional', bg: 'bg-rose-100', text: 'text-rose-800' };
            case 'LIBUR_SEMESTER': return { label: 'Libur Semester', bg: 'bg-purple-100', text: 'text-purple-800' };
            case 'ASESMEN': return { label: 'Jadwal Asesmen (STS/SAS)', bg: 'bg-amber-100', text: 'text-amber-800' };
            case 'HARI_PENDIDIKAN': return { label: 'Hari Penting Pendidikan', bg: 'bg-blue-100', text: 'text-blue-800' };
            default: return { label: 'Agenda Sekolah', bg: 'bg-emerald-100', text: 'text-emerald-800' };
        }
    }

    let kaldikUserSelectedMonth = false;
    let _kaldikLastRenderedTodayStr = '';

    function getSiGuruLocalTodayInfo() {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const day = now.getDate();
        const ym = `${year}-${String(month).padStart(2, '0')}`;
        const dateStr = `${ym}-${String(day).padStart(2, '0')}`;
        const label = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        return { year, month, day, ym, dateStr, label };
    }

    function syncKaldikMonthFilterToRealTime(forceSelect = false) {
        const sel = document.getElementById('kaldikMonthFilter');
        if (!sel) return;
        const today = getSiGuruLocalTodayInfo();
        const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

        let hasTodayOpt = Array.from(sel.options).some(opt => opt.value === today.ym);
        if (!hasTodayOpt) {
            const newOpt = document.createElement('option');
            newOpt.value = today.ym;
            newOpt.textContent = `${monthNames[today.month - 1]} ${today.year}`;
            if (sel.options.length > 1) sel.insertBefore(newOpt, sel.options[1]);
            else sel.appendChild(newOpt);
        }

        Array.from(sel.options).forEach(opt => {
            if (!opt.dataset.baseLabel) {
                opt.dataset.baseLabel = String(opt.textContent || '').replace(/\s*•\s*Bulan Ini$/i, '').trim();
            }
            if (opt.value === today.ym) {
                opt.textContent = `${opt.dataset.baseLabel} • Bulan Ini`;
            } else {
                opt.textContent = opt.dataset.baseLabel;
            }
        });

        if (forceSelect || !kaldikUserSelectedMonth) {
            sel.value = today.ym;
        }
    }

    function handleKaldikMonthFilterChange() {
        kaldikUserSelectedMonth = true;
        renderKalenderModule();
    }

    function jumpKaldikToToday() {
        kaldikUserSelectedMonth = false;
        syncKaldikMonthFilterToRealTime(true);
        renderKalenderModule();
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function startKaldikRealTimeClockWatcher() {
        if (window._kaldikRealTimeWatcherStarted) return;
        window._kaldikRealTimeWatcherStarted = true;
        const checkDateRollover = () => {
            const nowStr = getSiGuruLocalTodayInfo().dateStr;
            if (_kaldikLastRenderedTodayStr && nowStr !== _kaldikLastRenderedTodayStr) {
                syncKaldikMonthFilterToRealTime(false);
                renderKalenderModule();
                if (typeof renderOverviewDashboard === 'function') {
                    renderOverviewDashboard();
                }
            }
        };
        setInterval(checkDateRollover, 60000);
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) checkDateRollover();
        });
    }

    function renderKalenderModule() {
        syncKaldikMonthFilterToRealTime(false);
        startKaldikRealTimeClockWatcher();

        const today = getSiGuruLocalTodayInfo();
        _kaldikLastRenderedTodayStr = today.dateStr;

        const monthVal = document.getElementById('kaldikMonthFilter')?.value || today.ym;
        const sorted = [...kaldikEvents].sort((a, b) => a.date.localeCompare(b.date));
        const filtered = monthVal === 'ALL' ? sorted : sorted.filter(e => e.date.startsWith(monthVal));

        const targetYm = monthVal === 'ALL' ? today.ym : monthVal;
        const [yr, mo] = targetYm.split('-').map(Number);
        const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        document.getElementById('visualCalTitle').textContent = `${monthNames[mo - 1]} ${yr}`;

        const todayStatusEl = document.getElementById('visualCalTodayStatus');
        if (todayStatusEl) {
            todayStatusEl.textContent = `Hari Ini: ${today.label}`;
        }

        const firstDay = new Date(yr, mo - 1, 1).getDay();
        const daysInMonth = new Date(yr, mo, 0).getDate();
        const monthEvents = sorted.filter(e => e.date.startsWith(targetYm));

        let effectiveDays = 0;
        let gridHtml = '';
        for (let blank = 0; blank < firstDay; blank++) gridHtml += `<div class="p-2"></div>`;
        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${targetYm}-${String(d).padStart(2, '0')}`;
            const isSunday = new Date(yr, mo - 1, d).getDay() === 0;
            const ev = monthEvents.find(e => e.date === dateStr);
            const isToday = (dateStr === today.dateStr);
            const isPast = (dateStr < today.dateStr);

            if (!isSunday && !(ev && (ev.category === 'LIBUR_NASIONAL' || ev.category === 'LIBUR_SEMESTER'))) effectiveDays++;

            let cellStyle = 'bg-white text-slate-700 border border-slate-200';
            if (ev) {
                const b = getKaldikCategoryBadge(ev.category);
                cellStyle = `${b.bg} ${b.text} font-extrabold border border-current`;
                if (isToday) cellStyle += ' kaldik-day-today-colored';
            } else if (isSunday) {
                cellStyle = isToday
                    ? 'bg-rose-100 text-rose-700 font-extrabold border border-rose-300 kaldik-day-today-colored'
                    : 'bg-rose-50 text-rose-600 font-bold border border-rose-200/70';
            } else if (isToday) {
                cellStyle = 'kaldik-day-today border';
            } else if (isPast) {
                cellStyle = 'kaldik-day-past font-semibold border';
            }

            const baseLabel = ev ? ev.title : (isSunday ? 'Hari Minggu' : 'Hari Belajar');
            const statusPrefix = isToday ? `HARI INI (${today.label}) • ` : (isPast ? 'Sudah Terlewat • ' : '');
            const cellTitle = `${statusPrefix}${baseLabel}`.replace(/"/g, '&quot;');
            const todayDotHtml = isToday ? '<span class="kaldik-today-dot" aria-hidden="true"></span>' : '';

            gridHtml += `<div title="${cellTitle}" class="relative p-2 rounded-lg ${cellStyle} text-xs transition-all select-none">${d}${todayDotHtml}</div>`;
        }
        document.getElementById('visualCalendarGrid').innerHTML = gridHtml;
        document.getElementById('visualCalEffectiveBadge').textContent = `${effectiveDays} Hari Efektif`;

        document.getElementById('kaldikEventsList').innerHTML = filtered.map(ev => {
            const b = getKaldikCategoryBadge(ev.category);
            const evIsToday = (ev.date === today.dateStr);
            const evIsPast = (ev.date < today.dateStr);
            const cardHighlight = evIsToday ? 'border-blue-400 ring-2 ring-blue-100' : 'border-slate-200';
            const statePill = evIsToday
                ? `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-600 text-white">● HARI INI</span>`
                : (evIsPast ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">Terlewat</span>` : '');
            return `
                <div class="p-3.5 rounded-xl border ${cardHighlight} bg-white flex items-start justify-between gap-3">
                    <div class="flex items-start gap-3">
                        <div class="px-3 py-1.5 rounded-xl ${b.bg} ${b.text} font-extrabold text-xs text-center shrink-0 min-w-[92px]">${ev.date}</div>
                        <div>
                            <div class="flex flex-wrap items-center gap-1.5">
                                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${b.bg} ${b.text}">${b.label}</span>
                                ${statePill}
                            </div>
                            <h5 class="text-xs font-extrabold text-slate-900 mt-1">${ev.title}</h5>
                            <p class="text-[11px] text-slate-600 mt-0.5">${ev.desc || ''}</p>
                        </div>
                    </div>
                    <button onclick="deleteKaldikEvent('${ev.id}')" class="no-print text-slate-400 hover:text-rose-600 p-1 cursor-pointer">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                </div>
            `;
        }).join('');
    }
    function openKaldikModal() {
        document.getElementById('kalDate').value = getSiGuruLocalTodayInfo().dateStr;
        document.getElementById('kalTitle').value = '';
        document.getElementById('kalDesc').value = '';
        document.getElementById('kaldikModal').classList.remove('hidden');
    }
    function closeKaldikModal() {
        document.getElementById('kaldikModal').classList.add('hidden');
    }
    function saveKaldikEvent(e) {
        e.preventDefault();
        const date = document.getElementById('kalDate').value;
        kaldikEvents.push({
            id: 'kal-' + Date.now(),
            date,
            category: document.getElementById('kalCategory').value,
            title: document.getElementById('kalTitle').value.trim(),
            desc: document.getElementById('kalDesc').value.trim()
        });
        const ym = date.slice(0, 7);
        const sel = document.getElementById('kaldikMonthFilter');
        if (sel && ym) {
            if (!Array.from(sel.options).some(opt => opt.value === ym)) {
                const newOpt = document.createElement('option');
                newOpt.value = ym;
                newOpt.textContent = ym;
                sel.appendChild(newOpt);
            }
            kaldikUserSelectedMonth = true;
            sel.value = ym;
        }
        saveTeacherState();
        closeKaldikModal();
        renderAll();
        showToast('Tanggal penting ditambahkan ke Kalender Pendidikan!');
    }
    function deleteKaldikEvent(id) {
        const idx = kaldikEvents.findIndex(e => e.id === id);
        if (idx !== -1) {
            kaldikEvents.splice(idx, 1);
            saveTeacherState();
            renderAll();
        }
    }
