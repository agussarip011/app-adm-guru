    // =========================================================================
    // 10. KURIKULUM MERDEKA AI STUDIO — DEEP LEARNING (RUMUS 8-3-3-4)
    // =========================================================================
    let isEditingDocPreview = false;

    const EIGHT_DIMENSIONS_MASTER = [
        { code: '1', name: '1. Keimanan dan Ketakwaan terhadap Tuhan YME' },
        { code: '2', name: '2. Kewargaan' },
        { code: '3', name: '3. Penalaran Kritis' },
        { code: '4', name: '4. Kreativitas' },
        { code: '5', name: '5. Kolaborasi' },
        { code: '6', name: '6. Kemandirian' },
        { code: '7', name: '7. Kesehatan' },
        { code: '8', name: '8. Komunikasi' }
    ];

    function syncMaClassToCp(val) {
        const cpSel = document.getElementById('cpFaseSelect');
        if (!cpSel) return;
        if (val.includes('Fase A')) cpSel.value = 'Fase A (Kelas 1–2)';
        else if (val.includes('Fase B')) cpSel.value = 'Fase B (Kelas 3–4)';
        else if (val.includes('Fase C')) cpSel.value = 'Fase C (Kelas 5–6)';
        loadDefaultCpTemplate();
    }

    function suggestSmartTopicForGuru() {
        const subj = (document.getElementById('maSubjectInput')?.value || teacherProfile.shortSubject || 'PJOK').toUpperCase();
        const clsText = document.getElementById('maClassSelect')?.value || 'SD / Kelas 4 / Fase B';
        const topicEl = document.getElementById('maTopicInput');
        const ctxEl = document.getElementById('maContextInput');

        const topicBank = {
            PJOK: [
                { t: 'Kombinasi Gerak Dasar Lokomotor, Non-Lokomotor, dan Manipulatif dalam Permainan Bola Kasti Modifikasi', c: 'Pemanfaatan halaman sekolah dan bola modifikasi aman untuk melatih koordinasi gerak, kebugaran, dan sportivitas tim' },
                { t: 'Aktivitas Kebugaran Jasmani: Latihan Daya Tahan Jantung-Paru, Kekuatan, dan Kelincahan melalui Pos Sirkuit Gembira', c: 'Kaitkan pentingnya kebugaran tubuh dengan kebiasaan sarapan sehat dan aktif bergerak di sekolah' },
                { t: 'Variasi dan Kombinasi Pola Gerak Dasar dalam Permainan Invasi (Sepak Bola Mini / Bola Tangan)', c: 'Membangun kerja sama tim yang adil (fair play) dan komunikasi efektif saat bermain di lapangan sekolah' },
                { t: 'Rangkaian Gerak Dominan Senam Lantai (Bertumpu, Bergantung, Keseimbangan, Berpindah/Lokomotor, Tolakan, Putaran, Mendarat)', c: 'Keberanian, keselamatan diri (safety), dan saling menjaga teman saat berlatih menggunakan matras' }
            ],
            MATEMATIKA: [
                { t: 'Pecahan Senilai, Desimal, dan Penerapannya dalam Pembagian Benda Sehari-hari', c: 'Membagi makanan tradisional/kue di kantin sekolah secara adil menggunakan konsep pecahan' },
                { t: 'Pengukuran Luas dan Keliling Bangun Datar pada Area Taman dan Kelas Sekolah', c: 'Mengukur langsung ubin lantai kelas dan petak taman sekolah menggunakan meteran/penggaris' },
                { t: 'Pengolahan Data dan Penyajian Diagram Batang dari Survei Minat Siswa', c: 'Mendata jajanan sehat favorit atau olahraga kegemaran teman sekelas lalu menyajikannya dalam grafik' }
            ],
            IPAS: [
                { t: 'Perubahan Wujud Zat dan Siklus Air bagi Keberlangsungan Hidup di Lingkungan Sekitar', c: 'Pengamatan langsung proses penguapan, embun pagi, serta upaya penghematan air bersih di sekolah' },
                { t: 'Ekosistem, Rantai Makanan, dan Keseimbangan Lingkungan Lokal', c: 'Observasi taman/kebun sekolah untuk memetakan hubungan makhluk hidup dan pengelolaan sampah organik' }
            ],
            DEFAULT: [
                { t: 'Eksplorasi Konsep, Pemecahan Masalah Kontekstual, dan Proyek Kolaboratif Siswa', c: 'Mengaitkan materi pelajaran dengan permasalahan nyata yang ditemui siswa di lingkungan sekolah dan rumah' }
            ]
        };

        let list = topicBank.DEFAULT;
        if (subj.includes('PJOK') || subj.includes('OLAHRAGA')) list = topicBank.PJOK;
        else if (subj.includes('MATEMATIKA')) list = topicBank.MATEMATIKA;
        else if (subj.includes('IPAS') || subj.includes('IPA')) list = topicBank.IPAS;

        const pick = list[Math.floor(Math.random() * list.length)];
        if (topicEl) topicEl.value = pick.t;
        if (ctxEl) ctxEl.value = pick.c;
        showToast(`Ide topik kontekstual untuk ${clsText} berhasil dimuat!`);
    }

    function loadDefaultCpTemplate() {
        const fase = document.getElementById('cpFaseSelect')?.value || 'Fase B (Kelas 3–4)';
        const rawEl = document.getElementById('cpRawTextInput');
        if (rawEl) rawEl.value = cpDefaultTemplates[fase] || cpDefaultTemplates['Fase B (Kelas 3–4)'];
    }

    function renderKurikulumModule() {
        const rawEl = document.getElementById('cpRawTextInput');
        if (rawEl && !rawEl.value.trim()) loadDefaultCpTemplate();
        const subjEl = document.getElementById('maSubjectInput');
        if (subjEl && !subjEl.dataset.initialized) {
            subjEl.value = teacherProfile.shortSubject || 'PJOK';
            subjEl.dataset.initialized = '1';
        }
        document.getElementById('modulArchiveCount').textContent = savedDocuments.length;

        const badgeEl = document.getElementById('maAiEngineStatusBadge');
        if (badgeEl) {
            const gModel = teacherProfile.geminiModel || 'gemini-4-hydrogen';
            badgeEl.textContent = teacherProfile.geminiApiKey
                ? `⚡ Cloud Google Gemini (${gModel}) + 8-3-3-4 Aktif`
                : `🧠 Gemini-Engine (${gModel} Ready) • 8-3-3-4 Aktif`;
        }
        if (typeof syncGeminiConfigUI === 'function') syncGeminiConfigUI();

        document.getElementById('savedModulesPills').innerHTML = savedDocuments.map((doc, idx) => {
            const isAct = doc.id === activeDocId;
            return `
                <div class="inline-flex items-center rounded-xl border ${isAct ? 'border-slate-900 bg-slate-900 text-white shadow-xs' : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'} overflow-hidden text-xs font-bold transition">
                    <button onclick="selectSavedDocument('${doc.id}')" class="px-3 py-1.5 cursor-pointer">${doc.title.slice(0, 52)}</button>
                    ${savedDocuments.length > 1 ? `<button onclick="deleteSavedDocument('${doc.id}')" class="px-2 py-1.5 opacity-70 hover:opacity-100 hover:bg-rose-600 hover:text-white cursor-pointer" title="Hapus Dokumen">×</button>` : ''}
                </div>
            `;
        }).join('');

        const activeDoc = savedDocuments.find(d => d.id === activeDocId) || savedDocuments[0];
        if (!activeDoc) return;
        const previewEl = document.getElementById('activeDocumentPreview');
        previewEl.innerHTML = activeDoc.contentHtml;
        if (typeof buildSchoolKopHtml === 'function') {
            const existingSlot = previewEl.querySelector('.school-kop-surat-slot');
            if (existingSlot) {
                existingSlot.innerHTML = buildSchoolKopHtml(false);
            } else {
                const slot = document.createElement('div');
                slot.className = 'school-kop-surat-slot no-print mb-4';
                slot.innerHTML = buildSchoolKopHtml(false);
                previewEl.prepend(slot);
            }
        }
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function selectSavedDocument(id) {
        activeDocId = id;
        isEditingDocPreview = false;
        const previewEl = document.getElementById('activeDocumentPreview');
        if (previewEl) previewEl.removeAttribute('contenteditable');
        renderKurikulumModule();
    }

    function deleteSavedDocument(id) {
        if (savedDocuments.length <= 1) return;
        const idx = savedDocuments.findIndex(d => d.id === id);
        if (idx !== -1) {
            savedDocuments.splice(idx, 1);
            activeDocId = savedDocuments[0].id;
            saveTeacherState();
            renderKurikulumModule();
            showToast('Dokumen dihapus dari arsip.');
        }
    }

    function toggleEditDocumentPreview() {
        const previewEl = document.getElementById('activeDocumentPreview');
        const btn = document.getElementById('btnToggleEditDoc');
        if (!previewEl) return;

        isEditingDocPreview = !isEditingDocPreview;
        if (isEditingDocPreview) {
            previewEl.setAttribute('contenteditable', 'true');
            previewEl.classList.add('ring-4', 'ring-amber-300', 'bg-amber-50/10');
            previewEl.focus();
            if (btn) btn.innerHTML = `<i data-lucide="save" class="w-3.5 h-3.5"></i> <span>Simpan Hasil Edit Modul</span>`;
            showToast('Mode Edit Aktif: Silakan klik bagian teks/tabel mana saja di bawah untuk mengedit langsung!');
        } else {
            previewEl.removeAttribute('contenteditable');
            previewEl.classList.remove('ring-4', 'ring-amber-300', 'bg-amber-50/10');
            const activeDoc = savedDocuments.find(d => d.id === activeDocId) || savedDocuments[0];
            if (activeDoc) {
                activeDoc.contentHtml = previewEl.innerHTML;
                saveTeacherState();
            }
            if (btn) btn.innerHTML = `<i data-lucide="file-pen-line" class="w-3.5 h-3.5"></i> <span>Edit Langsung Isi Modul</span>`;
            showToast('Perubahan isi Modul Ajar berhasil disimpan!');
        }
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function createWordExactSizedImageDataUrl(dataUrl, targetW, targetH) {
        return new Promise(resolve => {
            if (!dataUrl || !String(dataUrl).startsWith('data:image')) {
                resolve(dataUrl || '');
                return;
            }
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement('canvas');
                canvas.width = targetW;
                canvas.height = targetH;
                const ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, targetW, targetH);
                const scale = Math.min(targetW / (img.width || targetW), targetH / (img.height || targetH));
                const drawW = Math.round((img.width || targetW) * scale);
                const drawH = Math.round((img.height || targetH) * scale);
                const dx = Math.round((targetW - drawW) / 2);
                const dy = Math.round((targetH - drawH) / 2);
                ctx.drawImage(img, dx, dy, drawW, drawH);
                resolve(canvas.toDataURL('image/png'));
            };
            img.onerror = () => resolve(dataUrl);
            img.src = dataUrl;
        });
    }

    async function prepareBodyHtmlForWordA4(rawHtml) {
        const container = document.createElement('div');
        container.innerHTML = rawHtml;

        const imgs = Array.from(container.querySelectorAll('img'));
        for (const im of imgs) {
            const src = im.getAttribute('src') || '';
            if (!src.startsWith('data:image')) continue;
            const isKopLogo = im.classList.contains('kop-logo-img') || /Logo Kiri|Logo Kanan/i.test(im.getAttribute('alt') || '');
            const isSig = /TTD/i.test(im.getAttribute('alt') || '');
            if (isKopLogo) {
                const resized = await createWordExactSizedImageDataUrl(src, 74, 82);
                im.setAttribute('src', resized);
                im.setAttribute('width', '74');
                im.setAttribute('height', '82');
                im.setAttribute('style', 'width:55.5pt; height:61.5pt; display:block; margin:0 auto;');
            } else if (isSig) {
                const resized = await createWordExactSizedImageDataUrl(src, 110, 52);
                im.setAttribute('src', resized);
                im.setAttribute('width', '110');
                im.setAttribute('height', '52');
                im.setAttribute('style', 'width:82.5pt; height:39pt; display:block; margin:0 auto;');
            }
        }

        // Tandai tabel konten biasa (selain tabel kop surat) agar memiliki border rapi di Word
        container.querySelectorAll('table').forEach(tbl => {
            if (!tbl.classList.contains('kop-surat-table')) {
                tbl.classList.add('word-content-table');
            }
        });

        return container.innerHTML;
    }

    function buildWordA4DocumentHtml(titleText, preparedBodyHtml) {
        return `<html xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${titleText}</title>
<!--[if gte mso 9]>
<xml>
    <w:WordDocument>
        <w:View>Print</w:View>
        <w:Zoom>100</w:Zoom>
        <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
</xml>
<![endif]-->
<style>
    @page WordSection1 {
        size: 21.0cm 29.7cm;
        mso-page-orientation: portrait;
        margin: 1.5cm 1.8cm 1.5cm 1.8cm;
        mso-header-margin: 1.0cm;
        mso-footer-margin: 1.0cm;
    }
    div.WordSection1 {
        page: WordSection1;
    }
    body {
        font-family: 'Times New Roman', 'Calibri', serif;
        font-size: 11pt;
        color: #0f172a;
        line-height: 1.4;
        margin: 0;
        padding: 0;
    }
    h1, h2, h3, h4 {
        color: #0f172a;
        margin-top: 8pt;
        margin-bottom: 4pt;
    }
    table.word-content-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 6pt;
        margin-bottom: 10pt;
    }
    table.word-content-table th,
    table.word-content-table td {
        border: 1pt solid #334155;
        padding: 5pt 7pt;
        vertical-align: top;
        text-align: left;
        font-size: 10.5pt;
    }
    table.word-content-table th {
        background-color: #f1f5f9;
        font-weight: bold;
    }
    table.kop-surat-table {
        width: 100%;
        border-collapse: collapse;
        border: none !important;
        mso-table-lspace: 0pt;
        mso-table-rspace: 0pt;
        margin-bottom: 10pt;
    }
    table.kop-surat-table td.kop-cell {
        border: none !important;
        mso-border-alt: none !important;
        border-bottom: 2.25pt solid #000000 !important;
        mso-border-bottom-alt: solid #000000 2.25pt !important;
        padding: 2pt 4pt 6pt 4pt;
        vertical-align: middle;
    }
    ul, ol {
        margin-top: 3pt;
        margin-bottom: 5pt;
    }
</style>
</head>
<body>
<div class="WordSection1">
${preparedBodyHtml}
</div>
</body>
</html>`;
    }

    async function exportActiveDocToWord() {
        const activeDoc = savedDocuments.find(d => d.id === activeDocId) || savedDocuments[0];
        if (!activeDoc) return;

        const tmpDiv = document.createElement('div');
        tmpDiv.innerHTML = activeDoc.contentHtml;
        tmpDiv.querySelectorAll('.school-kop-surat-slot').forEach(el => el.remove());
        const kopWord = typeof buildSchoolKopHtml === 'function' ? buildSchoolKopHtml(true) : '';
        const combinedHtml = `${kopWord}${tmpDiv.innerHTML}`;
        const preparedBody = await prepareBodyHtmlForWordA4(combinedHtml);
        const wordHtml = buildWordA4DocumentHtml(activeDoc.title, preparedBody);

        const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${activeDoc.title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 65)}.doc`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast('Dokumen berhasil diunduh dalam format Microsoft Word (.doc) ukuran kertas A4 & Kop Surat rapi!');
    }

    function buildStudentReadinessDiagnostic(kelasNumberStr, topic, subject) {
        const clsKey = String(kelasNumberStr || activeClass || '4');
        const list = studentsByClass[clsKey] || [];
        const kktp = Number(teacherProfile.kktp) || 75;

        if (list.length === 0) {
            return {
                mahirText: `Sebagian peserta didik (sekitar 30%) telah memahami konsep dasar <b>${topic}</b> secara mandiri dan siap diberikan tantangan pengayaan/variasi kompleks.`,
                berkembangText: `Mayoritas peserta didik (sekitar 55%) memahami konsep dasar <b>${topic}</b> namun masih membutuhkan panduan bertahap dan contoh demonstrasi pada koordinasi/penerapan.`,
                bimbinganText: `Sebagian kecil peserta didik (sekitar 15%) belum menguasai konsep prasyarat pada <b>${topic}</b> dan membutuhkan pendampingan intensif (<i>scaffolding</i>) serta tutor sebaya.`
            };
        }

        const withScore = list.map(s => ({ name: s.name, score: calcStudentFinalScore(s) }));
        const mahir = withScore.filter(s => s.score >= 88);
        const berkembang = withScore.filter(s => s.score >= kktp && s.score < 88);
        const bimbingan = withScore.filter(s => s.score < kktp);

        const sampleNames = (arr) => arr.slice(0, 3).map(x => x.name).join(', ') + (arr.length > 3 ? ', dkk.' : '');

        return {
            mahirText: `<b>${mahir.length} dari ${list.length} siswa</b> ${mahir.length ? `(${sampleNames(mahir)})` : ''} sudah menguasai konsep dan keterampilan dasar <b>${topic}</b> secara mandiri serta siap menjadi penggerak/tutor sebaya dalam kelompok.`,
            berkembangText: `<b>${berkembang.length} dari ${list.length} siswa</b> ${berkembang.length ? `(${sampleNames(berkembang)})` : ''} telah memahami sebagian konsep dasar <b>${topic}</b> namun masih membutuhkan panduan <i>scaffolding</i> pada tahap kombinasi dan pemecahan masalah.`,
            bimbinganText: bimbingan.length > 0
                ? `<b>${bimbingan.length} dari ${list.length} siswa</b> (${sampleNames(bimbingan)}) masih memerlukan penguatan konsep prasyarat dan pendampingan bertahap secara individual/kelompok kecil.`
                : `Seluruh siswa Kelas ${clsKey} telah melampaui batas minimal, namun <b>1–2 siswa</b> tetap disiapkan pendampingan diferensiasi proses (<i>scaffolding</i> alat/instruksi bertahap) jika mengalami kendala saat praktik.`
        };
    }

    function buildDeepLearningModulAjarHtml(params) {
        const {
            teacherName, teacherNip, schoolName, principalName, principalNip, academicYear,
            subject, jenjangKelasFase, kelasNum, topic, contextReal, duration, model,
            selectedDimCodes, customNote, cpText, kktp, aiCustomSynthesis
        } = params;

        const readiness = buildStudentReadinessDiagnostic(kelasNum, topic, subject);
        const isPjok = subject.toUpperCase().includes('PJOK') || subject.toUpperCase().includes('OLAHRAGA') || subject.toUpperCase().includes('JASMANI');

        // Build Compact 8 Dimensi Profil Lulusan (4 Cols x 2 Rows + Selected Indicators Only)
        const dimIndicators = {
            '1': `Berdoa serta mensyukuri karunia kesehatan tubuh dan ciptaan Tuhan YME dalam mempelajari <b>${topic}</b>.`,
            '2': `Mematuhi aturan bersama (<i>fair play</i>) dan menghargai keberagaman kemampuan teman.`,
            '3': `Menganalisis prosedur dan mencari solusi logis atas tantangan pada <b>${topic}</b>.`,
            '4': `Menghasilkan variasi strategi/karya yang efektif dan aman dalam tugas kelompok.`,
            '5': `Bekerja sama secara aktif, berbagi peran adil, dan saling mendukung anggota tim.`,
            '6': `Bertanggung jawab atas proses belajar dan berinisiatif mengatasi kesulitan.`,
            '7': `Menjaga keselamatan diri & teman (<i>safety</i>) serta menerapkan pola hidup aktif dan sehat.`,
            '8': `Menyampaikan gagasan, umpan balik, dan refleksi diri secara santun dan efektif.`
        };

        const renderCompactDimCell = (d) => {
            const checked = selectedDimCodes.includes(d.code);
            return `
                <td class="border border-slate-300 py-1 px-2 text-[10.5px] ${checked ? 'bg-emerald-50/80 font-bold text-slate-900' : 'text-slate-500'}">
                    <span class="font-mono ${checked ? 'text-emerald-700 font-black' : 'text-slate-400'}">${checked ? '☑' : '☐'}</span>
                    <span>${d.name}</span>
                </td>
            `;
        };

        const dimCompactGridRows = `
            <tr>${EIGHT_DIMENSIONS_MASTER.slice(0, 4).map(renderCompactDimCell).join('')}</tr>
            <tr>${EIGHT_DIMENSIONS_MASTER.slice(4, 8).map(renderCompactDimCell).join('')}</tr>
        `;

        const selectedDimIndicatorItems = EIGHT_DIMENSIONS_MASTER
            .filter(d => selectedDimCodes.includes(d.code))
            .map(d => `<span class="inline-block mr-3">• <b>${d.name.replace(/^\d+\.\s*/, '')}:</b> ${dimIndicators[d.code]}</span>`)
            .join(' ');

        const selectedDimNames = EIGHT_DIMENSIONS_MASTER
            .filter(d => selectedDimCodes.includes(d.code))
            .map(d => d.name.replace(/^\d+\.\s*/, ''))
            .join(', ') || 'Penalaran Kritis, Kolaborasi, Kemandirian, dan Kesehatan';

        const lintasDisiplinHtml = isPjok
            ? `
                <li><b>IPAS (Sains & Kesehatan):</b> Memahami kerja organ pernapasan, denyut jantung, keseimbangan gaya gerak tubuh, dan nutrisi pemulihan energi.</li>
                <li><b>Matematika:</b> Menghitung skor permainan, mengukur jarak/waktu tempuh, frekuensi latihan, serta membaca tabel capaian kelompok.</li>
                <li><b>Bahasa Indonesia & Pendidikan Pancasila:</b> Keterampilan komunikasi efektif saat diskusi strategi kelompok serta penerapan nilai sportivitas, kejujuran, dan gotong royong.</li>
            `
            : `
                <li><b>Bahasa Indonesia:</b> Keterampilan menyusun laporan hasil observasi, menyajikan argumen secara runtut, dan mempresentasikan kesimpulan kelompok.</li>
                <li><b>Matematika & Informatika:</b> Pengolahan data pengamatan secara sistematis, pengukuran akurat, dan penyajian informasi berbasis tabel/grafik.</li>
                <li><b>Pendidikan Pancasila:</b> Musyawarah mufakat dalam kerja kelompok, menghargai pendapat teman, dan kepedulian terhadap lingkungan sekolah.</li>
            `;

        const saranaAlat = isPjok
            ? `Peluit, Stopwatch, Kun/Kerucut Pembatas (<i>Cones</i>), Bola/Alat Modifikasi ramah anak sesuai materi (${topic}), Matras/Penanda Pos, Kartu Kasus/Tantangan, dan LKPD Kelompok.`
            : `Proyektor/Papan Tulis Interaktif, Laptop, Alat Peraga Kontekstual (${topic}), Kartu Studi Kasus, dan Lembar Kerja Peserta Didik (LKPD).`;

        const todayFormatted = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

        return `
            <div class="space-y-6 text-slate-800 leading-relaxed">
                <div class="school-kop-surat-slot no-print">${typeof buildSchoolKopHtml === 'function' ? buildSchoolKopHtml(false) : ''}</div>
                <!-- HEADER JUDUL UTAMA MODUL AJAR DEEP LEARNING -->
                <div class="text-center border-b-4 border-double border-slate-900 pb-4 space-y-1">
                    <p class="text-[11px] font-black uppercase tracking-widest text-emerald-700">DOKUMEN PERANGKAT AJAR KURIKULUM MERDEKA • RUMUS 8-3-3-4</p>
                    <h1 class="text-lg sm:text-xl font-black uppercase text-slate-900">MODUL AJAR KURIKULUM MERDEKA</h1>
                    <h2 class="text-sm sm:text-base font-extrabold uppercase text-indigo-800">PENDEKATAN PEMBELAJARAN MENDALAM (<i>DEEP LEARNING</i>)</h2>
                    <p class="text-xs font-bold text-slate-600 pt-1">${schoolName} • Tahun Ajaran ${academicYear}</p>
                </div>

                <!-- KOTAK PANDUAN STRUKTUR RUMUS 8-3-3-4 -->
                <div class="p-3.5 rounded-xl bg-slate-50 border-l-4 border-indigo-600 text-[11px] space-y-1">
                    <p class="font-extrabold text-indigo-950">Kerangka Pembelajaran Mendalam (Rumus 8-3-3-4) yang Diterapkan pada Modul Ini:</p>
                    <ul class="list-disc pl-5 space-y-0.5 text-slate-700">
                        <li><b>8 Dimensi Profil Lulusan (Fokus Modul Ini):</b> ${selectedDimNames}.</li>
                        <li><b>3 Prinsip Pembelajaran:</b> Berkesadaran (<i>Mindful Learning</i>), Bermakna (<i>Meaningful Learning</i>), dan Menggembirakan (<i>Joyful Learning</i>).</li>
                        <li><b>3 Pengalaman Belajar:</b> Memahami (<i>Understanding</i>), Mengaplikasi (<i>Applying</i>), dan Merefleksi (<i>Reflecting</i>).</li>
                        <li><b>4 Kerangka Pembelajaran:</b> Praktik Pedagogis (${model}), Lingkungan Pembelajaran, Pemanfaatan Teknologi Digital, dan Kemitraan Pembelajaran.</li>
                    </ul>
                </div>

                <!-- ========================================================= -->
                <!-- BAGIAN I: IDENTIFIKASI (INFORMASI UMUM)                   -->
                <!-- ========================================================= -->
                <div class="space-y-3">
                    <h3 class="text-sm font-black uppercase tracking-wider bg-[#0b1536] text-white px-3.5 py-2 rounded-lg">BAGIAN I: IDENTIFIKASI (INFORMASI UMUM)</h3>

                    <h4 class="font-extrabold text-slate-900">A. Identitas Modul</h4>
                    <table class="w-full text-xs border-collapse border border-slate-300">
                        <tbody>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50 w-1/3">Nama Penyusun</td>
                                <td class="border border-slate-300 p-2 font-semibold">${teacherName} (NIP. ${teacherNip})</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Satuan Pendidikan</td>
                                <td class="border border-slate-300 p-2 font-semibold">${schoolName}</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Tahun Ajaran</td>
                                <td class="border border-slate-300 p-2">${academicYear}</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Mata Pelajaran</td>
                                <td class="border border-slate-300 p-2 font-bold text-blue-900">${subject}</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Jenjang / Kelas / Fase</td>
                                <td class="border border-slate-300 p-2 font-bold">${jenjangKelasFase}</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Topik / Materi Pokok</td>
                                <td class="border border-slate-300 p-2 font-extrabold text-emerald-900">${topic}</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Alokasi Waktu</td>
                                <td class="border border-slate-300 p-2">${duration}</td>
                            </tr>
                        </tbody>
                    </table>

                    <h4 class="font-extrabold text-slate-900 pt-1">B. Identifikasi Kesiapan Peserta Didik (Hasil Asesmen Awal Kelas ${kelasNum})</h4>
                    <div class="p-3.5 rounded-xl border border-slate-300 bg-white space-y-1.5">
                        <p class="text-[11px] italic text-slate-500">Pemetaan kesiapan belajar berdasarkan data diagnostik & rekam capaian peserta didik Kelas ${kelasNum}:</p>
                        <ul class="list-disc pl-5 space-y-1">
                            <li><b>Kelompok Mahir / Siap:</b> ${readiness.mahirText}</li>
                            <li><b>Kelompok Berkembang:</b> ${readiness.berkembangText}</li>
                            <li><b>Kelompok Perlu Bimbingan:</b> ${readiness.bimbinganText}</li>
                        </ul>
                    </div>

                    <h4 class="font-extrabold text-slate-900 pt-1">C. Dimensi Profil Lulusan (8 Dimensi — Ringkas &amp; Hemat Kertas)</h4>
                    <table class="w-full text-[11px] border-collapse border border-slate-300">
                        <tbody>
                            ${dimCompactGridRows}
                            <tr>
                                <td colspan="4" class="border border-slate-300 py-1.5 px-2.5 bg-slate-50 text-[10.5px] leading-snug">
                                    <b>Indikator Fokus Dimensi Terpilih:</b> ${selectedDimIndicatorItems}
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <h4 class="font-extrabold text-slate-900 pt-1">D. Sarana, Prasarana, dan Sumber Belajar</h4>
                    <ul class="list-disc pl-5 space-y-1">
                        <li><b>Media & Alat:</b> ${saranaAlat}</li>
                        <li><b>Sumber Belajar Utama:</b> Buku Panduan Guru & Buku Siswa Kurikulum Merdeka (${subject} ${jenjangKelasFase}), Lingkungan Nyata (${contextReal}).</li>
                        <li><b>Sumber Belajar Pendukung:</b> Peragaan langsung/video pembelajaran kontekstual, poster infografis tahapan materi, serta kartu umpan balik teman sebaya.</li>
                    </ul>
                </div>

                <!-- ========================================================= -->
                <!-- BAGIAN II: DESAIN DAN KERANGKA PEMBELAJARAN               -->
                <!-- ========================================================= -->
                <div class="space-y-3 pt-2">
                    <h3 class="text-sm font-black uppercase tracking-wider bg-[#0b1536] text-white px-3.5 py-2 rounded-lg">BAGIAN II: DESAIN DAN KERANGKA PEMBELAJARAN</h3>

                    <h4 class="font-extrabold text-slate-900">A. Capaian dan Tujuan Pembelajaran</h4>
                    <table class="w-full text-xs border-collapse border border-slate-300">
                        <thead class="bg-slate-100">
                            <tr>
                                <th class="border border-slate-300 p-2 w-1/4">Komponen</th>
                                <th class="border border-slate-300 p-2">Uraian</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Capaian Pembelajaran (CP)</td>
                                <td class="border border-slate-300 p-2">${cpText}</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Tujuan Pembelajaran (TP)<br><span class="text-[10px] font-semibold text-indigo-700">(3 Level Pengalaman Belajar)</span></td>
                                <td class="border border-slate-300 p-2 space-y-1.5">
                                    <p><b>1. Tujuan 1 — Level Memahami (<i>Understanding</i>):</b> Peserta didik mampu mengidentifikasi, menjelaskan konsep esensial, dan menganalisis prosedur yang benar pada materi <b>${topic}</b> beserta manfaatnya bagi kehidupan sehari-hari.</p>
                                    <p><b>2. Tujuan 2 — Level Mengaplikasi (<i>Applying</i>):</b> Peserta didik mampu mempraktikkan, memodifikasi, dan memecahkan tantangan kontekstual terkait <b>${topic}</b> secara kolaboratif, aman, dan bertanggung jawab.</p>
                                    <p><b>3. Tujuan 3 — Level Merefleksi (<i>Reflecting</i>):</b> Peserta didik mampu mengevaluasi proses belajar dan kinerjanya sendiri (metakognisi), mengelola emosi saat berkolaborasi, serta menyimpulkan tindakan nyata yang akan diterapkan.</p>
                                </td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Indikator Ketercapaian Tujuan Pembelajaran (IKTP)</td>
                                <td class="border border-slate-300 p-2 space-y-1">
                                    <p><b>1.1</b> Menjelaskan tahapan kunci dan prinsip keberhasilan pada <b>${topic}</b> dengan bahasa sendiri secara tepat.</p>
                                    <p><b>2.1</b> Mendemonstrasikan/menerapkan keterampilan dan solusi pada tantangan LKPD <b>${topic}</b> sesuai kriteria ketuntasan (KKTP ≥ ${kktp}).</p>
                                    <p><b>3.1</b> Menyusun refleksi diri atas strategi yang berhasil, kendala yang dihadapi, serta komitmen perbaikan diri.</p>
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <h4 class="font-extrabold text-slate-900 pt-1">B. Konteks dan Pemahaman Bermakna</h4>
                    <ul class="list-disc pl-5 space-y-1">
                        <li><b>Topik Kontekstual:</b> ${contextReal} dalam pembelajaran <b>${topic}</b>.</li>
                        <li><b>Pemahaman Bermakna:</b> Peserta didik menyadari bahwa penguasaan <b>${topic}</b> bukan sekadar menghafal prosedur di sekolah, melainkan membangun kebiasaan berpikir kritis, menjaga kesehatan/keselamatan, serta bekerja sama memecahkan masalah nyata dalam kehidupan sehari-hari.</li>
                        <li><b>Pertanyaan Pemantik:</b>
                            <ol class="list-decimal pl-5 mt-1 space-y-0.5">
                                <li><i>"Mengapa cara kita melakukan/memahami <b>${topic}</b> dengan teknik dan strategi yang tepat sangat memengaruhi keberhasilan tim kita?"</i></li>
                                <li><i>"Apa yang akan terjadi jika dalam kegiatan atau permainan ini kita bergerak sendiri-sendiri tanpa strategi dan tanpa memperhatikan keselamatan teman?"</i></li>
                                <li><i>"Bagaimana keterampilan dari <b>${topic}</b> ini dapat kalian gunakan saat bermain atau beraktivitas di lingkungan rumah?"</i></li>
                            </ol>
                        </li>
                    </ul>

                    <h4 class="font-extrabold text-slate-900 pt-1">C. Lintas Disiplin Ilmu</h4>
                    <ul class="list-disc pl-5 space-y-1">
                        ${lintasDisiplinHtml}
                    </ul>

                    <h4 class="font-extrabold text-slate-900 pt-1">D. Kerangka Pembelajaran Mendalam (4 Unsur Utama)</h4>
                    <table class="w-full text-xs border-collapse border border-slate-300">
                        <thead class="bg-slate-100">
                            <tr>
                                <th class="border border-slate-300 p-2 w-1/3">Unsur Kerangka Pembelajaran</th>
                                <th class="border border-slate-300 p-2">Rancangan Implementasi</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">1. Praktik Pedagogis<br><span class="text-[10px] font-normal text-slate-500">(Model, strategi, dan metode pembelajaran)</span></td>
                                <td class="border border-slate-300 p-2">
                                    <b>Model:</b> <i>${model}</i> terintegrasi Pembelajaran Berdiferensiasi (Konten, Proses, Produk).<br>
                                    <b>Metode:</b> Observasi kontekstual, diskusi kelompok pemecahan masalah, latihan berjenjang berbasis pos/tantangan, tutor sebaya, dan refleksi metakognitif.${customNote ? `<br><b>Penyesuaian Khusus Guru:</b> ${customNote}` : ''}
                                </td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">2. Lingkungan Pembelajaran<br><span class="text-[10px] font-normal text-slate-500">(Ruang fisik, budaya belajar, iklim psikologis)</span></td>
                                <td class="border border-slate-300 p-2">
                                    <b>Fisik:</b> Pengaturan ruang kelas/lapangan sekolah yang aman, inklusif, dan terbagi menjadi pos eksplorasi sesuai tingkat kesiapan siswa.<br>
                                    <b>Non-Fisik (Psikologis):</b> Menciptakan ruang aman (<i>psychological safety</i>) untuk mencoba tanpa takut salah, budaya saling menyemangati, dan kesepakatan kelas yang menghargai setiap proses belajar.
                                </td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">3. Pemanfaatan Teknologi Digital<br><span class="text-[10px] font-normal text-slate-500">(Integrasi teknologi untuk memperdalam pemahaman)</span></td>
                                <td class="border border-slate-300 p-2">
                                    Presensi cepat berbasis <b>Scan QR Code Siswa (SI-GURU AI)</b> di awal jam pelajaran, tayangan visual/demonstrasi interaktif konsep <b>${topic}</b>, serta dokumentasi portofolio unjuk kerja kelompok.
                                </td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">4. Kemitraan Pembelajaran<br><span class="text-[10px] font-normal text-slate-500">(Kolaborasi dengan pihak di luar guru mapel)</span></td>
                                <td class="border border-slate-300 p-2">
                                    Kolaborasi bersama Wali Kelas dalam pemantauan perkembangan karakter siswa, pelibatan teman sebaya sebagai <i>peer-coach</i>, serta komunikasi dengan orang tua untuk mendukung pembiasaan positif di rumah.
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- ========================================================= -->
                <!-- BAGIAN III: PENGALAMAN BELAJAR (KEGIATAN PEMBELAJARAN)    -->
                <!-- ========================================================= -->
                <div class="space-y-3 pt-2">
                    <h3 class="text-sm font-black uppercase tracking-wider bg-[#0b1536] text-white px-3.5 py-2 rounded-lg">BAGIAN III: PENGALAMAN BELAJAR (KEGIATAN PEMBELAJARAN)</h3>
                    <p class="text-xs font-bold text-slate-700">Alokasi Waktu: ${duration}</p>

                    ${aiCustomSynthesis ? `
                        <div class="p-3.5 rounded-xl bg-purple-50 border border-purple-200 space-y-1">
                            <p class="font-extrabold text-purple-950 text-xs">✨ Pengayaan Kontekstual dari Gemini AI:</p>
                            <div class="text-xs text-slate-700 whitespace-pre-line">${aiCustomSynthesis}</div>
                        </div>
                    ` : ''}

                    <h4 class="font-extrabold text-slate-900">1. Kegiatan Awal / Pendahuluan (10–15 Menit)</h4>
                    <table class="w-full text-xs border-collapse border border-slate-300">
                        <thead class="bg-slate-100">
                            <tr>
                                <th class="border border-slate-300 p-2 w-1/4">Tahapan Aktivitas</th>
                                <th class="border border-slate-300 p-2">Deskripsi Kegiatan Pembelajaran</th>
                                <th class="border border-slate-300 p-2 w-36 text-center">Prinsip Deep Learning</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Orientasi & Kesadaran Penuh (<i>Mindfulness</i>)</td>
                                <td class="border border-slate-300 p-2">
                                    1. Guru membuka kelas dengan salam hangat, doa bersama, dan melaksanakan presensi cepat menggunakan <b>Scan QR Code Siswa</b> serta memeriksa kesiapan fisik peserta didik.<br>
                                    2. <b>Jeda Berkesadaran (<i>Mindful Breathing / Teknik STOP</i>):</b> Guru mengajak peserta didik berhenti sejenak, menarik napas dalam-dalam dengan tenang, dan melakukan <i>check-in</i> perasaan hari ini agar fokus dan hadir utuh (<i>present</i>) dalam pembelajaran.
                                </td>
                                <td class="border border-slate-300 p-2 text-center font-extrabold text-indigo-800 bg-indigo-50/40">Berkesadaran<br>(<i>Mindful</i>)</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Apersepsi & Koneksi</td>
                                <td class="border border-slate-300 p-2">
                                    3. Guru mengaitkan pengalaman peserta didik dengan topik <b>${topic}</b> melalui fenomena nyata di sekolah: <i>"${contextReal}"</i>.<br>
                                    4. Guru mengajukan pertanyaan pemantik untuk menggugah rasa ingin tahu dan menghubungkan materi dengan manfaat nyata bagi diri mereka.
                                </td>
                                <td class="border border-slate-300 p-2 text-center font-extrabold text-emerald-800 bg-emerald-50/40">Bermakna<br>(<i>Meaningful</i>)</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Motivasi & Tujuan</td>
                                <td class="border border-slate-300 p-2">
                                    5. Guru memandu <i>ice breaking</i> / permainan pemanasan dinamis yang relevan dengan topik <b>${topic}</b> untuk membangun antusiasme dan kegembiraan.<br>
                                    6. Guru menyampaikan Tujuan Pembelajaran (Memahami, Mengaplikasi, Merefleksi) dan tantangan seru yang akan dipecahkan bersama hari ini.
                                </td>
                                <td class="border border-slate-300 p-2 text-center font-extrabold text-amber-800 bg-amber-50/40">Menggembirakan<br>(<i>Joyful</i>)</td>
                            </tr>
                        </tbody>
                    </table>

                    <h4 class="font-extrabold text-slate-900 pt-1">2. Kegiatan Inti (45–50 Menit)</h4>
                    <table class="w-full text-xs border-collapse border border-slate-300">
                        <thead class="bg-slate-100">
                            <tr>
                                <th class="border border-slate-300 p-2 w-1/4">Tahap Pengalaman Belajar</th>
                                <th class="border border-slate-300 p-2">Rincian Aktivitas Guru dan Peserta Didik</th>
                                <th class="border border-slate-300 p-2 w-36 text-center">Prinsip Deep Learning</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">
                                    TAHAP 1: MEMAHAMI (<i>Understanding</i>)<br><br>
                                    <span class="text-[10px] font-normal text-slate-600">Membangun kesadaran terhadap pengetahuan esensial, aplikatif, serta nilai dan karakter.</span>
                                </td>
                                <td class="border border-slate-300 p-2 space-y-2">
                                    <p><b>a. Pengetahuan Esensial (<i>Foundational Knowledge</i>):</b><br>
                                    • Peserta didik mengamati peragaan/visualisasi dan kartu analisis konsep tentang <b>${topic}</b>.<br>
                                    • Guru memfasilitasi tanya jawab eksploratif mengenai prinsip kunci keberhasilan gerakan/konsep. <i>(Diferensiasi Proses: Guru memberikan panduan bertahap/scaffolding lebih dekat bagi Kelompok Perlu Bimbingan, sementara Kelompok Mahir menganalisis faktor kesalahan umum).</i></p>
                                    <p><b>b. Pengetahuan Aplikatif (<i>Applied Knowledge</i>):</b><br>
                                    • Peserta didik secara berpasangan mencoba dan menghubungkan konsep dasar <b>${topic}</b> dengan situasi nyata (${contextReal}).</p>
                                    <p><b>c. Pengetahuan Nilai dan Karakter (<i>Humanistic Knowledge</i>):</b><br>
                                    • Peserta didik mendiskusikan mengapa kejujuran, keselamatan, kerja sama, dan menghargai teman yang sedang berproses sangat penting dalam mempelajari <b>${topic}</b>.</p>
                                </td>
                                <td class="border border-slate-300 p-2 text-center font-extrabold text-indigo-800 bg-indigo-50/40">
                                    Berkesadaran (<i>Mindful</i>)<br>&amp;<br>Bermakna (<i>Meaningful</i>)
                                </td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">
                                    TAHAP 2: MENGAPLIKASI (<i>Applying / Extending Knowledge</i>)<br><br>
                                    <span class="text-[10px] font-normal text-slate-600">Pendalaman pengetahuan melalui pemecahan masalah nyata, kolaborasi, dan penciptaan karya/solusi.</span>
                                </td>
                                <td class="border border-slate-300 p-2 space-y-1.5">
                                    <p><b>Pendalaman Pengetahuan Kontekstual (${model}):</b></p>
                                    <p>1. Peserta didik dibagi ke dalam kelompok kolaboratif heterogen untuk menyelesaikan tantangan kontekstual pada <b>LKPD</b>: <i>"Merancang strategi dan mempraktikkan solusi terbaik pada tantangan ${topic} secara efektif, kompak, dan aman"</i>.</p>
                                    <p>2. Peserta didik melakukan eksplorasi di pos latihan/kerja kelompok, mencoba variasi strategi, saling memberi umpan balik dengan tutor sebaya, dan menyempurnakan unjuk kerja kelompoknya.</p>
                                    <p>3. Guru berkeliling sebagai fasilitator dan memberikan pertanyaan pemicu (<i>scaffolding</i>) tanpa langsung memberi jawaban instan: <i>"Mengapa kelompokmu memilih strategi ini? Bagaimana cara mengatur posisi/peran agar semua anggota tim terlibat aktif?"</i></p>
                                    <p>4. <b>Galeri Belajar / Unjuk Kerja Interaktif:</b> Setiap kelompok menampilkan hasil rancangan strategi/praktik terbaiknya di depan kelas/lapangan dalam suasana yang meriah, suportif, dan saling mengapresiasi.</p>
                                </td>
                                <td class="border border-slate-300 p-2 text-center font-extrabold text-emerald-800 bg-emerald-50/40">
                                    Bermakna (<i>Meaningful</i>)<br>&amp;<br>Menggembirakan (<i>Joyful</i>)
                                </td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">
                                    TAHAP 3: MEREFLEKSI (<i>Reflecting / Self-Regulation</i>)<br><br>
                                    <span class="text-[10px] font-normal text-slate-600">Mengevaluasi proses berpikir (metakognisi) dan meregulasi diri serta emosi.</span>
                                </td>
                                <td class="border border-slate-300 p-2 space-y-1.5">
                                    <p><b>Regulasi Diri &amp; Metakognisi:</b></p>
                                    <p>1. Peserta didik bersama guru melakukan evaluasi atas unjuk kerja dan meluruskan miskonsepsi yang ditemukan selama kegiatan.</p>
                                    <p>2. Peserta didik mengisi <b>Jurnal Refleksi Mandiri</b> (pada LKPD) untuk melatih kesadaran metakognitif:</p>
                                    <ul class="list-disc pl-5 space-y-0.5 italic">
                                        <li>Apa hal baru dari materi <b>${topic}</b> yang mengubah cara pandangku hari ini?</li>
                                        <li>Strategi apa yang paling membantuku saat mengalami kesulitan tadi?</li>
                                        <li>Bagaimana caraku mengelola rasa gugup/bingung saat bekerja sama dalam kelompok?</li>
                                        <li>Satu kebiasaan baik apa yang akan aku terapkan di sekolah/rumah mulai besok?</li>
                                    </ul>
                                </td>
                                <td class="border border-slate-300 p-2 text-center font-extrabold text-purple-800 bg-purple-50/40">
                                    Berkesadaran (<i>Mindful</i>)<br>&amp;<br>Bermakna (<i>Meaningful</i>)
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <h4 class="font-extrabold text-slate-900 pt-1">3. Kegiatan Penutup (10 Menit)</h4>
                    <table class="w-full text-xs border-collapse border border-slate-300">
                        <thead class="bg-slate-100">
                            <tr>
                                <th class="border border-slate-300 p-2 w-1/4">Tahapan Aktivitas</th>
                                <th class="border border-slate-300 p-2">Deskripsi Kegiatan Pembelajaran</th>
                                <th class="border border-slate-300 p-2 w-36 text-center">Prinsip Deep Learning</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Kesimpulan &amp; Penguatan</td>
                                <td class="border border-slate-300 p-2">
                                    1. Peserta didik (dipandu guru) melakukan pendinginan/penenangan dan menyimpulkan intisari pembelajaran <b>${topic}</b>.<br>
                                    2. Guru melakukan cek pemahaman cepat (<i>Exit Ticket</i>) untuk memotret ketercapaian Tujuan Pembelajaran hari ini.
                                </td>
                                <td class="border border-slate-300 p-2 text-center font-extrabold text-emerald-800 bg-emerald-50/40">Bermakna<br>(<i>Meaningful</i>)</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">Apresiasi &amp; Tindak Lanjut</td>
                                <td class="border border-slate-300 p-2">
                                    3. Guru memberikan apresiasi tulus atas usaha, sportivitas, dan kolaborasi seluruh kelompok hari ini.<br>
                                    4. Guru menyampaikan gambaran materi pertemuan berikutnya, merapikan alat bersama-sama, dan menutup kelas dengan doa penuh syukur.
                                </td>
                                <td class="border border-slate-300 p-2 text-center font-extrabold text-amber-800 bg-amber-50/40">Menggembirakan<br>(<i>Joyful</i>)</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- ========================================================= -->
                <!-- BAGIAN IV: ASESMEN DAN TINDAK LANJUT                      -->
                <!-- ========================================================= -->
                <div class="space-y-3 pt-2">
                    <h3 class="text-sm font-black uppercase tracking-wider bg-[#0b1536] text-white px-3.5 py-2 rounded-lg">BAGIAN IV: ASESMEN DAN TINDAK LANJUT</h3>

                    <h4 class="font-extrabold text-slate-900">A. Rancangan Asesmen Komprehensif</h4>
                    <table class="w-full text-xs border-collapse border border-slate-300">
                        <thead class="bg-slate-100">
                            <tr>
                                <th class="border border-slate-300 p-2">Jenis Asesmen</th>
                                <th class="border border-slate-300 p-2">Fungsi Asesmen</th>
                                <th class="border border-slate-300 p-2">Teknik &amp; Instrumen</th>
                                <th class="border border-slate-300 p-2">Waktu Pelaksanaan</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">1. Asesmen Awal (Diagnostik)</td>
                                <td class="border border-slate-300 p-2"><i>Assessment for Learning</i> (Memetakan kesiapan awal peserta didik)</td>
                                <td class="border border-slate-300 p-2"><b>Teknik:</b> Tanya jawab pemantik &amp; uji gerak/konsep awal<br><b>Instrumen:</b> Lembar pemetaan kesiapan belajar</td>
                                <td class="border border-slate-300 p-2">Awal pembelajaran</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">2. Asesmen Formatif</td>
                                <td class="border border-slate-300 p-2"><i>Assessment as &amp; for Learning</i> (Memantau perkembangan proses, kolaborasi, dan refleksi diri)</td>
                                <td class="border border-slate-300 p-2"><b>Teknik:</b> Observasi proses, Penilaian antarteman (<i>Peer Assessment</i>), LKPD &amp; Jurnal Refleksi<br><b>Instrumen:</b> Rubrik proses Deep Learning</td>
                                <td class="border border-slate-300 p-2">Selama Kegiatan Inti &amp; Penutup</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">3. Asesmen Sumatif</td>
                                <td class="border border-slate-300 p-2"><i>Assessment of Learning</i> (Mengukur ketercapaian Tujuan Pembelajaran terhadap KKTP ≥ ${kktp})</td>
                                <td class="border border-slate-300 p-2"><b>Teknik:</b> Unjuk Kerja Praktik / Produk Kelompok &amp; Tes Kontekstual<br><b>Instrumen:</b> Rubrik penilaian unjuk kerja &amp; soal studi kasus</td>
                                <td class="border border-slate-300 p-2">Akhir lingkup materi / pertemuan</td>
                            </tr>
                        </tbody>
                    </table>

                    <h4 class="font-extrabold text-slate-900 pt-1">B. Rubrik Penilaian Pembelajaran Mendalam (<i>Deep Learning Rubric</i>)</h4>
                    <table class="w-full text-xs border-collapse border border-slate-300">
                        <thead class="bg-slate-100">
                            <tr>
                                <th class="border border-slate-300 p-2 w-1/5">Kriteria / Aspek</th>
                                <th class="border border-slate-300 p-2 w-1/5">Baru Berkembang (1)<br><span class="text-[10px] font-normal">(Nilai &lt; ${kktp})</span></th>
                                <th class="border border-slate-300 p-2 w-1/5">Layak (2)<br><span class="text-[10px] font-normal">(Nilai ${kktp}–79)</span></th>
                                <th class="border border-slate-300 p-2 w-1/5">Cakap (3)<br><span class="text-[10px] font-normal">(Nilai 80–89)</span></th>
                                <th class="border border-slate-300 p-2 w-1/5">Mahir (4)<br><span class="text-[10px] font-normal">(Nilai 90–100)</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">1. Pemahaman Konsep<br>(<i>Memahami</i>)</td>
                                <td class="border border-slate-300 p-2">Belum mampu menjelaskan prosedur dasar <b>${topic}</b> dan masih bergantung penuh pada bimbingan guru.</td>
                                <td class="border border-slate-300 p-2">Mampu menjelaskan konsep dasar <b>${topic}</b> namun belum dapat mengaitkannya dengan konteks nyata.</td>
                                <td class="border border-slate-300 p-2">Mampu menjelaskan konsep dan prosedur <b>${topic}</b> secara tepat serta mengaitkannya dengan contoh nyata.</td>
                                <td class="border border-slate-300 p-2">Mampu menjelaskan konsep secara mendalam, menganalisis faktor keberhasilan, serta mengaitkannya dengan nilai kehidupan.</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">2. Penerapan &amp; Unjuk Kerja<br>(<i>Mengaplikasi</i>)</td>
                                <td class="border border-slate-300 p-2">Unjuk kerja/solusi pada tantangan <b>${topic}</b> belum sesuai prosedur dan kurang memperhatikan keselamatan.</td>
                                <td class="border border-slate-300 p-2">Mampu mempraktikkan prosedur dasar secara sederhana namun koordinasi/strategi belum konsisten.</td>
                                <td class="border border-slate-300 p-2">Mampu mempraktikkan dan menerapkan strategi pada tantangan <b>${topic}</b> dengan tepat, efektif, dan aman.</td>
                                <td class="border border-slate-300 p-2">Sangat terampil, luwes memodifikasi strategi secara efektif dan inovatif, serta membantu keberhasilan tim.</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">3. Metakognisi &amp; Regulasi Diri<br>(<i>Merefleksi</i>)</td>
                                <td class="border border-slate-300 p-2">Belum mampu mengidentifikasi kesulitan belajar maupun hal yang telah dipahami.</td>
                                <td class="border border-slate-300 p-2">Mampu menyebutkan apa yang dipelajari namun belum mengenali strategi perbaikannya.</td>
                                <td class="border border-slate-300 p-2">Mampu mengevaluasi proses belajarnya, mengenali kendala, dan menemukan cara mengatasinya.</td>
                                <td class="border border-slate-300 p-2">Melakukan refleksi mendalam atas cara berpikirnya, mengelola emosi dengan matang, dan menyusun tindak lanjut nyata.</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-bold bg-slate-50">4. Dimensi Profil Lulusan:<br><span class="text-indigo-800">${selectedDimNames}</span></td>
                                <td class="border border-slate-300 p-2">Pasif dalam kegiatan kelompok dan belum menunjukkan inisiatif maupun kerja sama.</td>
                                <td class="border border-slate-300 p-2">Berkontribusi jika diingatkan guru namun belum konsisten bekerja sama dalam tim.</td>
                                <td class="border border-slate-300 p-2">Aktif berkolaborasi, mandiri, sportif, menghargai teman, dan menyelesaikan peran dengan baik.</td>
                                <td class="border border-slate-300 p-2">Menjadi teladan dan penggerak positif bagi kelompok, komunikatif, empatik, serta membantu teman yang kesulitan.</td>
                            </tr>
                        </tbody>
                    </table>

                    <h4 class="font-extrabold text-slate-900 pt-1">C. Program Tindak Lanjut (Remedial dan Pengayaan)</h4>
                    <ul class="list-disc pl-5 space-y-1">
                        <li><b>Program Remedial:</b> Bagi peserta didik pada tahap <i>"Baru Berkembang"</i> (nilai &lt; ${kktp}), diberikan pendampingan kelompok kecil (<i>scaffolding</i>) dengan penyederhanaan tahapan gerak/konsep pada <b>${topic}</b> serta didampingi tutor sebaya hingga mencapai ketuntasan.</li>
                        <li><b>Program Pengayaan:</b> Bagi peserta didik yang telah mencapai tahap <i>"Cakap"</i> dan <i>"Mahir"</i> lebih cepat, diberikan tantangan variasi skenario yang lebih kompleks (HOTS) serta diberi kepercayaan menjadi <i>peer-coach</i> (tutor sebaya) bagi rekan kelompoknya.</li>
                    </ul>

                    <h4 class="font-extrabold text-slate-900 pt-1">D. Refleksi Pendidik (Guru)</h4>
                    <ol class="list-decimal pl-5 space-y-0.5">
                        <li>Apakah kegiatan pembelajaran hari ini sudah berhasil menghadirkan suasana yang <b>Berkesadaran (<i>Mindful</i>)</b>, <b>Bermakna (<i>Meaningful</i>)</b>, dan <b>Menggembirakan (<i>Joyful</i>)</b>?</li>
                        <li>Bagian mana dari tahapan <b>Memahami, Mengaplikasi, dan Merefleksi</b> pada materi <b>${topic}</b> yang paling menantang bagi peserta didik? Mengapa?</li>
                        <li>Apakah seluruh peserta didik (baik Kelompok Mahir, Berkembang, maupun Perlu Bimbingan) telah terfasilitasi sesuai kebutuhannya?</li>
                        <li>Perbaikan strategi apa yang akan saya lakukan pada pertemuan berikutnya?</li>
                    </ol>
                </div>

                <!-- ========================================================= -->
                <!-- BAGIAN V: LAMPIRAN LENGKAP                                -->
                <!-- ========================================================= -->
                <div class="space-y-4 pt-2">
                    <h3 class="text-sm font-black uppercase tracking-wider bg-[#0b1536] text-white px-3.5 py-2 rounded-lg">BAGIAN V: LAMPIRAN (LKPD, BAHAN BACAAN, GLOSARIUM &amp; DAFTAR PUSTAKA)</h3>

                    <!-- LAMPIRAN 1: LKPD -->
                    <div class="p-4 rounded-2xl border-2 border-slate-300 bg-slate-50/60 space-y-3">
                        <div class="border-b border-slate-300 pb-2 flex items-center justify-between">
                            <div>
                                <p class="text-[10px] font-black uppercase text-indigo-700">LAMPIRAN 1 • LEMBAR KERJA PESERTA DIDIK (LKPD DEEP LEARNING)</p>
                                <h4 class="text-sm font-extrabold text-slate-900">LKPD Eksplorasi &amp; Pemecahan Masalah: ${topic}</h4>
                            </div>
                            <span class="px-2.5 py-1 rounded bg-white border border-slate-300 font-bold text-[11px]">${jenjangKelasFase}</span>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-slate-200 text-xs">
                            <p><b>Nama Kelompok:</b> ........................................................</p>
                            <p><b>Kelas / Tanggal:</b> Kelas ${kelasNum} / .................................</p>
                            <p class="sm:col-span-2"><b>Anggota &amp; Peran:</b> 1. Ketua/Koordinator: ................. 2. Pencatat/Pengamat: ................. 3. Peraga/Penyaji: .................</p>
                        </div>
                        <div class="space-y-2 text-xs">
                            <p><b>Tujuan Kegiatan LKPD:</b> Melalui pengamatan, diskusi, dan unjuk kerja kelompok, kalian mampu memahami konsep, menerapkan strategi terbaik pada <b>${topic}</b>, serta merefleksikan pengalaman belajar bersama.</p>
                            <div class="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                                <p class="font-extrabold text-indigo-900">Tahap 1 — Ayo Amati &amp; Pahami (<i>Memahami / Understanding</i>):</p>
                                <p>1. Amatilah demonstrasi/kasus tentang <b>${topic}</b> pada konteks <i>${contextReal}</i>. Tuliskan 2 kunci utama agar teknik/prosedur tersebut berhasil dilakukan dengan benar dan aman!</p>
                                <p class="text-slate-400">Jawaban Kelompok: ....................................................................................................................................................</p>
                                <p>2. Mengapa sikap saling menghargai dan komunikasi yang baik sangat dibutuhkan saat mempraktikkan materi ini?</p>
                                <p class="text-slate-400">Jawaban Kelompok: ....................................................................................................................................................</p>
                            </div>
                            <div class="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                                <p class="font-extrabold text-emerald-900">Tahap 2 — Ayo Pecahkan &amp; Berkarya (<i>Mengaplikasi / Applying</i>):</p>
                                <p><b>Tantangan Kelompok:</b> Rancanglah sebuah variasi latihan/strategi kelompok pada <b>${topic}</b> agar seluruh anggota kelompokmu (tanpa terkecuali) berhasil melewati tantangan pos dengan kompak! Catat hasil percobaan kelompokmu:</p>
                                <p>• Percobaan 1 (Kendala yang ditemui): ....................................................................................................................</p>
                                <p>• Percobaan 2 (Perbaikan strategi yang dilakukan kelompok): ....................................................................................</p>
                            </div>
                            <div class="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                                <p class="font-extrabold text-purple-900">Tahap 3 — Jurnal Refleksiku (<i>Merefleksi / Reflecting</i>):</p>
                                <p>• Perasaanku setelah belajar dan berlatih hari ini: [ 😊 Sangat Senang / 🙂 Senang / 🤔 Masih Perlu Latihan ]</p>
                                <p>• Hal paling berharga yang aku pelajari hari ini adalah: ..........................................................................................</p>
                                <p>• Komitmenku untuk latihan/pertemuan berikutnya: .................................................................................................</p>
                            </div>
                        </div>
                    </div>

                    <!-- LAMPIRAN 2, 3, 4 -->
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div class="p-3.5 rounded-xl border border-slate-300 bg-white space-y-1.5">
                            <h4 class="font-extrabold text-slate-900">Lampiran 2: Bahan Bacaan Guru &amp; Siswa</h4>
                            <p><b>Intisari Materi (${topic}):</b> Penguasaan konsep dan keterampilan pada materi ini bertumpu pada tiga pilar: (1) pemahaman prosedur dasar yang benar dan sistematis, (2) penerapan secara kontekstual melalui latihan bertahap dan kerja sama tim, serta (3) kesadaran penuh menjaga keselamatan diri dan teman selama beraktivitas.</p>
                        </div>
                        <div class="p-3.5 rounded-xl border border-slate-300 bg-white space-y-1.5">
                            <h4 class="font-extrabold text-slate-900">Lampiran 3: Glosarium</h4>
                            <ul class="list-disc pl-4 space-y-1">
                                <li><b>Deep Learning (Pembelajaran Mendalam):</b> Pendekatan belajar yang berkesadaran (<i>mindful</i>), bermakna (<i>meaningful</i>), dan menggembirakan (<i>joyful</i>).</li>
                                <li><b>Scaffolding:</b> Bantuan bertahap dari guru/teman sebaya yang dikurangi seiring meningkatnya kemandirian siswa.</li>
                                <li><b>Metakognisi:</b> Kesadaran siswa dalam mengevaluasi cara berpikir dan proses belajarnya sendiri.</li>
                            </ul>
                        </div>
                        <div class="p-3.5 rounded-xl border border-slate-300 bg-white space-y-1.5">
                            <h4 class="font-extrabold text-slate-900">Lampiran 4: Daftar Pustaka</h4>
                            <ul class="list-disc pl-4 space-y-1">
                                <li>Kementerian Pendidikan Dasar dan Menengah RI. (2025). <i>Panduan Pembelajaran dan Asesmen Kurikulum Merdeka &amp; Naskah Akademik Pembelajaran Mendalam (Deep Learning)</i>. Jakarta: Kemendikdasmen.</li>
                                <li>Buku Panduan Guru &amp; Buku Siswa <i>${subject}</i> (${jenjangKelasFase}) Kurikulum Merdeka.</li>
                            </ul>
                        </div>
                    </div>
                </div>

                <!-- LEMBAR PENGESAHAN RESMI -->
                <div class="pt-6 mt-6 border-t-2 border-slate-800">
                    <p class="text-center font-extrabold uppercase text-xs mb-4">LEMBAR PENGESAHAN MODUL AJAR</p>
                    <table class="w-full text-xs border-collapse border border-slate-300 text-center">
                        <tbody>
                            <tr>
                                <td class="border border-slate-300 p-4 w-1/2">
                                    Mengetahui,<br>Kepala ${schoolName}
                                    <div class="h-16 flex items-center justify-center">
                                        ${adminData?.schoolMeta?.principalSignatureUrl ? `<img src="${adminData.schoolMeta.principalSignatureUrl}" alt="TTD Kepsek" style="max-height:58px; margin:0 auto; object-fit:contain;">` : ''}
                                    </div>
                                    <p class="font-extrabold underline text-slate-900">${principalName}</p>
                                    <p>NIP. ${principalNip}</p>
                                </td>
                                <td class="border border-slate-300 p-4 w-1/2">
                                    ${(adminData?.schoolMeta?.signCity || schoolName)}, ${todayFormatted}<br>Guru Mata Pelajaran (${subject})
                                    <div class="h-16 flex items-center justify-center">
                                        ${(currentUser?.signatureUrl || teacherProfile.signatureUrl) ? `<img src="${currentUser?.signatureUrl || teacherProfile.signatureUrl}" alt="TTD Guru" style="max-height:58px; margin:0 auto; object-fit:contain;">` : ''}
                                    </div>
                                    <p class="font-extrabold underline text-slate-900">${teacherName}</p>
                                    <p>NIP. ${teacherNip}</p>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    function escapeHtmlSafe(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatAiMarkdownToHtml(rawText) {
        const safe = escapeHtmlSafe(rawText || '').replace(/\r\n/g, '\n');
        const formatInline = (txt) => txt
            .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
            .replace(/(^|[^\*])\*([^\*\n]+)\*/g, '$1<i>$2</i>')
            .replace(/`([^`\n]+)`/g, '<code class="px-1 py-0.5 rounded bg-slate-100 text-purple-800 font-mono text-[11px]">$1</code>');

        const lines = safe.split('\n');
        let html = '';
        let inUl = false;
        let inOl = false;

        const closeLists = () => {
            if (inUl) { html += '</ul>'; inUl = false; }
            if (inOl) { html += '</ol>'; inOl = false; }
        };

        lines.forEach(line => {
            const trimmed = line.trim();
            if (!trimmed) {
                closeLists();
                html += '<div class="h-1.5"></div>';
                return;
            }
            if (/^#{1,4}\s+/.test(trimmed)) {
                closeLists();
                const titleTxt = trimmed.replace(/^#{1,4}\s+/, '');
                html += `<h5 class="font-extrabold text-slate-900 mt-2 mb-1 text-xs">${formatInline(titleTxt)}</h5>`;
                return;
            }
            if (/^&gt;\s*/.test(trimmed)) {
                closeLists();
                html += `<div class="pl-3 border-l-2 border-purple-400 text-slate-600 italic my-1">${formatInline(trimmed.replace(/^&gt;\s*/, ''))}</div>`;
                return;
            }
            if (/^[-*•]\s+/.test(trimmed)) {
                if (inOl) { html += '</ol>'; inOl = false; }
                if (!inUl) { html += '<ul class="list-disc pl-5 space-y-1 my-1">'; inUl = true; }
                html += `<li>${formatInline(trimmed.replace(/^[-*•]\s+/, ''))}</li>`;
                return;
            }
            if (/^\d+[\.)]\s+/.test(trimmed)) {
                if (inUl) { html += '</ul>'; inUl = false; }
                if (!inOl) { html += '<ol class="list-decimal pl-5 space-y-1 my-1">'; inOl = true; }
                html += `<li>${formatInline(trimmed.replace(/^\d+[\.)]\s+/, ''))}</li>`;
                return;
            }
            closeLists();
            html += `<p class="leading-relaxed">${formatInline(trimmed)}</p>`;
        });
        closeLists();
        return html;
    }

    function syncGeminiConfigUI() {
        const keyVal = (teacherProfile.geminiApiKey || '').trim();
        const modelVal = teacherProfile.geminiModel || 'gemini-4-hydrogen';
        teacherProfile.geminiModel = modelVal;

        const idsVal = [
            ['chatGeminiKeyInput', keyVal],
            ['kurikulumGeminiKeyInput', keyVal],
            ['chatGeminiModelSelect', modelVal],
            ['kurikulumGeminiModelSelect', modelVal]
        ];
        idsVal.forEach(([id, v]) => {
            const el = document.getElementById(id);
            if (el && el.value !== v) el.value = v;
        });

        const kBadge = document.getElementById('kurikulumGeminiStatusBadge');
        const cBadge = document.getElementById('chatGeminiStatusBadge');
        const cSub = document.getElementById('chatHeaderSubLabel');

        if (keyVal) {
            if (kBadge) {
                kBadge.textContent = `⚡ Terhubung Google Gemini (${modelVal})`;
                kBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200';
            }
            if (cBadge) {
                cBadge.textContent = `⚡ Cloud Google Gemini (${modelVal}) Aktif`;
                cBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200';
            }
            if (cSub) cSub.textContent = `Terhubung langsung ke Google Gemini (${modelVal}) • Memori Percakapan Aktif`;
        } else {
            if (kBadge) {
                kBadge.textContent = `🧠 Mode Cerdas Lokal (${modelVal} Siap)`;
                kBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200';
            }
            if (cBadge) {
                cBadge.textContent = `🧠 Mode Kontekstual Lokal (${modelVal} Siap)`;
                cBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200';
            }
            if (cSub) cSub.textContent = `Mesin Kontekstual Guru + Siap Hubungkan Google Gemini (${modelVal})`;
        }
    }

    function saveInlineGeminiConfig(source, silentModelChange = false) {
        const keyInput = document.getElementById(source === 'chat' ? 'chatGeminiKeyInput' : 'kurikulumGeminiKeyInput');
        const modelSel = document.getElementById(source === 'chat' ? 'chatGeminiModelSelect' : 'kurikulumGeminiModelSelect');
        const newKey = keyInput ? keyInput.value.trim() : (teacherProfile.geminiApiKey || '');
        const newModel = modelSel ? modelSel.value : (teacherProfile.geminiModel || 'gemini-4-hydrogen');

        if (newKey !== teacherProfile.geminiApiKey || newModel !== teacherProfile.geminiModel) {
            lastAiInteractionId = null;
        }
        teacherProfile.geminiApiKey = newKey;
        teacherProfile.geminiModel = newModel;
        saveTeacherState();
        syncGeminiConfigUI();

        const badgeEl = document.getElementById('maAiEngineStatusBadge');
        if (badgeEl) {
            badgeEl.textContent = newKey
                ? `⚡ Cloud Google Gemini (${newModel}) + 8-3-3-4 Aktif`
                : `🧠 Gemini-Engine (${newModel} Ready) • 8-3-3-4 Aktif`;
        }

        if (silentModelChange) {
            showToast(`Model Gemini diubah ke ${newModel}.`);
        } else if (newKey) {
            showToast(`Google Gemini (${newModel}) terhubung! Sekarang chat & Modul/CP menggunakan API Gemini.`);
        } else {
            showToast('API Key dikosongkan. Menggunakan Mesin Kontekstual Cerdas Lokal.');
        }
    }

    async function callGeminiInteractionsApiIfConfigured(systemPrompt, userPrompt, opts = {}) {
        const apiKey = (teacherProfile.geminiApiKey || getIsolatedGeminiApiKey() || '').trim();
        const selectedModel = opts.model || teacherProfile.geminiModel || 'gemini-4-hydrogen';
        const isAppsScriptEnv = (typeof google !== 'undefined' && google.script && google.script.run);
        const hasCloudHttpProxy = !isAppsScriptEnv && typeof isCloudHttpBridgeConfigured === 'function' && isCloudHttpBridgeConfigured();
        if (!apiKey && !isAppsScriptEnv && !hasCloudHttpProxy) return { ok: false, noKey: true, model: selectedModel };

        const extractResponseText = (data) => {
            if (!data) return null;
            if (typeof data.output_text === 'string' && data.output_text.trim()) return data.output_text.trim();
            if (Array.isArray(data.steps)) {
                const texts = [];
                data.steps.forEach(st => {
                    if (st.type === 'model_output' && Array.isArray(st.content)) {
                        st.content.forEach(c => {
                            if (c.type === 'text' && c.text) texts.push(c.text);
                        });
                    }
                });
                if (texts.length) return texts.join('\n').trim();
            }
            if (Array.isArray(data.outputs)) {
                const texts = data.outputs.filter(o => o.type === 'text' && o.text).map(o => o.text);
                if (texts.length) return texts.join('\n').trim();
            }
            return null;
        };

        const doPost = async (usePrevId) => {
            const payload = {
                model: selectedModel,
                system_instruction: systemPrompt,
                input: userPrompt
            };
            if (usePrevId && lastAiInteractionId) {
                payload.previous_interaction_id = lastAiInteractionId;
            }
            const resp = await fetch(`https://generativelanguage.googleapis.com/v1/interactions?key=${encodeURIComponent(apiKey)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            return resp;
        };

        const doPostViaAppsScript = (usePrevId) => new Promise((resolve) => {
            const payload = {
                model: selectedModel,
                system_instruction: systemPrompt,
                input: userPrompt,
                _fallbackKey: apiKey
            };
            if (usePrevId && lastAiInteractionId) {
                payload.previous_interaction_id = lastAiInteractionId;
            }
            google.script.run
                .withSuccessHandler((res) => resolve(res || { ok: false, error: 'Empty server response' }))
                .withFailureHandler((err) => resolve({ ok: false, error: err?.message || 'Apps Script proxy error' }))
                .callGeminiServerProxy(JSON.stringify(payload));
        });

        try {
            if (isAppsScriptEnv) {
                let gasRes = await doPostViaAppsScript(Boolean(opts.useStatefulChat && lastAiInteractionId));
                if (!gasRes.ok && opts.useStatefulChat && lastAiInteractionId) {
                    lastAiInteractionId = null;
                    gasRes = await doPostViaAppsScript(false);
                }
                if (gasRes.ok && gasRes.data) {
                    if (opts.useStatefulChat && gasRes.data.id) lastAiInteractionId = gasRes.data.id;
                    const textGas = extractResponseText(gasRes.data);
                    if (textGas) return { ok: true, text: textGas, interactionId: gasRes.data.id || null, model: selectedModel };
                }
                if (!apiKey) {
                    return { ok: false, noKey: String(gasRes.error || '').includes('GEMINI_API_KEY'), errorMessage: gasRes.error || 'Gagal koneksi server Gemini.', model: selectedModel };
                }
            } else if (hasCloudHttpProxy) {
                const buildProxyPayload = (usePrevId) => {
                    const p = {
                        model: selectedModel,
                        system_instruction: systemPrompt,
                        input: userPrompt,
                        _fallbackKey: apiKey
                    };
                    if (usePrevId && lastAiInteractionId) p.previous_interaction_id = lastAiInteractionId;
                    return JSON.stringify(p);
                };
                let httpGasRes = await callCloudHttpApi('geminiProxy', { reqBody: buildProxyPayload(Boolean(opts.useStatefulChat && lastAiInteractionId)) });
                if (!httpGasRes.ok && opts.useStatefulChat && lastAiInteractionId) {
                    lastAiInteractionId = null;
                    httpGasRes = await callCloudHttpApi('geminiProxy', { reqBody: buildProxyPayload(false) });
                }
                if (httpGasRes.ok && httpGasRes.data) {
                    if (opts.useStatefulChat && httpGasRes.data.id) lastAiInteractionId = httpGasRes.data.id;
                    const textHttpGas = extractResponseText(httpGasRes.data);
                    if (textHttpGas) return { ok: true, text: textHttpGas, interactionId: httpGasRes.data.id || null, model: selectedModel };
                }
                if (!apiKey) {
                    return { ok: false, noKey: String(httpGasRes.error || '').includes('GEMINI_API_KEY'), errorMessage: httpGasRes.error || 'Gagal koneksi proxy Gemini Cloud.', model: selectedModel };
                }
            }

            let resp = await doPost(Boolean(opts.useStatefulChat && lastAiInteractionId));
            if (!resp.ok && opts.useStatefulChat && lastAiInteractionId && (resp.status === 400 || resp.status === 404)) {
                lastAiInteractionId = null;
                resp = await doPost(false);
            }
            if (!resp.ok) {
                let errMsg = `HTTP ${resp.status}`;
                try {
                    const errJson = await resp.json();
                    errMsg = errJson?.error?.message || errMsg;
                } catch (_) {}
                return { ok: false, errorMessage: errMsg, model: selectedModel };
            }
            const data = await resp.json();
            if (opts.useStatefulChat && data.id) {
                lastAiInteractionId = data.id;
            }
            const text = extractResponseText(data);
            if (!text) {
                return { ok: false, errorMessage: 'Respon Gemini kosong.', model: selectedModel };
            }
            return { ok: true, text, interactionId: data.id || null, model: selectedModel };
        } catch (e) {
            return { ok: false, errorMessage: e?.message || 'Koneksi jaringan ke Gemini API gagal.', model: selectedModel };
        }
    }

    async function generateCpAnalysisWithAI() {
        const btn = document.getElementById('btnGenerateCpAnalysis');
        const origBtnHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> <span>Gemini AI sedang membedah CP ke TP, ATP & IKTP...</span>`;
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }

        const fase = document.getElementById('cpFaseSelect').value;
        const element = document.getElementById('cpElementInput').value.trim() || 'Keterampilan Gerak & Kesehatan';
        const cpText = document.getElementById('cpRawTextInput').value.trim() || cpDefaultTemplates[fase];
        const subj = document.getElementById('maSubjectInput')?.value.trim() || teacherProfile.shortSubject;
        const kktp = Number(teacherProfile.kktp) || 75;
        const todayFormatted = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
        const docTitle = `Analisis CP → TP (3 Level Deep Learning) → ATP & IKTP: ${fase} (${subj} - ${element})`;

        // Ekstrak fokus kompetensi langsung dari teks CP agar analisis selalu sinkron
        const cpClauses = cpText
            .split(/[,.;]+/)
            .map(s => s.trim())
            .filter(s => s.length > 15);
        const focus1 = cpClauses[0] || `konsep dasar dan prosedur pada elemen ${element}`;
        const focus2 = cpClauses[1] || `penerapan keterampilan ${element} secara mandiri dan kolaboratif`;
        const focus3 = cpClauses[2] || `refleksi nilai sikap, sportivitas, dan tanggung jawab pada ${element}`;

        let tp1Html = `Peserta didik mampu memahami dan menjelaskan konsep esensial terkait <i>"${focus1}"</i> pada elemen <b>${element}</b> (${fase}).`;
        let tp2Html = `Peserta didik mampu mengaplikasikan dan mempraktikkan <i>"${focus2}"</i> dalam aktivitas kontekstual ${subj} secara kolaboratif dan aman.`;
        let tp3Html = `Peserta didik mampu merefleksikan pengalaman belajar, mengevaluasi strategi diri, serta menumbuhkan <i>"${focus3}"</i>.`;
        let atp1Html = 'Tahap Awal<br>(Minggu 1–2)';
        let atp2Html = 'Tahap Inti<br>(Minggu 3–5)';
        let atp3Html = 'Tahap Evaluasi<br>(Minggu 6)';
        let iktp1Html = `1.1 Mengidentifikasi prinsip inti pada ${element}.<br>1.2 Menjelaskan hubungan konsep ${element} dengan kehidupan sehari-hari.`;
        let iktp2Html = `2.1 Mendemonstrasikan unjuk kerja ${element} secara tepat & aman.<br>2.2 Menyelesaikan tantangan kelompok dengan capaian ≥ ${kktp}.`;
        let iktp3Html = `3.1 Mengisi refleksi metakognitif dengan jujur.<br>3.2 Menunjukkan kemandirian & kerja sama positif.`;
        let aiInsightBoxHtml = '';

        if ((teacherProfile.geminiApiKey || '').trim()) {
            const sysPrompt = 'Anda adalah Pakar Kurikulum Merdeka & Pembelajaran Mendalam (Deep Learning). Jawab HANYA dalam format JSON valid dengan key: "tp1", "tp2", "tp3", "atp1", "atp2", "atp3", "iktp1", "iktp2", "iktp3", "ringkasan" menggunakan bahasa Indonesia formal pedagogis.';
            const usrPrompt = `Bedah Capaian Pembelajaran berikut:\nMata Pelajaran: ${subj}\nFase/Kelas: ${fase}\nElemen: ${element}\nKKTP: ${kktp}\nTeks CP: "${cpText}"\n\nBuat TP Level Memahami (tp1), Mengaplikasi (tp2), Merefleksi (tp3), alur waktu (atp1..atp3), indikator terukur (iktp1..iktp3), dan ringkasan strategi ajar (ringkasan).`;
            const gRes = await callGeminiInteractionsApiIfConfigured(sysPrompt, usrPrompt);
            if (gRes.ok && gRes.text) {
                let parsedJson = null;
                try {
                    const cleanJson = gRes.text.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
                    const objMatch = cleanJson.match(/\{[\s\S]*\}/);
                    if (objMatch) parsedJson = JSON.parse(objMatch[0]);
                } catch (_) {}

                if (parsedJson && parsedJson.tp1 && parsedJson.tp2 && parsedJson.tp3) {
                    tp1Html = escapeHtmlSafe(parsedJson.tp1);
                    tp2Html = escapeHtmlSafe(parsedJson.tp2);
                    tp3Html = escapeHtmlSafe(parsedJson.tp3);
                    if (parsedJson.atp1) atp1Html = escapeHtmlSafe(parsedJson.atp1);
                    if (parsedJson.atp2) atp2Html = escapeHtmlSafe(parsedJson.atp2);
                    if (parsedJson.atp3) atp3Html = escapeHtmlSafe(parsedJson.atp3);
                    if (parsedJson.iktp1) iktp1Html = escapeHtmlSafe(parsedJson.iktp1).replace(/\n/g, '<br>');
                    if (parsedJson.iktp2) iktp2Html = escapeHtmlSafe(parsedJson.iktp2).replace(/\n/g, '<br>');
                    if (parsedJson.iktp3) iktp3Html = escapeHtmlSafe(parsedJson.iktp3).replace(/\n/g, '<br>');
                    if (parsedJson.ringkasan) {
                        aiInsightBoxHtml = `
                            <div class="p-3.5 rounded-xl bg-purple-50 border border-purple-200 space-y-1">
                                <p class="font-extrabold text-purple-950 text-xs">⚡ Analisis & Rekomendasi Strategis Google Gemini (${gRes.model}):</p>
                                <div class="text-xs text-slate-700">${formatAiMarkdownToHtml(parsedJson.ringkasan)}</div>
                            </div>
                        `;
                    }
                } else {
                    aiInsightBoxHtml = `
                        <div class="p-3.5 rounded-xl bg-purple-50 border border-purple-200 space-y-1">
                            <p class="font-extrabold text-purple-950 text-xs">⚡ Hasil Bedah CP oleh Google Gemini (${gRes.model}):</p>
                            <div class="text-xs text-slate-700">${formatAiMarkdownToHtml(gRes.text)}</div>
                        </div>
                    `;
                }
            } else if (!gRes.noKey && gRes.errorMessage) {
                showToast(`Gemini API (${gRes.model}) merespons error: ${gRes.errorMessage}. Memakai analisis CP kontekstual lokal.`);
            }
        }

        const newDoc = {
            id: 'doc-' + Date.now(),
            type: 'ANALISIS_CP',
            title: docTitle,
            faseKelas: fase,
            subject: subj,
            createdAt: todayFormatted,
            contentHtml: `
                <div class="space-y-4">
                    <div class="school-kop-surat-slot no-print">${typeof buildSchoolKopHtml === 'function' ? buildSchoolKopHtml(false) : ''}</div>
                    <div class="text-center border-b-4 border-double border-slate-900 pb-3">
                        <p class="text-[11px] font-black uppercase text-indigo-700">DOKUMEN PEMETAAN KURIKULUM MERDEKA • PENDEKATAN DEEP LEARNING</p>
                        <h2 class="text-base font-extrabold uppercase text-slate-900">${docTitle}</h2>
                        <p class="text-xs font-semibold text-slate-600">${teacherProfile.schoolName} • Tahun Ajaran ${teacherProfile.academicYear}</p>
                    </div>
                    <div class="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200">
                        <p class="font-bold text-indigo-950">Teks Capaian Pembelajaran (CP — ${fase}):</p>
                        <p class="italic text-slate-700 mt-1">"${escapeHtmlSafe(cpText)}"</p>
                    </div>
                    ${aiInsightBoxHtml}
                    <table class="w-full text-xs border-collapse border border-slate-300">
                        <thead class="bg-[#0b1536] text-white">
                            <tr>
                                <th class="border border-slate-300 p-2 w-24 text-center">Level Deep Learning</th>
                                <th class="border border-slate-300 p-2">Rumusan Tujuan Pembelajaran (TP)</th>
                                <th class="border border-slate-300 p-2 w-28 text-center">Alur (ATP)</th>
                                <th class="border border-slate-300 p-2">Indikator Ketercapaian (IKTP / KKTP ≥ ${kktp})</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="border border-slate-300 p-2 font-extrabold text-indigo-800 bg-indigo-50/40 text-center">TP.1<br>(Memahami)</td>
                                <td class="border border-slate-300 p-2">${tp1Html}</td>
                                <td class="border border-slate-300 p-2 text-center font-semibold">${atp1Html}</td>
                                <td class="border border-slate-300 p-2">${iktp1Html}</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-extrabold text-emerald-800 bg-emerald-50/40 text-center">TP.2<br>(Mengaplikasi)</td>
                                <td class="border border-slate-300 p-2">${tp2Html}</td>
                                <td class="border border-slate-300 p-2 text-center font-semibold">${atp2Html}</td>
                                <td class="border border-slate-300 p-2">${iktp2Html}</td>
                            </tr>
                            <tr>
                                <td class="border border-slate-300 p-2 font-extrabold text-purple-800 bg-purple-50/40 text-center">TP.3<br>(Merefleksi)</td>
                                <td class="border border-slate-300 p-2">${tp3Html}</td>
                                <td class="border border-slate-300 p-2 text-center font-semibold">${atp3Html}</td>
                                <td class="border border-slate-300 p-2">${iktp3Html}</td>
                            </tr>
                        </tbody>
                    </table>
                    <div class="pt-6 mt-6 border-t-2 border-slate-800">
                        <table class="w-full text-xs border-collapse border border-slate-300 text-center">
                            <tbody>
                                <tr>
                                    <td class="border border-slate-300 p-4 w-1/2">
                                        Mengetahui, Kepala ${teacherProfile.schoolName}
                                        <div class="h-14 flex items-center justify-center">
                                            ${adminData?.schoolMeta?.principalSignatureUrl ? `<img src="${adminData.schoolMeta.principalSignatureUrl}" alt="TTD Kepsek" style="max-height:52px; margin:0 auto; object-fit:contain;">` : ''}
                                        </div>
                                        <p class="font-extrabold underline">${teacherProfile.principalName}</p>
                                        <p>NIP. ${teacherProfile.principalNip}</p>
                                    </td>
                                    <td class="border border-slate-300 p-4 w-1/2">
                                        ${(adminData?.schoolMeta?.signCity || teacherProfile.schoolName)}, ${todayFormatted}<br>Guru Mata Pelajaran
                                        <div class="h-14 flex items-center justify-center">
                                            ${(currentUser?.signatureUrl || teacherProfile.signatureUrl) ? `<img src="${currentUser?.signatureUrl || teacherProfile.signatureUrl}" alt="TTD Guru" style="max-height:52px; margin:0 auto; object-fit:contain;">` : ''}
                                        </div>
                                        <p class="font-extrabold underline">${teacherProfile.teacherName}</p>
                                        <p>NIP. ${teacherProfile.teacherNip}</p>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            `
        };
        savedDocuments.unshift(newDoc);
        activeDocId = newDoc.id;
        enqueueAdminDocumentReview('CP_TP_ATP', docTitle, subj, newDoc.contentHtml);
        saveTeacherState();
        renderAll();
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origBtnHtml;
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        showToast('Analisis CP → TP (3 Level Deep Learning) → ATP berhasil dibuat & dikirim ke Antrean Admin!');
    }

    async function generateModulAjarWithAI() {
        const btn = document.getElementById('btnGenerateModulAjar');
        const origHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> <span>Gemini AI Sedang Menyusun Modul Ajar Deep Learning (Rumus 8-3-3-4)...</span>`;
        }

        const subject = document.getElementById('maSubjectInput')?.value.trim() || teacherProfile.shortSubject || 'PJOK';
        const jenjangKelasFase = document.getElementById('maClassSelect')?.value || 'SD / Kelas 4 / Fase B';
        const kelasMatch = jenjangKelasFase.match(/Kelas\s+(\d+)/i);
        const kelasNum = kelasMatch ? kelasMatch[1] : activeClass;
        const duration = document.getElementById('maDurationInput')?.value.trim() || '2 Pertemuan x 2 JP (@35 Menit)';
        const model = document.getElementById('maModelSelect')?.value || 'Problem-Based Learning (PBL)';
        const topic = document.getElementById('maTopicInput')?.value.trim() || 'Kombinasi Gerak Dasar dalam Permainan Bola Kasti';
        const contextReal = document.getElementById('maContextInput')?.value.trim() || 'Lingkungan dan halaman sekolah untuk melatih ketangkasan, kerja sama tim, dan kesehatan';
        const customNote = document.getElementById('maCustomNoteInput')?.value.trim() || '';

        const checkedNodes = document.querySelectorAll('.ma-dim-check:checked');
        const selectedDimCodes = Array.from(checkedNodes).map(el => el.value);
        if (selectedDimCodes.length === 0) selectedDimCodes.push('3', '5', '6', '7');

        let faseKey = 'Fase B (Kelas 3–4)';
        if (jenjangKelasFase.includes('Fase A')) faseKey = 'Fase A (Kelas 1–2)';
        else if (jenjangKelasFase.includes('Fase C')) faseKey = 'Fase C (Kelas 5–6)';
        const cpText = document.getElementById('cpRawTextInput')?.value.trim() || cpDefaultTemplates[faseKey] || cpDefaultTemplates['Fase B (Kelas 3–4)'];

        let aiCustomSynthesis = null;
        if ((teacherProfile.geminiApiKey || '').trim()) {
            const gRes = await callGeminiInteractionsApiIfConfigured(
                'Anda adalah Pakar Kurikulum Merdeka dan Pembelajaran Mendalam (Deep Learning Rumus 8-3-3-4). Susunlah pengayaan kontekstual yang spesifik untuk topik ini meliputi: (1) 2 Pertanyaan Pemantik HOTS, (2) Skenario Aktivitas Memahami-Mengaplikasi-Merefleksi spesifik topik, (3) 1 Ide Tantangan LKPD nyata, dan (4) 3 Soal Evaluasi Singkat beserta kunci jawaban.',
                `Mata Pelajaran: ${subject}\nJenjang/Kelas/Fase: ${jenjangKelasFase}\nTopik: ${topic}\nKonteks Sekolah: ${contextReal}\nModel: ${model}\nAlokasi Waktu: ${duration}\nCapaian Pembelajaran: ${cpText}\nCatatan Khusus Guru: ${customNote || '-'}`
            );
            if (gRes.ok && gRes.text) {
                aiCustomSynthesis = formatAiMarkdownToHtml(gRes.text);
            } else if (!gRes.noKey && gRes.errorMessage) {
                showToast(`Gemini API (${gRes.model}) gagal terhubung: ${gRes.errorMessage}`);
            }
        }

        const contentHtml = buildDeepLearningModulAjarHtml({
            teacherName: teacherProfile.teacherName,
            teacherNip: teacherProfile.teacherNip,
            schoolName: teacherProfile.schoolName,
            principalName: teacherProfile.principalName,
            principalNip: teacherProfile.principalNip,
            academicYear: teacherProfile.academicYear,
            subject,
            jenjangKelasFase,
            kelasNum,
            topic,
            contextReal,
            duration,
            model,
            selectedDimCodes,
            customNote,
            cpText,
            kktp: Number(teacherProfile.kktp) || 75,
            aiCustomSynthesis
        });

        const docTitle = `Modul Ajar Deep Learning: ${topic} (${jenjangKelasFase})`;
        const newDoc = {
            id: 'doc-' + Date.now(),
            type: 'MODUL_AJAR_DEEP_LEARNING',
            title: docTitle,
            faseKelas: jenjangKelasFase,
            subject,
            createdAt: new Date().toLocaleDateString('id-ID'),
            contentHtml
        };

        savedDocuments.unshift(newDoc);
        activeDocId = newDoc.id;
        enqueueAdminDocumentReview('MODUL_AJAR', docTitle, subject, contentHtml);
        saveTeacherState();
        renderAll();

        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origHtml;
            if (typeof lucide !== 'undefined') lucide.createIcons();
        }
        document.getElementById('activeDocumentPreview')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast('Modul Ajar Deep Learning (Rumus 8-3-3-4) Lengkap Bagian I–V berhasil dibuat!');
    }

    function initTeacherAiChat() {
        lastAiInteractionId = null;
        const box = document.getElementById('teacherAiChatBox');
        if (!box) return;
        const gModel = teacherProfile.geminiModel || 'gemini-4-hydrogen';
        const hasKey = Boolean((teacherProfile.geminiApiKey || '').trim());
        box.innerHTML = `
            <div class="flex items-start gap-3">
                <div class="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                    <i data-lucide="sparkles" class="w-4 h-4"></i>
                </div>
                <div class="bg-white border border-slate-200 rounded-2xl rounded-tl-none p-4 max-w-2xl shadow-2xs space-y-2">
                    <div class="flex flex-wrap items-center gap-2">
                        <p class="font-extrabold text-slate-800">Halo, ${teacherProfile.teacherName}!</p>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${hasKey ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'}">
                            ${hasKey ? `⚡ Google Gemini (${gModel}) Online` : `🧠 Kontekstual Guru • Siap Gemini (${gModel})`}
                        </span>
                    </div>
                    <p class="text-slate-600 leading-relaxed">Saya adalah <b>Asisten AI Google Gemini untuk Guru</b> (${teacherProfile.shortSubject} • Kelas ${activeClass}). Tanyakan apa saja — mulai dari <i>penjelasan materi, soal latihan, ide ice breaking, penanganan siswa, hingga rekap data kelas Anda</i> — dan jawaban saya akan langsung sinkron dengan pertanyaan Anda.</p>
                </div>
            </div>
        `;
        syncGeminiConfigUI();
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function fillTeacherAiPrompt(promptText) {
        const inp = document.getElementById('teacherAiInput');
        if (!inp) return;
        inp.value = promptText;
        inp.focus();
    }

    async function runTeacherAiQuickPrompt(type) {
        const topicEl = document.getElementById('maTopicInput');
        const activeTopic = topicEl?.value?.trim() || `${teacherProfile.shortSubject} Kelas ${activeClass}`;
        const map = {
            modul_ajar: `Buatkan Modul Ajar Deep Learning (Rumus 8-3-3-4) tentang ${activeTopic} untuk Kelas ${activeClass} lengkap Bagian I–V.`,
            analisis_cp: `Buatkan Analisis CP ke TP (Level Memahami, Mengaplikasi, Merefleksi), ATP & IKTP untuk ${teacherProfile.shortSubject} Kelas ${activeClass}.`,
            soal_asesmen: `Buatkan 5 soal asesmen sumatif kontekstual (pilihan ganda & uraian HOTS) beserta kunci jawaban tentang ${activeTopic} untuk Kelas ${activeClass}.`,
            ice_breaking: `Berikan 3 ide ice breaking dan pemanasan seru bertema ${activeTopic} untuk siswa Kelas ${activeClass}.`,
            analisis_kelas: `Berikan analisis data siswa, kehadiran, rata-rata nilai, dan ketuntasan Kelas ${activeClass} saat ini beserta tindak lanjutnya.`,
            solusi_konseling: `Berikan panduan konseling ramah anak (Segitiga Restitusi) untuk menangani siswa Kelas ${activeClass} yang kurang fokus saat pelajaran.`
        };
        await sendTeacherAiMessage(map[type] || type);
    }

    async function handleTeacherAiChatSubmit(e) {
        e.preventDefault();
        const input = document.getElementById('teacherAiInput');
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        await sendTeacherAiMessage(text);
    }

    function buildLiveClassContextSummary(clsNum) {
        const cls = String(clsNum || activeClass);
        const list = studentsByClass[cls] || [];
        const lCount = list.filter(s => s.gender === 'L').length;
        const pCount = list.filter(s => s.gender === 'P').length;
        const hadirCount = list.filter(s => s.attendance === 'H').length;
        const kktp = Number(teacherProfile.kktp) || 75;
        const scored = list
            .map(s => ({ name: s.name, score: typeof calcStudentFinalScore === 'function' ? calcStudentFinalScore(s, cls) : null }))
            .filter(item => item.score !== null && !Number.isNaN(item.score));
        const avgVal = scored.length ? (scored.reduce((a, b) => a + b.score, 0) / scored.length) : null;
        const avgStr = avgVal !== null ? avgVal.toFixed(1) : 'Belum ada nilai masuk';
        const tuntasList = scored.filter(i => i.score >= kktp);
        const needHelpList = scored.filter(i => i.score < kktp);
        const topList = [...scored].sort((a, b) => b.score - a.score).slice(0, 3);
        return {
            cls, list, lCount, pCount, hadirCount, kktp, scored, avgStr,
            tuntasCount: tuntasList.length,
            needHelpNames: needHelpList.map(i => `${i.name} (${i.score})`),
            topNames: topList.map(i => `${i.name} (${i.score})`),
            statsText: `Kelas ${cls}: ${list.length} siswa (L: ${lCount}, P: ${pCount}), Hadir sesi ini: ${hadirCount}, Dinilai: ${scored.length}, Rata-rata: ${avgStr}, Tuntas (>=${kktp}): ${tuntasList.length}`
        };
    }

    function extractTopicAndClassFromQuestion(text) {
        const clsMatch = text.match(/\bkelas\s*(\d+|vii|viii|ix|x|xi|xii)\b/i);
        const arabicCls = clsMatch && /^\d+$/.test(clsMatch[1]) && ['1','2','3','4','5','6'].includes(clsMatch[1]) ? clsMatch[1] : String(activeClass);
        const subjMatches = text.match(/\b(pjok|matematika|ipas|ipa|ips|bahasa indonesia|b\.?\s*indonesia|pendidikan pancasila|pkn|ppkn|pai|agama|seni budaya|seni|bahasa inggris)\b/i);
        const targetSubj = subjMatches ? subjMatches[0].toUpperCase() : (teacherProfile.shortSubject || 'PJOK');

        let cleaned = text
            .replace(/^(tolong|mohon|coba|silakan|hai|halo|permisi|pak|bu|ai|gemini)\s+/gi, '')
            .replace(/\b(buatkan|buatin|susunkan|berikan|jelaskan|terangkan|sebutkan|uraikan|cari|apa itu|apa pengertian|bagaimana cara mengajarkan|bagaimana cara mengajar|bagaimana menangani|bagaimana cara|bagaimana|mengapa|kenapa|apa manfaat|apa tujuan|tolong|saya ingin|tentang|mengenai|lengkap|beserta kunci jawaban|dan kunci jawaban|dengan kunci jawabannya|rumus 8-3-3-4|bagian i\s*[-–sd.]*\s*v)\b/gi, ' ')
            .replace(/\buntuk\s+(siswa|murid|anak)?\s*(kelas\s*\d+|sd|smp|sma)?/gi, ' ')
            .replace(/\bkelas\s*\d+\b/gi, ' ')
            .replace(/\b\d+\s*(butir|buah|nomor)?\s*(soal|pertanyaan|ide|contoh)\b/gi, ' ')
            .replace(/[?!.]+$/g, '')
            .replace(/\s+/g, ' ')
            .trim();

        if (cleaned.length < 4) {
            cleaned = text.replace(/[?!.]+$/g, '').trim();
        }
        return { targetCls: arabicCls, targetSubj, topic: cleaned };
    }

    async function generateSmartContextualTeacherReply(userText) {
        const lower = userText.toLowerCase();
        const { targetCls, targetSubj, topic } = extractTopicAndClassFromQuestion(userText);
        const clsStats = buildLiveClassContextSummary(targetCls);

        // 1. Permintaan Modul Ajar / RPP
        if (/\b(modul ajar|rpp|skenario mengajar|rencana pembelajaran)\b/.test(lower)) {
            const topicInput = document.getElementById('maTopicInput');
            if (topicInput && topic.length >= 4) topicInput.value = topic;
            await generateModulAjarWithAI();
            const safeTopic = escapeHtmlSafe(topic);
            return `
                <div class="space-y-2">
                    <p class="font-extrabold text-emerald-800">✅ Modul Ajar Deep Learning tentang "${safeTopic}" (Kelas ${targetCls} • ${targetSubj}) sudah selesai disusun &amp; disimpan!</p>
                    <p><b>Ringkasan Alur Pembelajaran yang Dibuat:</b></p>
                    <ul class="list-disc pl-5 space-y-1">
                        <li><b>Memahami (Mindful):</b> Siswa mengamati konsep inti &amp; prosedur dasar <b>${safeTopic}</b> melalui pemantik nyata dan diferensiasi proses (Kelompok Mahir, Berkembang, Perlu Bimbingan).</li>
                        <li><b>Mengaplikasi (Meaningful &amp; Joyful):</b> Siswa mempraktikkan serta memecahkan tantangan kelompok LKPD terkait <b>${safeTopic}</b>.</li>
                        <li><b>Merefleksi:</b> Jurnal refleksi metakognitif + asesmen rubrik 4 skala (KKTP ≥ ${clsStats.kktp}) + Lembar Pengesahan otomatis.</li>
                    </ul>
                    <button onclick="switchTab('kurikulum')" class="mt-1 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer inline-flex items-center gap-1.5">
                        Buka &amp; Cetak Modul Ajar Sekarang &gt;
                    </button>
                </div>
            `;
        }

        // 2. Permintaan Analisis CP -> TP -> ATP
        if (/\b(analisis cp|capaian pembelajaran|bedah cp|tp\s*(dan|&|ke)\s*atp|tujuan pembelajaran.*atp|iktp)\b/.test(lower)) {
            const cpEl = document.getElementById('cpElementInput');
            if (cpEl && topic.length >= 4) cpEl.value = topic;
            const faseSel = document.getElementById('cpFaseSelect');
            if (faseSel) {
                const n = Number(targetCls);
                faseSel.value = n <= 2 ? 'Fase A (Kelas 1–2)' : n <= 4 ? 'Fase B (Kelas 3–4)' : 'Fase C (Kelas 5–6)';
            }
            await generateCpAnalysisWithAI();
            const safeTopic = escapeHtmlSafe(topic);
            return `
                <div class="space-y-2">
                    <p class="font-extrabold text-indigo-900">🎯 Analisis CP → TP (3 Level Deep Learning) → ATP &amp; IKTP untuk <b>${safeTopic}</b> (Kelas ${targetCls}):</p>
                    <ul class="list-disc pl-5 space-y-1">
                        <li><b>TP.1 (Memahami):</b> Peserta didik mampu menjelaskan konsep esensial dan prinsip dasar <b>${safeTopic}</b> pada mapel ${targetSubj}.</li>
                        <li><b>TP.2 (Mengaplikasi):</b> Peserta didik mampu menerapkan dan mempraktikkan keterampilan <b>${safeTopic}</b> dalam aktivitas kolaboratif secara tepat dan aman.</li>
                        <li><b>TP.3 (Merefleksi):</b> Peserta didik mampu mengevaluasi kesulitan belajarnya dan menyusun rencana perbaikan diri terkait <b>${safeTopic}</b>.</li>
                    </ul>
                    <p class="text-[11px] text-slate-600">Dokumen tabel lengkap beserta ATP, IKTP (KKTP ≥ ${clsStats.kktp}), dan Lembar Pengesahan sudah tersimpan di <b>Modul Ajar &amp; CP</b>.</p>
                    <button onclick="switchTab('kurikulum')" class="mt-1 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer inline-flex items-center gap-1.5">
                        Lihat Dokumen Analisis CP &gt;
                    </button>
                </div>
            `;
        }

        // 3. Permintaan Soal / Kuis / Asesmen
        if (/\b(soal|kuis|ujian|sumatif|formatif|evaluasi|latihan|sts|sas|pts|pas|uts)\b/.test(lower)) {
            const safeTopic = escapeHtmlSafe(topic);
            const isMath = /matematika|pecahan|hitung|perkalian|pembagian|bangun|luas|keliling|bilangan/.test(lower);
            const soalPilgan2 = isMath
                ? `<li><b>[Mengaplikasi]</b> Dalam konteks soal cerita mengenai <b>${safeTopic}</b> untuk Kelas ${targetCls}, langkah pertama yang harus dilakukan sebelum menghitung adalah...<br>A. Menebak hasil akhir &nbsp; B. Memahami besaran yang diketahui dan ditanyakan &nbsp; C. Menghapus soal &nbsp; D. Mengubah angka sembarangan<br><span class="text-emerald-700 font-bold">Kunci: B</span></li>`
                : `<li><b>[Mengaplikasi]</b> Saat mempraktikkan <b>${safeTopic}</b> bersama kelompok di Kelas ${targetCls}, teman satu tim melakukan kesalahan langkah. Tindakan paling tepat adalah...<br>A. Menyalahkan teman &nbsp; B. Berhenti belajar &nbsp; C. Memberi contoh perbaikan dengan ramah &amp; bekerja sama &nbsp; D. Membiarkan saja<br><span class="text-emerald-700 font-bold">Kunci: C</span></li>`;

            return `
                <div class="space-y-2.5">
                    <p class="font-extrabold text-indigo-950">📝 Paket Soal Evaluasi: <b>${safeTopic}</b> (${targetSubj} • Kelas ${targetCls})</p>
                    <p class="font-bold text-slate-800">A. Pilihan Ganda</p>
                    <ol class="list-decimal pl-5 space-y-1.5">
                        <li><b>[Memahami]</b> Hal utama yang perlu diperhatikan agar siswa menguasai konsep dasar <b>${safeTopic}</b> secara benar adalah...<br>A. Memahami tujuan dan prosedur tahapan secara berurutan &nbsp; B. Tergesa-gesa tanpa persiapan &nbsp; C. Meniru tanpa paham alasan &nbsp; D. Mengabaikan aturan keselamatan/petunjuk<br><span class="text-emerald-700 font-bold">Kunci: A</span></li>
                        ${soalPilgan2}
                        <li><b>[Penalaran]</b> Mengapa penguasaan <b>${safeTopic}</b> penting bagi keterampilan dan karakter siswa Kelas ${targetCls}?<br>A. Hanya untuk nilai rapor &nbsp; B. Melatih pemahaman logis, keterampilan nyata, dan sikap tanggung jawab &nbsp; C. Agar cepat pulang &nbsp; D. Tidak ada manfaatnya<br><span class="text-emerald-700 font-bold">Kunci: B</span></li>
                    </ol>
                    <p class="font-bold text-slate-800">B. Uraian HOTS &amp; Refleksi</p>
                    <ol class="list-decimal pl-5 space-y-1.5" start="4">
                        <li>Jelaskan dengan bahasamu sendiri tahapan inti dalam <b>${safeTopic}</b> beserta contoh penerapannya di sekolah atau rumah!</li>
                        <li>Ceritakan bagian mana dari materi <b>${safeTopic}</b> yang paling menantang bagimu dan bagaimana strategi kamu memperbaikinya!</li>
                    </ol>
                </div>
            `;
        }

        // 4. Permintaan Ice Breaking / Pemanasan / Game
        if (/\b(ice breaking|pemanasan|game|permainan|tepuk|penyegar|bosan|antusias)\b/.test(lower)) {
            const safeTopic = escapeHtmlSafe(topic);
            return `
                <div class="space-y-2">
                    <p class="font-extrabold text-amber-900">🎮 3 Ide Ice Breaking &amp; Pemanasan Kontekstual: <b>${safeTopic}</b> (Kelas ${targetCls})</p>
                    <ol class="list-decimal pl-5 space-y-1.5">
                        <li><b>Tebak Gerak / Kartu Kilat "${safeTopic}" (3 Menit):</b> Guru menyebut kata kunci dari materi <b>${safeTopic}</b>; siswa membentuk pasangan acak dan langsung memperagakan/menyebutkan contohnya dalam 5 detik.</li>
                        <li><b>Estafet Kuis Berantai (5 Menit):</b> Siswa dibagi 4 baris. Guru memberi pemantik singkat terkait <b>${safeTopic}</b>, setiap anggota menuliskan/menyebutkan 1 kata atau gerakan lanjutan secara estafet.</li>
                        <li><b>Mindful STOP + Tepuk Fokus (2 Menit):</b> Siswa berhenti, menarik napas tenang 2 kali agar siap belajar (<i>mindful</i>), lalu ditutup dengan tepuk semangat kelas sebelum masuk inti pembelajaran <b>${safeTopic}</b>.</li>
                    </ol>
                </div>
            `;
        }

        // 5. Permintaan Konseling / Masalah Siswa / Fokus / Perilaku
        if (/\b(konseling|restitusi|disiplin|fokus|konsentrasi|nakal|malas|berkelahi|ribut|ramai|mengganggu|terlambat|menangani siswa|masalah siswa|perilaku)\b/.test(lower)) {
            const safeIssue = escapeHtmlSafe(userText);
            return `
                <div class="space-y-2">
                    <p class="font-extrabold text-rose-900">🤝 Panduan Penanganan &amp; Segitiga Restitusi (Kelas ${targetCls})</p>
                    <p class="text-[11px] text-slate-600">Konteks pertanyaan: <i>"${safeIssue}"</i></p>
                    <ol class="list-decimal pl-5 space-y-1.5">
                        <li><b>Menstabilkan Identitas (Jangan Langsung Menghakimi):</b> Ajak siswa berbicara empat mata dengan tenang.<br><i>Contoh dialog:</i> "Nak, Bapak/Ibu perhatikan tadi kamu terlihat kesulitan/kurang nyaman saat kegiatan. Semua orang pernah mengalami hal seperti itu. Yuk kita cari tahu bersama."</li>
                        <li><b>Validasi Tindakan yang Salah / Kurang Tepat:</b> Bantu siswa mengenali pemicunya.<br><i>Contoh dialog:</i> "Menurutmu, apa yang membuat kamu tadi kurang fokus / bertindak demikian? Apakah tugasnya terasa sulit atau ada hal lain yang mengganggu?"</li>
                        <li><b>Menanyakan Keyakinan Kelas &amp; Solusi Nyata:</b> Kembalikan ke kesepakatan positif kelas.<br><i>Contoh dialog:</i> "Kita sepakat di Kelas ${targetCls} agar semua teman merasa aman dan belajar nyaman. Kira-kira langkah apa yang bisa kamu coba mulai besok?"</li>
                    </ol>
                    <p class="text-[11px] font-semibold text-rose-800">💡 Tips: Catat hasilnya di menu <b>Jurnal &amp; Konseling</b> agar terekam di riwayat pembinaan siswa.</p>
                </div>
            `;
        }

        // 6. Permintaan Data Siswa / Nilai / Kehadiran Kelas Aktual
        if (/\b(jumlah siswa|daftar siswa|data siswa|rekap nilai|rata-rata|rata rata|ketuntasan|tuntas|kehadiran|absensi|absen|siapa saja|ranking|nilai tertinggi|perlu bimbingan)\b/.test(lower)) {
            return `
                <div class="space-y-2">
                    <p class="font-extrabold text-sky-900">📊 Ringkasan Data Aktual Kelas ${clsStats.cls} (${targetSubj})</p>
                    <ul class="list-disc pl-5 space-y-1">
                        <li><b>Total Siswa Terdaftar:</b> ${clsStats.list.length} siswa (${clsStats.lCount} Laki-laki, ${clsStats.pCount} Perempuan).</li>
                        <li><b>Kehadiran Sesi Berjalan:</b> ${clsStats.hadirCount} dari ${clsStats.list.length} siswa berstatus Hadir (H).</li>
                        <li><b>Rata-Rata Nilai Saat Ini:</b> <b>${clsStats.avgStr}</b> (KKTP: ${clsStats.kktp} • Sudah dinilai: ${clsStats.scored.length} siswa • Tuntas: ${clsStats.tuntasCount} siswa).</li>
                        <li><b>Capaian Tertinggi:</b> ${clsStats.topNames.length ? escapeHtmlSafe(clsStats.topNames.join(', ')) : 'Belum ada data nilai masuk.'}</li>
                        <li><b>Perlu Pendampingan (&lt; ${clsStats.kktp}):</b> ${clsStats.needHelpNames.length ? escapeHtmlSafe(clsStats.needHelpNames.join(', ')) : 'Tidak ada / Semua yang dinilai sudah tuntas.'}</li>
                    </ul>
                </div>
            `;
        }

        // 7. Penjelasan Konsep / Pertanyaan Umum Apa Saja (100% Sinkron dengan Topik Pertanyaan)
        const safeQ = escapeHtmlSafe(userText);
        const safeTopic = escapeHtmlSafe(topic);
        const isWhy = /\b(mengapa|kenapa)\b/.test(lower);
        const isHow = /\b(bagaimana|cara|langkah|tips|strategi|mengajarkan|mengajar)\b/.test(lower);
        const isBenefit = /\b(manfaat|tujuan|fungsi|kegunaan|penting)\b/.test(lower);

        let angleHeading = `Pembahasan Materi: ${safeTopic}`;
        let coreExplanation = `<b>${safeTopic}</b> merupakan bagian penting dalam pembelajaran <b>${targetSubj}</b> di Kelas ${targetCls} yang melatih pemahaman konsep (<i>knowing</i>), keterampilan penerapan nyata (<i>doing</i>), dan kesadaran sikap siswa.`;
        if (isWhy || isBenefit) {
            angleHeading = `Alasan, Tujuan & Manfaat "${safeTopic}"`;
            coreExplanation = `Dalam pembelajaran <b>${targetSubj}</b> (Kelas ${targetCls}), <b>${safeTopic}</b> penting dilakukan karena membantu peserta didik membangun kesiapan konsep dan fisik/mental secara aman, memahami hubungan sebab-akibat secara bermakna, serta mencegah kesalahan prosedur atau cedera/miskonsepsi saat praktik.`;
        } else if (isHow) {
            angleHeading = `Langkah Praktis & Strategi Mengajarkan "${safeTopic}"`;
            coreExplanation = `Untuk mengajarkan <b>${safeTopic}</b> kepada siswa Kelas ${targetCls} secara efektif dan menyenangkan: (1) Awali dengan demonstrasi/contoh konkret yang dekat dengan keseharian anak, (2) Bagi latihan ke dalam tahap sederhana menuju kompleks (<i>scaffolding</i>) berpasangan/kelompok kecil, dan (3) Berikan umpan balik positif langsung sambil siswa merefleksikan keberhasilannya.`;
        }

        return `
            <div class="space-y-2">
                <p class="font-extrabold text-purple-950">💡 ${angleHeading} (Kelas ${targetCls} • ${targetSubj})</p>
                <p class="text-[11px] text-slate-500">Menjawab pertanyaan Anda: <i>"${safeQ}"</i></p>
                <p>${coreExplanation}</p>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-[11.5px]">
                    <p class="font-bold text-slate-800">Rekomendasi Penerapan Cepat di Kelas ${targetCls}:</p>
                    <ul class="list-disc pl-4 space-y-0.5 text-slate-700">
                        <li><b>Pemantik Awal (2 Menit):</b> Tanyakan kepada siswa: <i>"Menurut kalian, apa contoh nyata ${safeTopic} di sekitar sekolah kita dan apa akibatnya jika tidak dilakukan dengan benar?"</i></li>
                        <li><b>Aktivitas Inti:</b> Minta siswa berlatih <b>${safeTopic}</b> secara berkelompok/berpasangan dengan peran bergantian (pelaku &amp; pengamat).</li>
                        <li><b>Cek Pemahaman (Exit Ticket):</b> Minta siswa menuliskan atau menyampaikan 1 poin kunci tentang <b>${safeTopic}</b> yang baru dipelajari.</li>
                    </ul>
                </div>
                <p class="text-[10.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                    💡 <b>Ingin jawaban generatif langsung dari Google Gemini Cloud?</b> Masukkan <b>Gemini API Key</b> pada bar di atas lalu klik <b>Simpan &amp; Hubungkan Gemini</b>.
                </p>
            </div>
        `;
    }

    async function sendTeacherAiMessage(userText) {
        const box = document.getElementById('teacherAiChatBox');
        if (!box) return;
        const safeUserHtml = escapeHtmlSafe(userText);
        box.insertAdjacentHTML('beforeend', `
            <div class="flex justify-end"><div class="bg-blue-600 text-white rounded-2xl rounded-tr-none px-4 py-2.5 max-w-xl font-medium shadow-2xs">${safeUserHtml}</div></div>
        `);
        box.scrollTop = box.scrollHeight;

        const gModel = teacherProfile.geminiModel || 'gemini-4-hydrogen';
        const hasKey = Boolean((teacherProfile.geminiApiKey || '').trim());
        const loadingId = 'ai-loading-' + Date.now();
        box.insertAdjacentHTML('beforeend', `
            <div id="${loadingId}" class="flex items-start gap-3">
                <div class="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                    <i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i>
                </div>
                <div class="bg-white border border-purple-200 rounded-2xl rounded-tl-none px-4 py-3 text-slate-600 italic shadow-2xs">
                    ${hasKey ? `Google Gemini (${gModel}) sedang menyusun jawaban sinkron untuk Anda...` : `Sedang menyiapkan jawaban kontekstual...`}
                </div>
            </div>
        `);
        if (typeof lucide !== 'undefined') lucide.createIcons();
        box.scrollTop = box.scrollHeight;

        let replyHtml = '';
        const lower = userText.toLowerCase();
        const clsSummary = buildLiveClassContextSummary(activeClass);

        if (hasKey) {
            const sysPrompt = `Anda adalah Asisten AI Guru berbasis Google Gemini yang sangat ramah, akurat, dan terstruktur untuk ${teacherProfile.teacherName} di ${teacherProfile.schoolName}.\n`
                + `Konteks Guru Aktif: Mata Pelajaran ${teacherProfile.shortSubject}, Tahun Ajaran ${teacherProfile.academicYear}, Sedang Membuka ${clsSummary.statsText}.\n`
                + `Aturan Wajib: Jawab LANGSUNG dan 100% FOKUS pada pertanyaan atau perintah pengguna (jangan menjawab topik yang tidak ditanyakan). Gunakan Bahasa Indonesia yang jelas, praktis siap pakai di kelas Kurikulum Merdeka & Pembelajaran Mendalam.`;

            const gRes = await callGeminiInteractionsApiIfConfigured(sysPrompt, userText, { useStatefulChat: true, model: gModel });
            if (gRes.ok && gRes.text) {
                let extraActionBtn = '';
                const { topic } = extractTopicAndClassFromQuestion(userText);
                if (/\b(buatkan|susunkan)\b/.test(lower) && /\b(modul ajar|rpp)\b/.test(lower)) {
                    const topicInput = document.getElementById('maTopicInput');
                    if (topicInput && topic.length >= 4) topicInput.value = topic;
                    await generateModulAjarWithAI();
                    extraActionBtn = `<div class="mt-2 pt-2 border-t border-slate-100"><button onclick="switchTab('kurikulum')" class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer inline-flex items-center gap-1.5">✅ Modul Ajar juga Disimpan ke Arsip — Buka &amp; Cetak &gt;</button></div>`;
                } else if (/\b(buatkan|bedah)\b/.test(lower) && /\b(analisis cp|capaian pembelajaran|cp ke tp)\b/.test(lower)) {
                    const cpEl = document.getElementById('cpElementInput');
                    if (cpEl && topic.length >= 4) cpEl.value = topic;
                    await generateCpAnalysisWithAI();
                    extraActionBtn = `<div class="mt-2 pt-2 border-t border-slate-100"><button onclick="switchTab('kurikulum')" class="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer inline-flex items-center gap-1.5">✅ Analisis CP Disimpan ke Arsip — Buka &amp; Cetak &gt;</button></div>`;
                }

                replyHtml = `
                    <div class="space-y-2">
                        <div class="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">⚡ Dijawab oleh Google Gemini (${gRes.model})</span>
                        </div>
                        <div class="space-y-1.5 text-slate-700">${formatAiMarkdownToHtml(gRes.text)}</div>
                        ${extraActionBtn}
                    </div>
                `;
            } else {
                const contextualFallback = await generateSmartContextualTeacherReply(userText);
                replyHtml = `
                    <div class="space-y-2">
                        <div class="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-[10.5px] text-rose-800 font-semibold">
                            ⚠️ Gagal menghubungi Google Gemini API (${escapeHtmlSafe(gRes.errorMessage || 'Periksa API Key / Koneksi')}). Menampilkan jawaban kontekstual lokal:
                        </div>
                        ${contextualFallback}
                    </div>
                `;
            }
        } else {
            await new Promise(r => setTimeout(r, 180));
            const contextual = await generateSmartContextualTeacherReply(userText);
            replyHtml = `
                <div class="space-y-2">
                    <div class="flex items-center justify-between gap-2 pb-1 border-b border-slate-100">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-100 text-purple-800">🧠 Jawaban Kontekstual Sinkron (Siap Cloud ${gModel})</span>
                    </div>
                    ${contextual}
                </div>
            `;
        }

        const loadingEl = document.getElementById(loadingId);
        if (loadingEl) loadingEl.remove();

        box.insertAdjacentHTML('beforeend', `
            <div class="flex items-start gap-3">
                <div class="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0"><i data-lucide="sparkles" class="w-4 h-4"></i></div>
                <div class="bg-white border border-slate-200 rounded-2xl rounded-tl-none p-4 max-w-2xl shadow-2xs text-slate-700 leading-relaxed">${replyHtml}</div>
            </div>
        `);
        if (typeof lucide !== 'undefined') lucide.createIcons();
        box.scrollTop = box.scrollHeight;
    }
