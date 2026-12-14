    // =========================================================================
    // 8. JURNAL HARIAN & BIMBINGAN KONSELING SISWA
    // =========================================================================
    function renderJurnalModule() {
        const container = document.getElementById('jurnalListContainer');
        if (jurnalGuru.length === 0) {
            container.innerHTML = `<div class="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-xl">Belum ada catatan jurnal harian mengajar.</div>`;
            return;
        }
        container.innerHTML = jurnalGuru.map((j, idx) => `
            <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <span class="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-extrabold">${j.kelas}</span>
                        <span class="text-xs font-bold text-slate-600">${j.date} • ${j.jam}</span>
                        <span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">${j.absen}</span>
                    </div>
                    <button onclick="deleteJurnalGuru(${idx})" class="no-print text-slate-400 hover:text-rose-600 p-1 cursor-pointer">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                </div>
                <p class="text-xs font-extrabold text-slate-900">${j.materi}</p>
                <p class="text-xs text-slate-600 leading-relaxed bg-white p-2.5 rounded-lg border border-slate-200">${j.refleksi}</p>
            </div>
        `).join('');
    }

    function openJurnalModal() {
        document.getElementById('jurDate').value = new Date().toISOString().slice(0, 10);
        document.getElementById('jurClass').value = `Kelas ${activeClass}`;
        document.getElementById('jurMapel').value = teacherProfile.shortSubject;
        document.getElementById('jurMateri').value = '';
        document.getElementById('jurRefleksi').value = '';
        document.getElementById('jurnalModal').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }
    function closeJurnalModal() {
        document.getElementById('jurnalModal').classList.add('hidden');
    }
    function generateJurnalRefleksiWithAI() {
        const kelas = document.getElementById('jurClass').value;
        const mapel = document.getElementById('jurMapel').value;
        const materi = document.getElementById('jurMateri').value.trim() || `Materi Pokok ${mapel} ${kelas}`;
        document.getElementById('jurMateri').value = materi;
        document.getElementById('jurRefleksi').value = `Presensi kelas berjalan sangat cepat melalui Scan Barcode. Pembelajaran ${mapel} di ${kelas} pada materi "${materi}" berlangsung aktif dan menyenangkan. Tindak lanjut: penguatan individual bagi siswa yang masih memerlukan bimbingan.`;
        showToast('Refleksi jurnal harian berhasil disusun oleh AI!');
    }
    function saveJurnalMengajar(e) {
        e.preventDefault();
        jurnalGuru.unshift({
            id: 'jg-' + Date.now(),
            date: document.getElementById('jurDate').value,
            kelas: document.getElementById('jurClass').value,
            jam: document.getElementById('jurJam').value.trim(),
            mapel: document.getElementById('jurMapel').value.trim(),
            absen: document.getElementById('jurAbsen').value.trim(),
            materi: document.getElementById('jurMateri').value.trim(),
            refleksi: document.getElementById('jurRefleksi').value.trim()
        });
        saveTeacherState();
        closeJurnalModal();
        renderAll();
        showToast('Jurnal harian mengajar berhasil disimpan!');
    }
    function deleteJurnalGuru(idx) {
        jurnalGuru.splice(idx, 1);
        saveTeacherState();
        renderAll();
    }

    function renderKonselingModule() {
        const container = document.getElementById('konselingListContainer');
        if (konselingSiswa.length === 0) {
            container.innerHTML = `<div class="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-xl">Belum ada catatan konseling siswa.</div>`;
            return;
        }
        container.innerHTML = konselingSiswa.map((k, idx) => `
            <div class="p-3.5 rounded-xl border border-rose-200 bg-rose-50/30 space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <span class="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-extrabold">Kelas ${k.kelas}</span>
                        <span class="text-xs font-extrabold text-slate-900">${k.studentName}</span>
                        <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">${k.category}</span>
                    </div>
                    <button onclick="deleteKonseling(${idx})" class="no-print text-slate-400 hover:text-rose-600 p-1 cursor-pointer">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                </div>
                <p class="text-xs text-slate-700"><b>Masalah:</b> ${k.problem}</p>
                <p class="text-xs text-emerald-900 bg-white p-2.5 rounded-lg border border-emerald-200"><b>Solusi & Pembimbingan:</b> ${k.action}</p>
            </div>
        `).join('');
    }

    function openKonselingModal() {
        document.getElementById('konDate').value = new Date().toISOString().slice(0, 10);
        document.getElementById('konClass').value = activeClass;
        populateKonselingStudentDropdown();
        document.getElementById('konProblem').value = '';
        document.getElementById('konAction').value = '';
        document.getElementById('konselingModal').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }
    function openKonselingForStudent(cls, studentName) {
        activeClass = String(cls);
        switchTab('jurnal');
        openKonselingModal();
        document.getElementById('konClass').value = String(cls);
        populateKonselingStudentDropdown(studentName);
    }
    function closeKonselingModal() {
        document.getElementById('konselingModal').classList.add('hidden');
    }
    function populateKonselingStudentDropdown(selectedName = '') {
        const cls = String(document.getElementById('konClass').value);
        const list = studentsByClass[cls] || [];
        const select = document.getElementById('konStudentSelect');
        select.innerHTML = list.length
            ? list.map(s => `<option value="${s.name.replace(/"/g, '&quot;')}">${s.name}</option>`).join('')
            : `<option value="Siswa Kelas ${cls}">Siswa Kelas ${cls}</option>`;
        if (selectedName) select.value = selectedName;
    }
    function generateKonselingSolutionWithAI() {
        const studentName = document.getElementById('konStudentSelect').value || 'Siswa';
        const category = document.getElementById('konCategory').value;
        const problem = document.getElementById('konProblem').value.trim() || `Siswa mengalami kendala terkait ${category} saat kegiatan pembelajaran di kelas.`;
        document.getElementById('konProblem').value = problem;
        document.getElementById('konAction').value = `Pendekatan Segitiga Restitusi: Mengajak ${studentName} berdialog secara empatik, memvalidasi kebutuhannya, serta menyepakati keyakinan kelas dan komitmen sikap positif pada pertemuan berikutnya.`;
        showToast('Solusi konseling ramah anak berhasil dibuat oleh AI!');
    }
    function saveKonselingSiswa(e) {
        e.preventDefault();
        konselingSiswa.unshift({
            id: 'kon-' + Date.now(),
            date: document.getElementById('konDate').value,
            kelas: document.getElementById('konClass').value,
            studentName: document.getElementById('konStudentSelect').value,
            category: document.getElementById('konCategory').value,
            status: document.getElementById('konStatus').value,
            problem: document.getElementById('konProblem').value.trim(),
            action: document.getElementById('konAction').value.trim()
        });
        saveTeacherState();
        closeKonselingModal();
        renderAll();
        showToast('Catatan konseling siswa berhasil disimpan!');
    }
    function deleteKonseling(idx) {
        konselingSiswa.splice(idx, 1);
        saveTeacherState();
        renderAll();
    }
