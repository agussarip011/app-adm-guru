    // =========================================================================
    // 5. STUDENTS MODULE (KELAS 1–6 + BIODATA + IMPOR EXCEL + BARCODE ID)
    // =========================================================================
    function getAttendanceBadge(att) {
        if (att === 'H') return { label: 'HADIR', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
        if (att === 'S') return { label: 'SAKIT', cls: 'bg-amber-100 text-amber-800 border-amber-300' };
        if (att === 'I') return { label: 'IZIN', cls: 'bg-blue-100 text-blue-800 border-blue-300' };
        if (att === 'A') return { label: 'ALFA', cls: 'bg-rose-100 text-rose-800 border-rose-300' };
        return { label: '—', cls: 'bg-slate-100 text-slate-500 border-slate-300' };
    }

    function renderSiswaModule() {
        syncAllClassDropdowns();

        const query = (document.getElementById('searchSiswaInput')?.value || '').trim().toLowerCase();
        const list = (studentsByClass[activeClass] || []).filter(s =>
            !query ||
            s.name.toLowerCase().includes(query) ||
            (s.barcode || '').toLowerCase().includes(query) ||
            (s.nis || '').toLowerCase().includes(query) ||
            (s.nisn || '').toLowerCase().includes(query)
        );

        const tbody = document.getElementById('siswaTableBody');
        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" class="py-8 text-center text-slate-400">Belum ada data siswa di <b>Kelas ${activeClass}</b>. Silakan klik <b>Impor Excel / CSV</b> atau tambah siswa manual.</td></tr>`;
            return;
        }

        tbody.innerHTML = list.map((s, idx) => {
            const finalScore = calcStudentFinalScore(s, activeClass);
            const att = getAttendanceBadge(s.attendance || '-');
            const ttlText = (s.birthPlace || s.birthDate) ? `${s.birthPlace || '-'}, ${s.birthDate || '-'}` : '-';
            const ortuText = (s.motherName || s.fatherName) ? `Ibu: ${s.motherName || '-'} • Ayah: ${s.fatherName || '-'}` : '-';
            const tbBbText = (s.heightCm || s.weightKg) ? `${s.heightCm || '-'} cm / ${s.weightKg || '-'} kg` : '-';
            const gVal = (s.gender || '').toUpperCase();
            const gBadge = gVal === 'L'
                ? '<span class="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 font-black text-[10px]">L</span>'
                : gVal === 'P'
                    ? '<span class="px-2 py-0.5 rounded-full bg-pink-100 text-pink-800 border border-pink-200 font-black text-[10px]">P</span>'
                    : '<span class="text-slate-400 font-bold">—</span>';
            return `
                <tr class="hover:bg-slate-50 transition">
                    <td class="py-2.5 px-3 text-center font-bold text-slate-500">${idx + 1}</td>
                    <td class="py-2.5 px-3">
                        <input type="text" value="${s.name.replace(/"/g, '&quot;')}" onchange="updateStudentName('${activeClass}', '${s.id}', this.value)" class="w-full font-bold text-slate-800 bg-transparent border border-transparent hover:border-slate-300 focus:border-blue-500 focus:bg-white px-1.5 py-0.5 rounded-lg focus:outline-none">
                        <p class="text-[10px] text-slate-500 px-1.5">NIS: <b>${s.nis || '-'}</b> • NISN: <b>${s.nisn || '-'}</b></p>
                    </td>
                    <td class="py-2.5 px-2 text-center">${gBadge}</td>
                    <td class="py-2.5 px-3 text-[11px] text-slate-600">
                        <p class="font-semibold text-slate-700">${ttlText}</p>
                        <p class="text-[10px] text-slate-500">${ortuText}</p>
                    </td>
                    <td class="py-2.5 px-3 text-center text-[11px] font-bold text-slate-700">${tbBbText}</td>
                    <td class="py-2.5 px-3 text-center">
                        <span class="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[10px] block mb-1">Kelas ${activeClass}</span>
                        <span class="font-mono font-black text-[10.5px] px-2 py-0.5 rounded bg-slate-900 text-emerald-400 tracking-wider">${s.barcode}</span>
                    </td>
                    <td class="py-2.5 px-3 text-center">
                        <span class="px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold ${att.cls}">${att.label}</span>
                    </td>
                    <td class="py-2.5 px-3 text-center font-black text-slate-800">${finalScore !== null ? finalScore + '%' : '—'}</td>
                    <td class="py-2.5 px-3 text-center no-print">
                        <div class="inline-flex items-center gap-1">
                            <button onclick="quickPromoteSingleStudent('${activeClass}', '${s.id}')" class="px-2 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-extrabold text-[10.5px] cursor-pointer" title="Naikkan Kelas & Catat ke Buku Klaper">⬆ Naik</button>
                            <button onclick="openEditStudentBioModal('${activeClass}', '${s.id}')" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10.5px] cursor-pointer" title="Edit Biodata & Tanggal Klaper">Edit</button>
                            <button onclick="downloadStudentQrByData('${activeClass}', '${s.barcode}', '${s.name.replace(/'/g, "\\'")}')" class="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10.5px] cursor-pointer" title="Download QR Code Siswa">⬇ QR</button>
                            <button onclick="openKonselingForStudent('${activeClass}', '${s.name.replace(/'/g, "\\'")}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-[10.5px] cursor-pointer">BK</button>
                            <button onclick="deleteStudent('${activeClass}', '${s.id}')" class="p-1 text-slate-400 hover:text-rose-600 cursor-pointer" title="Hapus Siswa">
                                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function createEmptyStudentRecord(cls, barcode, name, bio = {}) {
        const promo = { '1': '', '2': '', '3': '', '4': '', '5': '', '6': '' };
        if (bio.promotionDates && typeof bio.promotionDates === 'object') {
            for (let k = 1; k <= 6; k++) {
                if (bio.promotionDates[String(k)]) promo[String(k)] = String(bio.promotionDates[String(k)]);
            }
        }
        return {
            id: 's-' + Date.now() + '-' + Math.floor(Math.random() * 100000),
            barcode,
            nis: bio.nis || '',
            nisn: bio.nisn || '',
            name,
            gender: bio.gender || '',
            birthPlace: bio.birthPlace || '',
            birthDate: bio.birthDate || '',
            motherName: bio.motherName || '',
            fatherName: bio.fatherName || '',
            heightCm: bio.heightCm || '',
            weightKg: bio.weightKg || '',
            promotionDates: promo,
            attendance: '-',
            scanTime: '-',
            tp1: null,
            tp2: null,
            tp3: null,
            tp4: null,
            praktik: null,
            sts: null,
            sas: null,
            desc: ''
        };
    }

    function generateUniqueBarcode(cls, indexNum) {
        return `K${cls}-${cls}${String(indexNum).padStart(2, '0')}`;
    }

    function handleQuickAddStudent(e) {
        e.preventDefault();
        const cls = String(document.getElementById('quickAddClass').value);
        const gender = document.getElementById('quickAddGender')?.value || '';
        const nameInput = document.getElementById('quickAddName');
        const name = nameInput.value.trim();
        if (!name) return;

        activeClass = cls;
        document.getElementById('globalClassSelect').value = activeClass;
        const nextNum = (studentsByClass[cls]?.length || 0) + 1;
        const barcode = generateUniqueBarcode(cls, nextNum);

        studentsByClass[cls].push(createEmptyStudentRecord(cls, barcode, name, { gender }));

        nameInput.value = '';
        saveTeacherState();
        renderAll();
        showToast(`Siswa "${name}" ditambahkan ke Kelas ${cls} (Status awal: -, Nilai kosong).`);
    }

    function findStudentRecordByClsAndId(cls, id) {
        if (String(cls) === 'LULUS') {
            return (graduatedStudents || []).find(item => item.id === id) || null;
        }
        return (studentsByClass[String(cls)] || []).find(item => item.id === id) || null;
    }

    function openEditStudentBioModal(cls, id) {
        const s = findStudentRecordByClsAndId(cls, id);
        if (!s) return;
        ensureStudentPromotionDates(s);
        const isAlumni = String(cls) === 'LULUS';
        document.getElementById('editBioCls').value = String(cls);
        document.getElementById('editBioId').value = id;
        document.getElementById('editBioName').value = s.name || '';
        document.getElementById('editBioGender').value = (s.gender || '').toUpperCase();
        document.getElementById('editBioNis').value = s.nis || '';
        document.getElementById('editBioNisn').value = s.nisn || '';
        document.getElementById('editBioBirthPlace').value = s.birthPlace || '';
        document.getElementById('editBioBirthDate').value = s.birthDate || '';
        document.getElementById('editBioMother').value = s.motherName || '';
        document.getElementById('editBioFather').value = s.fatherName || '';
        document.getElementById('editBioHeight').value = s.heightCm || '';
        document.getElementById('editBioWeight').value = s.weightKg || '';
        for (let k = 1; k <= 6; k++) {
            const pEl = document.getElementById('editBioPromo' + k);
            if (pEl) pEl.value = s.promotionDates[String(k)] || '';
        }
        const alumniSec = document.getElementById('editBioAlumniSection');
        if (alumniSec) {
            alumniSec.classList.toggle('hidden', !isAlumni);
            if (isAlumni) {
                const gyEl = document.getElementById('editBioGradYear');
                const gdEl = document.getElementById('editBioGradDate');
                if (gyEl) gyEl.value = (typeof getStudentGraduationYear === 'function' ? getStudentGraduationYear(s) : (s.graduatedYear || '2026/2027'));
                if (gdEl) gdEl.value = s.graduatedDate || s.promotionDates['6'] || '';
            }
        }
        document.getElementById('editStudentBioModal').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeEditStudentBioModal() {
        document.getElementById('editStudentBioModal').classList.add('hidden');
    }

    function saveEditStudentBio(e) {
        e.preventDefault();
        const cls = document.getElementById('editBioCls').value;
        const id = document.getElementById('editBioId').value;
        const s = findStudentRecordByClsAndId(cls, id);
        if (!s) return;
        ensureStudentPromotionDates(s);
        s.name = document.getElementById('editBioName').value.trim();
        s.gender = document.getElementById('editBioGender').value;
        s.nis = document.getElementById('editBioNis').value.trim();
        s.nisn = document.getElementById('editBioNisn').value.trim();
        s.birthPlace = document.getElementById('editBioBirthPlace').value.trim();
        s.birthDate = document.getElementById('editBioBirthDate').value.trim();
        s.motherName = document.getElementById('editBioMother').value.trim();
        s.fatherName = document.getElementById('editBioFather').value.trim();
        s.heightCm = document.getElementById('editBioHeight').value.trim();
        s.weightKg = document.getElementById('editBioWeight').value.trim();
        for (let k = 1; k <= 6; k++) {
            const pEl = document.getElementById('editBioPromo' + k);
            if (pEl) s.promotionDates[String(k)] = pEl.value.trim();
        }
        if (String(cls) === 'LULUS') {
            const gyVal = document.getElementById('editBioGradYear')?.value.trim();
            const gdVal = document.getElementById('editBioGradDate')?.value.trim();
            if (gyVal) s.graduatedYear = gyVal;
            if (gdVal) s.graduatedDate = gdVal;
        }
        saveTeacherState();
        closeEditStudentBioModal();
        renderAll();
        showToast(`Biodata & data Buku Klaper "${s.name}" berhasil diperbarui.`);
    }

    function normalizeGenderVal(val) {
        const v = String(val || '').trim().toUpperCase();
        if (!v) return '';
        if (v === 'L' || v.startsWith('LAKI') || v === 'PRIA' || v === 'MALE' || v === 'LK') return 'L';
        if (v === 'P' || v.startsWith('PEREMPUAN') || v === 'WANITA' || v === 'FEMALE' || v === 'PR') return 'P';
        return v.slice(0, 1);
    }

    function downloadStudentImportTemplate() {
        const rows = [
            ['No', 'Nama', 'Jenis Kelamin (L/P)', 'NIS', 'NISN', 'Tempat Lahir', 'Tanggal Lahir', 'Nama Orang Tua (Ibu)', 'Nama Orang Tua (Ayah)', 'Tinggi Badan (cm)', 'Berat Badan (kg)'],
            [1, 'Adelia Putri Ramadhani', 'P', '2026001', '0181234501', 'Nusantara', '12/03/2018', 'Siti Rahayu', 'Budi Santoso', 122, 24],
            [2, 'Ahmad Farhan Alfarizi', 'L', '2026002', '0181234502', 'Nusantara', '05/06/2018', 'Rina Wati', 'Heri Kurniawan', 124, 25]
        ];
        exportAoAToExcel('Template_Impor_Data_Siswa_SI-GURU.xlsx', 'Template Siswa', rows, [6, 28, 18, 12, 15, 16, 15, 22, 22, 18, 18]);
        showToast('Template Excel Data Siswa (lengkap L/P) berhasil diunduh!');
    }

    function exportStudentsExcel() {
        const list = studentsByClass[activeClass] || [];
        const rows = [
            [`DATABASE BIODATA SISWA KELAS ${activeClass} — ${teacherProfile.schoolName.toUpperCase()}`],
            [`Tahun Ajaran: ${teacherProfile.academicYear}`, '', `Wali/Guru: ${teacherProfile.teacherName}`],
            [],
            ['No', 'Kode QR', 'Nama', 'Jenis Kelamin (L/P)', 'NIS', 'NISN', 'Tempat Lahir', 'Tanggal Lahir', 'Nama Orang Tua (Ibu)', 'Nama Orang Tua (Ayah)', 'Tinggi Badan (cm)', 'Berat Badan (kg)', 'Status Absen']
        ];
        list.forEach((s, i) => {
            rows.push([
                i + 1,
                s.barcode || '',
                s.name || '',
                s.gender || '-',
                s.nis || '',
                s.nisn || '',
                s.birthPlace || '',
                s.birthDate || '',
                s.motherName || '',
                s.fatherName || '',
                s.heightCm ? Number(s.heightCm) || s.heightCm : '',
                s.weightKg ? Number(s.weightKg) || s.weightKg : '',
                s.attendance || '-'
            ]);
        });
        exportAoAToExcel(`Data_Biodata_Siswa_Kelas_${activeClass}.xlsx`, `Siswa Kelas ${activeClass}`, rows, [6, 12, 28, 18, 12, 15, 16, 14, 22, 22, 16, 16, 14]);
        showToast(`Data Biodata Siswa Kelas ${activeClass} (.xlsx) berhasil diunduh!`);
    }

    function openImportExcelStudentModal() {
        parsedExcelImportRows = [];
        document.getElementById('impExcelClassSelect').value = activeClass;
        document.getElementById('impExcelFileInput').value = '';
        document.getElementById('impExcelPreviewBox').classList.add('hidden');
        document.getElementById('btnConfirmImportExcel').disabled = true;
        document.getElementById('importExcelStudentModal').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeImportExcelStudentModal() {
        document.getElementById('importExcelStudentModal').classList.add('hidden');
    }

    function formatExcelDateCell(val) {
        if (val === null || val === undefined || val === '') return '';
        if (typeof val === 'number' && typeof XLSX !== 'undefined' && XLSX.SSF && XLSX.SSF.parse_date_code) {
            const d = XLSX.SSF.parse_date_code(val);
            if (d && d.y && d.m && d.d) {
                return `${String(d.d).padStart(2, '0')}/${String(d.m).padStart(2, '0')}/${d.y}`;
            }
        }
        return String(val).trim();
    }

    function handleImportExcelFileSelect(event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            try {
                let rawRows = [];
                if (typeof XLSX !== 'undefined') {
                    const data = new Uint8Array(ev.target.result);
                    const wb = XLSX.read(data, { type: 'array' });
                    const firstSheet = wb.Sheets[wb.SheetNames[0]];
                    rawRows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
                } else {
                    const text = new TextDecoder('utf-8').decode(ev.target.result);
                    const lines = text.split(/\r?\n/).filter(Boolean);
                    if (lines.length >= 2) {
                        const headers = lines[0].split(',').map(h => h.replace(/^"|"$/g, '').trim());
                        rawRows = lines.slice(1).map(l => {
                            const vals = l.split(',').map(v => v.replace(/^"|"$/g, '').trim());
                            const obj = {};
                            headers.forEach((h, idx) => { obj[h] = vals[idx] || ''; });
                            return obj;
                        });
                    }
                }

                const pickField = (row, patterns) => {
                    const keys = Object.keys(row);
                    const norm = k => k.toLowerCase().replace(/[^a-z0-9]/g, '');
                    for (const pat of patterns) {
                        const exact = keys.find(k => norm(k) === pat);
                        if (exact && String(row[exact]).trim() !== '') return row[exact];
                    }
                    for (const pat of patterns) {
                        const found = keys.find(k => norm(k).includes(pat));
                        if (found && String(row[found]).trim() !== '') return row[found];
                    }
                    return '';
                };

                parsedExcelImportRows = rawRows.map(r => {
                    const name = String(pickField(r, ['namasiswa', 'namalengkap', 'nama'])).trim();
                    const gender = normalizeGenderVal(pickField(r, ['jeniskelaminlp', 'jeniskelamin', 'jk', 'kelamin', 'lp', 'gender']));
                    const nis = String(pickField(r, ['nis'])).trim();
                    const nisn = String(pickField(r, ['nisn'])).trim();
                    const birthPlace = String(pickField(r, ['tempatlahir', 'tmp'])).trim();
                    const birthDate = formatExcelDateCell(pickField(r, ['tanggallahir', 'tgllahir']));
                    const motherName = String(pickField(r, ['namaorangtuaibu', 'namaibu', 'ibu'])).trim();
                    const fatherName = String(pickField(r, ['namaorangtuaayah', 'namaayah', 'ayah', 'bapak'])).trim();
                    const heightCm = String(pickField(r, ['tinggibadancm', 'tinggibadan', 'tinggi', 'tb'])).trim();
                    const weightKg = String(pickField(r, ['beratbadankg', 'beratbadan', 'berat', 'bb'])).trim();
                    return { name, gender, nis, nisn, birthPlace, birthDate, motherName, fatherName, heightCm, weightKg };
                }).filter(item => item.name.length > 0);

                const previewBox = document.getElementById('impExcelPreviewBox');
                const previewBody = document.getElementById('impExcelPreviewBody');
                const summary = document.getElementById('impExcelPreviewSummary');
                const btn = document.getElementById('btnConfirmImportExcel');

                if (parsedExcelImportRows.length === 0) {
                    previewBox.classList.remove('hidden');
                    summary.textContent = 'Tidak ditemukan kolom "Nama" pada file Excel. Pastikan menggunakan template yang tersedia.';
                    previewBody.innerHTML = '';
                    btn.disabled = true;
                    return;
                }

                summary.textContent = `✓ Berhasil membaca ${parsedExcelImportRows.length} data siswa dari file "${file.name}". Pratinjau:`;
                previewBody.innerHTML = parsedExcelImportRows.map((s, idx) => `
                    <tr>
                        <td class="p-2 text-center">${idx + 1}</td>
                        <td class="p-2 font-bold">${s.name}</td>
                        <td class="p-2 text-center font-bold">${s.gender || '-'}</td>
                        <td class="p-2">${s.nis || '-'}</td>
                        <td class="p-2">${s.nisn || '-'}</td>
                        <td class="p-2">${s.birthPlace || '-'}, ${s.birthDate || '-'}</td>
                        <td class="p-2">${s.motherName || '-'}</td>
                        <td class="p-2">${s.fatherName || '-'}</td>
                        <td class="p-2 text-center">${s.heightCm || '-'}</td>
                        <td class="p-2 text-center">${s.weightKg || '-'}</td>
                    </tr>
                `).join('');
                previewBox.classList.remove('hidden');
                btn.disabled = false;
            } catch (err) {
                showToast('Gagal membaca file Excel/CSV. Pastikan format file valid.');
            }
        };
        reader.readAsArrayBuffer(file);
    }

    function confirmImportExcelStudents() {
        if (!parsedExcelImportRows.length) return;
        const cls = String(document.getElementById('impExcelClassSelect').value);
        if (!isClassAllowed(cls)) {
            showToast(`Akses dibatasi: Akun Anda hanya mengajar Kelas ${activeClass}.`);
            return;
        }
        const mode = document.getElementById('impExcelModeSelect').value;
        if (mode === 'replace') studentsByClass[cls] = [];

        const startIdx = studentsByClass[cls].length;
        parsedExcelImportRows.forEach((row, i) => {
            const code = generateUniqueBarcode(cls, startIdx + i + 1);
            studentsByClass[cls].push(createEmptyStudentRecord(cls, code, row.name, row));
        });

        activeClass = cls;
        if (teacherProfile) teacherProfile._studentsCustomized = true;
        saveTeacherState(true);
        closeImportExcelStudentModal();
        renderAll();
        showToast(`${parsedExcelImportRows.length} data siswa dari Excel berhasil diimpor ke Kelas ${cls} & disimpan permanen!`);
    }
