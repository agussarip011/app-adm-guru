    // =========================================================================
    // 12B. MODUL BUKU INDUK REGISTER PESERTA DIDIK (KURIKULUM MERDEKA - SD)
    // =========================================================================
    const BI_SUBJECTS = [
        { key: 'agama', no: 1, name: 'Pendidikan Agama & Budi Pekerti', allowed: ['1', '2', '3', '4', '5', '6'] },
        { key: 'pancasila', no: 2, name: 'Pendidikan Pancasila', allowed: ['1', '2', '3', '4', '5', '6'] },
        { key: 'indo', no: 3, name: 'Bahasa Indonesia', allowed: ['1', '2', '3', '4', '5', '6'] },
        { key: 'mtk', no: 4, name: 'Matematika', allowed: ['1', '2', '3', '4', '5', '6'] },
        { key: 'ipas', no: 5, name: 'Ilmu Pengetahuan Alam & Sosial (IPAS)', sup: '1', allowed: ['3', '4', '5', '6'] },
        { key: 'pjok', no: 6, name: 'Pendidikan Jasmani, Olahraga & Kesehatan', allowed: ['1', '2', '3', '4', '5', '6'] },
        { key: 'seni', no: 7, name: 'Seni dan Budaya', italicNote: '(Rupa/Musik/Tari/Teater)', allowed: ['1', '2', '3', '4', '5', '6'] },
        { key: 'inggris', no: 8, name: 'Bahasa Inggris', sup: '2', allowed: ['3', '4', '5', '6'] },
        { key: 'mulok', no: 9, name: 'Muatan Lokal', italicNote: '(Bahasa Daerah / dll)', allowed: ['1', '2', '3', '4', '5', '6'] },
        { key: 'pilihan', no: 10, name: 'Mapel Pilihan', italicNote: '(misal: Koding & KA)', sup: '3', allowed: ['5', '6'] }
    ];
    const BI_IJAZAH_KEYS = ['agama', 'pancasila', 'indo', 'mtk', 'ipas', 'pjok', 'seni', 'inggris', 'mulok'];
    const BI_SLOT_KEYS = [];
    for (let c = 1; c <= 6; c++) {
        BI_SLOT_KEYS.push(`k${c}s1`, `k${c}s2`);
    }

    let activeBiClass = 'ALL';
    let activeBiStudentId = null;
    let activeBiLembarFilter = 'ALL';
    let biRosterVisible = true;
    let pendingBiPhotoSlot = 'fotoMasuk';
    let parsedBiBulkPhotos = [];
    let parsedBiBioRows = [];
    let parsedBiGradeRows = [];

    function makeBiClassMap(defaultVal = '') {
        return { '1': defaultVal, '2': defaultVal, '3': defaultVal, '4': defaultVal, '5': defaultVal, '6': defaultVal };
    }

    function ensureStudentBukuInduk(s, clsKey = '') {
        if (!s) return null;
        ensureStudentPromotionDates(s);
        if (!s.bukuInduk || typeof s.bukuInduk !== 'object') s.bukuInduk = {};
        const bi = s.bukuInduk;

        const defaults = {
            noInduk: '',
            tahunMasuk: '',
            nik: '',
            noKk: '',
            noRegAkta: '',
            diterimaKelas: clsKey && clsKey !== 'LULUS' ? `Kelas ${clsKey}` : '',
            diterimaTgl: '',
            namaPanggilan: '',
            agama: '',
            kewarganegaraan: 'WNI',
            anakKe: '',
            jumlahSaudara: '',
            bahasa: 'Indonesia',
            alamatJalan: '',
            alamatWilayah: '',
            noHp: '',
            tinggalBersama: 'Orang Tua',
            jarakKm: '',
            transportasi: '',
            penerimaBantuan: '',
            noKip: '',
            golDarah: '',
            riwayatPenyakit: 'Tidak Ada',
            fotoMasuk: '',
            fotoLulus: '',
            catatanKhusus: ''
        };
        Object.keys(defaults).forEach(k => {
            if (bi[k] === undefined || bi[k] === null) bi[k] = defaults[k];
        });

        if (!bi.fisik || typeof bi.fisik !== 'object') bi.fisik = {};
        bi.fisik.tb = { ...makeBiClassMap(''), ...(bi.fisik.tb || {}) };
        bi.fisik.bb = { ...makeBiClassMap(''), ...(bi.fisik.bb || {}) };
        const actClsNum = /^[1-6]$/.test(String(clsKey)) ? String(clsKey) : '';
        if (actClsNum) {
            if (s.heightCm && !bi.fisik.tb[actClsNum]) bi.fisik.tb[actClsNum] = String(s.heightCm);
            if (s.weightKg && !bi.fisik.bb[actClsNum]) bi.fisik.bb[actClsNum] = String(s.weightKg);
        }

        if (!bi.asalPendidikan || typeof bi.asalPendidikan !== 'object') bi.asalPendidikan = {};
        bi.asalPendidikan = {
            jenis: '',
            namaSekolahAsal: '',
            noTglIjazah: '',
            ...bi.asalPendidikan
        };

        const emptyParent = (namaDef = '') => ({
            nama: namaDef, nik: '', ttl: '', pendidikan: '', pekerjaan: '', penghasilan: '', hp: '', status: 'Hidup'
        });
        bi.ayah = { ...emptyParent(s.fatherName || ''), ...(bi.ayah || {}) };
        if (s.fatherName && !bi.ayah.nama) bi.ayah.nama = s.fatherName;
        bi.ibu = { ...emptyParent(s.motherName || ''), ...(bi.ibu || {}) };
        if (s.motherName && !bi.ibu.nama) bi.ibu.nama = s.motherName;
        bi.wali = { nama: '', nik: '', ttl: '', pendidikan: '', pekerjaan: '', penghasilan: '', hp: '', ...(bi.wali || {}) };

        if (!bi.nilai || typeof bi.nilai !== 'object') bi.nilai = {};
        BI_SUBJECTS.forEach(sub => {
            if (!bi.nilai[sub.key] || typeof bi.nilai[sub.key] !== 'object') bi.nilai[sub.key] = {};
            BI_SLOT_KEYS.forEach(sk => {
                if (bi.nilai[sub.key][sk] === undefined || bi.nilai[sub.key][sk] === null) {
                    bi.nilai[sub.key][sk] = '';
                }
            });
        });

        if (!bi.ijazah || typeof bi.ijazah !== 'object') bi.ijazah = {};
        BI_IJAZAH_KEYS.forEach(k => {
            if (bi.ijazah[k] === undefined || bi.ijazah[k] === null) bi.ijazah[k] = '';
        });

        if (!bi.p5 || typeof bi.p5 !== 'object') bi.p5 = {};
        for (let c = 1; c <= 6; c++) {
            const k = String(c);
            bi.p5[k] = { tahun: '', tema: '', capaian: '', ...(bi.p5[k] || {}) };
        }

        ['ekskul1', 'ekskul2', 'sakit', 'izin', 'alpha', 'keputusan'].forEach(field => {
            bi[field] = { ...makeBiClassMap(''), ...(bi[field] || {}) };
        });
        for (let c = 1; c <= 6; c++) {
            const k = String(c);
            if (s.promotionDates[k] && !bi.keputusan[k]) {
                bi.keputusan[k] = k === '6' ? 'Lulus' : 'Naik';
            }
        }

        if (!Array.isArray(bi.prestasi)) bi.prestasi = [];
        while (bi.prestasi.length < 3) {
            bi.prestasi.push({ tahun: '', jenis: '', tingkat: '', ket: '' });
        }

        if (!bi.keluar || typeof bi.keluar !== 'object') bi.keluar = {};
        bi.keluar = {
            jenis: String(clsKey) === 'LULUS' ? 'LULUS' : '',
            tglLulus: s.graduatedDate || '',
            noIjazah: '',
            lanjutSmp: '',
            pindahKelasTgl: '',
            pindahKe: '',
            alasanPindah: '',
            putusTgl: '',
            putusKet: '',
            ...bi.keluar
        };
        if (String(clsKey) === 'LULUS' && !bi.keluar.jenis) bi.keluar.jenis = 'LULUS';
        if (s.graduatedDate && !bi.keluar.tglLulus) bi.keluar.tglLulus = s.graduatedDate;

        return bi;
    }

    function mergeDapodikExtraIntoBukuInduk(s, extra, clsKey = '') {
        if (!s || !extra || typeof extra !== 'object') return;
        const bi = ensureStudentBukuInduk(s, clsKey);
        const clsStr = /^[1-6]$/.test(String(clsKey)) ? String(clsKey) : '';
        const cleanVal = (v) => String(v ?? '').replace(/â€“|â€”/g, '–').replace(/\s+/g, ' ').trim();
        const isBlankOrPlaceholder = (v) => {
            const t = cleanVal(v);
            return !t || t === '-' || t === '--';
        };
        const cleanParentYear = (v) => {
            const m = String(v ?? '').trim().match(/^(\d{4})$/);
            if (!m) return '';
            const y = Number(m[1]);
            return (y >= 1930 && y <= 2020) ? String(y) : '';
        };
        const setIf = (obj, prop, val, allowReplacePlaceholder = true) => {
            const v = cleanVal(val);
            if (!v || v === '-') return;
            const cur = cleanVal(obj[prop]);
            if (!cur || (allowReplacePlaceholder && isBlankOrPlaceholder(cur))) {
                obj[prop] = v;
            }
        };

        setIf(bi, 'noInduk', extra.noInduk || s.nis);
        setIf(bi, 'tahunMasuk', extra.tahunMasuk);
        if (extra.diterimaKelas && (!bi.diterimaKelas || bi.diterimaKelas === `Kelas ${clsStr}`)) {
            bi.diterimaKelas = cleanVal(extra.diterimaKelas);
        }
        setIf(bi, 'diterimaTgl', extra.diterimaTgl || extra.tanggalMasuk);
        setIf(bi, 'namaPanggilan', extra.namaPanggilan);
        setIf(bi, 'nik', String(extra.nik || '').replace(/\s+/g, ''));
        setIf(bi, 'noKk', String(extra.noKk || '').replace(/\s+/g, ''));
        setIf(bi, 'noRegAkta', extra.noRegAkta);
        setIf(bi, 'agama', extra.agama);
        setIf(bi, 'anakKe', extra.anakKe);
        setIf(bi, 'jumlahSaudara', extra.jumlahSaudara);
        const nextJalan = cleanVal(extra.alamatJalan);
        if (nextJalan && (!bi.alamatJalan || isBlankOrPlaceholder(bi.alamatJalan) || (nextJalan.length > bi.alamatJalan.length && nextJalan.toLowerCase().includes(bi.alamatJalan.toLowerCase())))) {
            bi.alamatJalan = nextJalan;
        }
        const nextWil = cleanVal(extra.alamatWilayah || adminData?.schoolMeta?.defaultAlamatWilayah);
        const defSchWil = cleanVal(adminData?.schoolMeta?.defaultAlamatWilayah);
        if (nextWil && (!bi.alamatWilayah || isBlankOrPlaceholder(bi.alamatWilayah) || (bi.alamatWilayah === defSchWil && nextWil !== defSchWil) || (extra.alamatWilayah && !/\d{5}/.test(bi.alamatWilayah) && /\d{5}/.test(nextWil)))) {
            bi.alamatWilayah = nextWil;
        }
        setIf(bi, 'noHp', extra.noHp);
        if (extra.tinggalBersama) {
            if (!bi.tinggalBersama || bi.tinggalBersama === 'Orang Tua') bi.tinggalBersama = cleanVal(extra.tinggalBersama);
        }
        setIf(bi, 'jarakKm', extra.jarakKm);
        setIf(bi, 'transportasi', extra.transportasi);
        if (extra.penerimaKip) {
            const rawKip = String(extra.penerimaKip).toLowerCase();
            const isYa = rawKip === 'ya' || rawKip === '1' || rawKip === 'true';
            if (!bi.penerimaBantuan || (isYa && bi.penerimaBantuan === 'Tidak' && !bi.noKip)) {
                bi.penerimaBantuan = isYa ? 'Ya' : 'Tidak';
            }
        }
        setIf(bi, 'noKip', extra.noKip);
        if (extra.kebutuhanKhusus) {
            const kh = /^tidak\s*ada$/i.test(cleanVal(extra.kebutuhanKhusus)) ? 'Tidak Ada' : cleanVal(extra.kebutuhanKhusus);
            if (kh && (!bi.riwayatPenyakit || bi.riwayatPenyakit === 'Tidak Ada')) {
                bi.riwayatPenyakit = kh;
            }
        }
        if (clsStr) {
            if (s.heightCm) bi.fisik.tb[clsStr] = String(s.heightCm);
            if (s.weightKg) bi.fisik.bb[clsStr] = String(s.weightKg);
            const acadYear = String(teacherProfile?.academicYear || '').match(/(20\d{2}\/20\d{2})/)?.[1] || '';
            if (acadYear && bi.p5[clsStr] && !bi.p5[clsStr].tahun) bi.p5[clsStr].tahun = acadYear;
        }
        if (extra.sekolahAsal) {
            setIf(bi.asalPendidikan, 'namaSekolahAsal', extra.sekolahAsal);
        }
        if (extra.noTglIjazah) {
            setIf(bi.asalPendidikan, 'noTglIjazah', extra.noTglIjazah);
        }
        if (extra.asalJenis && (!bi.asalPendidikan.jenis || (bi.asalPendidikan.jenis === 'RUMAH' && extra.asalJenis !== 'RUMAH'))) {
            bi.asalPendidikan.jenis = extra.asalJenis;
        } else if (extra.sekolahAsal && !bi.asalPendidikan.jenis) {
            bi.asalPendidikan.jenis = /\b(tk|ra|paud|kb|sps|tpa)\b|kelompok bermain|taman kanak|raudhatul/i.test(extra.sekolahAsal) ? 'TK' : 'PINDAHAN';
        }

        // Data Orang Tua & Wali (termasuk auto-deteksi status Meninggal & pembersihan tahun lahir / mojibake)
        if (s.fatherName) setIf(bi.ayah, 'nama', s.fatherName);
        setIf(bi.ayah, 'nik', String(extra.ayahNik || '').replace(/\s+/g, ''));
        if (bi.ayah.ttl === '0' || bi.ayah.ttl === '1900') bi.ayah.ttl = '';
        setIf(bi.ayah, 'ttl', cleanParentYear(extra.ayahTtl));
        setIf(bi.ayah, 'pendidikan', extra.ayahPendidikan);
        if (extra.ayahPekerjaan) {
            if (/meninggal/i.test(extra.ayahPekerjaan)) {
                bi.ayah.status = 'Meninggal';
                bi.ayah.pekerjaan = '-';
            } else {
                setIf(bi.ayah, 'pekerjaan', extra.ayahPekerjaan);
            }
        }
        if (extra.ayahStatus === 'Meninggal') bi.ayah.status = 'Meninggal';
        if (bi.ayah.penghasilan && /â€/.test(bi.ayah.penghasilan)) bi.ayah.penghasilan = cleanVal(bi.ayah.penghasilan);
        setIf(bi.ayah, 'penghasilan', extra.ayahPenghasilan);
        setIf(bi.ayah, 'hp', extra.ayahHp || extra.noHp);

        if (s.motherName) setIf(bi.ibu, 'nama', s.motherName);
        setIf(bi.ibu, 'nik', String(extra.ibuNik || '').replace(/\s+/g, ''));
        if (bi.ibu.ttl === '0' || bi.ibu.ttl === '1900') bi.ibu.ttl = '';
        setIf(bi.ibu, 'ttl', cleanParentYear(extra.ibuTtl));
        setIf(bi.ibu, 'pendidikan', extra.ibuPendidikan);
        if (extra.ibuPekerjaan) {
            if (/meninggal/i.test(extra.ibuPekerjaan)) {
                bi.ibu.status = 'Meninggal';
                bi.ibu.pekerjaan = '-';
            } else {
                setIf(bi.ibu, 'pekerjaan', extra.ibuPekerjaan);
            }
        }
        if (extra.ibuStatus === 'Meninggal') bi.ibu.status = 'Meninggal';
        if (bi.ibu.penghasilan && /â€/.test(bi.ibu.penghasilan)) bi.ibu.penghasilan = cleanVal(bi.ibu.penghasilan);
        setIf(bi.ibu, 'penghasilan', extra.ibuPenghasilan);
        setIf(bi.ibu, 'hp', extra.ibuHp || extra.noHp);

        // Hanya isi Data Wali jika nama wali benar-benar ada (cegah default sampah Dapodik "Tidak sekolah" / "< Rp1.000.000")
        const cleanWaliNama = cleanVal(extra.waliNama);
        if (cleanWaliNama) {
            setIf(bi.wali, 'nama', cleanWaliNama);
            setIf(bi.wali, 'nik', String(extra.waliNik || '').replace(/\s+/g, ''));
            setIf(bi.wali, 'ttl', cleanParentYear(extra.waliTtl));
            setIf(bi.wali, 'pendidikan', extra.waliPendidikan);
            setIf(bi.wali, 'pekerjaan', extra.waliPekerjaan);
            setIf(bi.wali, 'penghasilan', extra.waliPenghasilan);
        } else if (!cleanVal(bi.wali.nama)) {
            if (bi.wali.pendidikan === 'Tidak sekolah') bi.wali.pendidikan = '';
            if (bi.wali.penghasilan === '< Rp1.000.000') bi.wali.penghasilan = '';
            if (bi.wali.ttl === '0' || bi.wali.ttl === '1900') bi.wali.ttl = '';
        }
    }

    function getBiStudentsEntries(clsVal = activeBiClass) {
        const key = String(clsVal || 'ALL');
        const allowed = typeof getAllowedClasses === 'function' ? getAllowedClasses() : ['1', '2', '3', '4', '5', '6'];
        if (key === 'LULUS') {
            return (Array.isArray(graduatedStudents) ? graduatedStudents : []).map(s => ({ cls: 'LULUS', ref: s }));
        }
        if (key === 'ALL') {
            const out = [];
            allowed.forEach(c => {
                (Array.isArray(studentsByClass[String(c)]) ? studentsByClass[String(c)] : []).forEach(s => {
                    out.push({ cls: String(c), ref: s });
                });
            });
            return out;
        }
        return (Array.isArray(studentsByClass[key]) ? studentsByClass[key] : []).map(s => ({ cls: key, ref: s }));
    }

    function getBiStudentsList(clsVal = activeBiClass) {
        return getBiStudentsEntries(clsVal).map(e => e.ref);
    }

    function getBiCurrentEntry() {
        const entries = getBiStudentsEntries(activeBiClass);
        if (entries.length === 0) return null;
        let found = entries.find(item => item.ref.id === activeBiStudentId);
        if (!found) {
            found = entries[0];
            activeBiStudentId = found.ref.id;
        }
        return found;
    }

    function getBiCurrentStudent() {
        const entry = getBiCurrentEntry();
        return entry ? entry.ref : null;
    }

    function mapActiveSubjectToBiKey() {
        const subj = String(teacherProfile?.shortSubject || '').toLowerCase();
        if (subj.includes('agama') || subj.includes('pai')) return 'agama';
        if (subj.includes('pancasila') || subj.includes('pkn') || subj.includes('ppkn')) return 'pancasila';
        if (subj.includes('indonesia')) return 'indo';
        if (subj.includes('matematika') || subj.includes('mtk')) return 'mtk';
        if (subj.includes('ipas') || subj.includes('ipa')) return 'ipas';
        if (subj.includes('pjok') || subj.includes('penjas')) return 'pjok';
        if (subj.includes('seni') || subj.includes('sbdp')) return 'seni';
        if (subj.includes('inggris')) return 'inggris';
        if (subj.includes('mulok') || subj.includes('daerah') || subj.includes('sunda') || subj.includes('jawa')) return 'mulok';
        return '';
    }

    function computeBiGradeColumnStats(bi, slotKey) {
        const clsNum = String((slotKey.match(/^k([1-6])/) || ['', '1'])[1]);
        let sum = 0;
        let count = 0;
        BI_SUBJECTS.forEach(sub => {
            if (!sub.allowed.includes(clsNum)) return;
            const raw = bi?.nilai?.[sub.key]?.[slotKey];
            if (raw !== '' && raw !== null && raw !== undefined && !isNaN(Number(raw))) {
                sum += Number(raw);
                count++;
            }
        });
        return {
            sumText: count > 0 ? String(Math.round(sum * 10) / 10) : '',
            avgText: count > 0 ? (sum / count).toFixed(1) : ''
        };
    }

    function computeBiIjazahAvg(bi) {
        let sum = 0;
        let count = 0;
        BI_IJAZAH_KEYS.forEach(k => {
            const raw = bi?.ijazah?.[k];
            if (raw !== '' && raw !== null && raw !== undefined && !isNaN(Number(raw))) {
                sum += Number(raw);
                count++;
            }
        });
        return count > 0 ? (sum / count).toFixed(2) : '';
    }

    function computeBiCompletenessPct(s, clsKey) {
        const bi = ensureStudentBukuInduk(s, clsKey);
        const checks = [
            Boolean(s.name),
            Boolean(s.nis || s.nisn),
            Boolean(bi.nik),
            Boolean(s.birthPlace && s.birthDate),
            Boolean(bi.alamatJalan || bi.alamatWilayah),
            Boolean(bi.ayah?.nama),
            Boolean(bi.ibu?.nama),
            Boolean(bi.fotoMasuk),
            BI_SLOT_KEYS.some(sk => BI_SUBJECTS.some(sub => String(bi.nilai?.[sub.key]?.[sk] || '').trim() !== ''))
        ];
        const done = checks.filter(Boolean).length;
        return Math.round((done / checks.length) * 100);
    }

    function getSchoolAddressTextForBi() {
        const kop = typeof getNormalizedKopFields === 'function' ? getNormalizedKopFields() : {};
        return kop.address || adminData?.schoolMeta?.address || 'Jl. .................................................';
    }

    function renderBiCheck(checked, label, onclickExpr, isExportMode = false) {
        const box = `<span class="bi-box-check">${checked ? '✓' : '&nbsp;'}</span>`;
        if (isExportMode) {
            return `<span style="display:inline-block;margin-right:10px;white-space:nowrap;">${box} ${label}</span>`;
        }
        return `<button type="button" onclick="${onclickExpr}" class="bi-check-btn">${box}<span>${label}</span></button>`;
    }

    function renderBiTextInput(val, onChangeExpr, opts = {}) {
        const vStr = String(val === undefined || val === null ? '' : val);
        if (opts.exportMode) {
            const extraCls = [
                opts.center ? 'text-center' : '',
                opts.bold ? 'text-bold' : '',
                opts.syncCls || ''
            ].filter(Boolean).join(' ');
            const htmlVal = opts.htmlRaw ? vStr : escapeHtmlSafe(vStr);
            return `<span class="${extraCls}">${htmlVal || '&nbsp;'}</span>`;
        }
        const clsList = [
            'bi-input',
            opts.center ? 'bi-input-center' : '',
            opts.bold ? 'bi-input-bold' : '',
            opts.syncCls || ''
        ].filter(Boolean).join(' ');
        const ph = opts.placeholder ? ` placeholder="${escapeHtmlSafe(opts.placeholder)}"` : '';
        const typ = opts.type || 'text';
        const oninputAttr = opts.liveSync ? ` oninput="${opts.liveSync}"` : '';
        return `<input type="${typ}" value="${escapeHtmlSafe(vStr)}"${ph} onchange="${onChangeExpr}"${oninputAttr} class="${clsList}">`;
    }

    function buildBukuIndukPagesHtml(s, clsKey, options = {}) {
        const isExport = Boolean(options.exportMode);
        const paperSize = options.paperSize || document.getElementById('biPaperSizeSelect')?.value || 'F4';
        const lembarFilter = options.lembarFilter || activeBiLembarFilter || 'ALL';
        const pageCls = paperSize === 'A4' ? 'bi-page size-a4' : 'bi-page';

        const bi = ensureStudentBukuInduk(s, clsKey);
        const kop = typeof getNormalizedKopFields === 'function' ? getNormalizedKopFields() : {};
        const schoolName = kop.schoolName || teacherProfile.schoolName || 'SD Negeri .................................';
        const npsn = adminData?.schoolMeta?.npsn || kop.npsn || '-';
        const schoolAddr = getSchoolAddressTextForBi();
        const signCity = adminData?.schoolMeta?.signCity || '.........................';
        const principalName = teacherProfile.principalName || '............................................................';
        const principalNip = teacherProfile.principalNip || '....................................................';

        const isL = String(s.gender || '').toUpperCase() === 'L';
        const isP = String(s.gender || '').toUpperCase() === 'P';
        const ttlCombined = (s.birthPlace || s.birthDate) ? `${s.birthPlace || '-'}, ${s.birthDate || '-'}` : '';

        const photoBoxHtml = (slot, caption) => {
            const dataUrl = bi[slot] || '';
            if (isExport) {
                if (dataUrl) {
                    return `<div class="bi-photo-box"><img src="${dataUrl}" alt="${escapeHtmlSafe(caption)}" style="width:30mm;height:38mm;object-fit:cover;display:block;"></div>`;
                }
                return `<div class="bi-photo-box">Pas Foto<br>3 × 4 cm<br>(${escapeHtmlSafe(caption)})</div>`;
            }
            if (dataUrl) {
                return `
                    <div class="space-y-1">
                        <div class="bi-photo-box" onclick="triggerBiSinglePhotoUpload('${slot}')" title="Klik untuk ganti pas foto 3×4 cm">
                            <img src="${dataUrl}" alt="${escapeHtmlSafe(caption)}">
                        </div>
                        <div class="flex items-center justify-center gap-1.5 text-[10px]">
                            <button type="button" onclick="triggerBiSinglePhotoUpload('${slot}')" class="text-sky-700 font-bold hover:underline cursor-pointer">Ganti</button>
                            <span class="text-slate-300">|</span>
                            <button type="button" onclick="clearBiPhoto('${slot}')" class="text-rose-600 font-bold hover:underline cursor-pointer">Hapus</button>
                        </div>
                    </div>
                `;
            }
            return `
                <div class="bi-photo-box" onclick="triggerBiSinglePhotoUpload('${slot}')" title="Klik untuk upload Pas Foto 3×4 cm">
                    <span style="font-weight:700;color:#0f172a;">+ Upload Foto</span>
                    <span>3 × 4 cm</span>
                    <span>(${escapeHtmlSafe(caption)})</span>
                </div>
            `;
        };

        const pages = [];

        if (lembarFilter === 'ALL' || lembarFilter === '1') {
            pages.push(`
                <div class="${pageCls}">
                    <div class="bi-header">
                        <h1>BUKU INDUK REGISTER PESERTA DIDIK</h1>
                        <h2>KURIKULUM MERDEKA — JENJANG SEKOLAH DASAR (FASE A, B, DAN C)</h2>
                    </div>

                    <table class="bi-table">
                        <colgroup>
                            <col style="width:24%;"><col style="width:38%;"><col style="width:14%;"><col style="width:24%;">
                        </colgroup>
                        <tr>
                            <td><b>Nama Satuan Pendidikan</b></td>
                            <td><b>${escapeHtmlSafe(schoolName)}</b></td>
                            <td><b>NPSN</b></td>
                            <td>${escapeHtmlSafe(npsn)}</td>
                        </tr>
                        <tr>
                            <td><b>Alamat Sekolah</b></td>
                            <td colspan="3">${escapeHtmlSafe(schoolAddr)}</td>
                        </tr>
                    </table>

                    <div class="bi-lembar-badge">
                        <span>LEMBAR 1: IDENTITAS PESERTA DIDIK</span>
                        <span style="font-size:8.2pt;display:inline-flex;align-items:center;gap:6px;">
                            <span>No. Induk:</span>
                            <span style="display:inline-block;width:65px;border-bottom:1px dotted #000;">${renderBiTextInput(bi.noInduk, `updateBiField('noInduk', this.value)`, { exportMode: isExport, center: true, placeholder: '001' })}</span>
                            <span>| Tahun Masuk:</span>
                            <span style="display:inline-block;width:78px;border-bottom:1px dotted #000;">${renderBiTextInput(bi.tahunMasuk, `updateBiField('tahunMasuk', this.value)`, { exportMode: isExport, center: true, placeholder: '2026/2027' })}</span>
                        </span>
                    </div>

                    <table class="bi-table">
                        <colgroup><col style="width:29%;"><col style="width:47%;"><col style="width:24%;"></colgroup>
                        <tr>
                            <td><b>Nomor Induk Siswa (NIS)</b></td>
                            <td>${renderBiTextInput(s.nis, `updateBiCoreField('nis', this.value)`, { exportMode: isExport, bold: true, liveSync: `syncBiInlineText('.bi-sync-nis', this.value)` })}</td>
                            <td rowspan="5" style="text-align:center;vertical-align:middle;">${photoBoxHtml('fotoMasuk', 'Saat Masuk')}</td>
                        </tr>
                        <tr>
                            <td><b>Nomor Induk Siswa Nasional (NISN)</b></td>
                            <td>${renderBiTextInput(s.nisn, `updateBiCoreField('nisn', this.value)`, { exportMode: isExport, bold: true, liveSync: `syncBiInlineText('.bi-sync-nisn', this.value)` })}</td>
                        </tr>
                        <tr>
                            <td><b>NIK / No. Kartu Keluarga (KK)</b></td>
                            <td>
                                <div style="display:flex;gap:4px;align-items:center;">
                                    <span style="flex:1;">${renderBiTextInput(bi.nik, `updateBiField('nik', this.value)`, { exportMode: isExport, placeholder: 'NIK Siswa (16 digit)' })}</span>
                                    <span>/</span>
                                    <span style="flex:1;">${renderBiTextInput(bi.noKk, `updateBiField('noKk', this.value)`, { exportMode: isExport, placeholder: 'No. KK' })}</span>
                                </div>
                            </td>
                        </tr>
                        <tr>
                            <td><b>No. Registrasi Akta Lahir</b></td>
                            <td>${renderBiTextInput(bi.noRegAkta, `updateBiField('noRegAkta', this.value)`, { exportMode: isExport, placeholder: 'Nomor Akta Kelahiran' })}</td>
                        </tr>
                        <tr>
                            <td><b>Diterima di Kelas / Tanggal</b></td>
                            <td>
                                <div style="display:flex;gap:4px;align-items:center;">
                                    <span style="width:72px;">${renderBiTextInput(bi.diterimaKelas, `updateBiField('diterimaKelas', this.value)`, { exportMode: isExport, placeholder: 'Kelas 1' })}</span>
                                    <span>| Tgl:</span>
                                    <span style="flex:1;">${renderBiTextInput(bi.diterimaTgl, `updateBiField('diterimaTgl', this.value)`, { exportMode: isExport, placeholder: 'dd/mm/yyyy' })}</span>
                                </div>
                            </td>
                        </tr>
                    </table>

                    <div class="bi-section-title">A. Keterangan Pribadi Peserta Didik</div>
                    <table class="bi-table">
                        <colgroup><col style="width:5%;"><col style="width:35%;"><col style="width:60%;"></colgroup>
                        <tr>
                            <td style="text-align:center;">1</td>
                            <td>Nama Lengkap <i>(sesuai Akta/Ijazah TK)</i></td>
                            <td>${renderBiTextInput(s.name, `updateBiCoreField('name', this.value)`, { exportMode: isExport, bold: true, liveSync: `syncBiInlineText('.bi-sync-name', this.value)` })}</td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">2</td>
                            <td>Nama Panggilan</td>
                            <td>${renderBiTextInput(bi.namaPanggilan, `updateBiField('namaPanggilan', this.value)`, { exportMode: isExport })}</td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">3</td>
                            <td>Jenis Kelamin</td>
                            <td>
                                ${renderBiCheck(isL, 'Laki-laki', `updateBiCoreField('gender', 'L'); renderBukuIndukModule();`, isExport)}
                                ${renderBiCheck(isP, 'Perempuan', `updateBiCoreField('gender', 'P'); renderBukuIndukModule();`, isExport)}
                            </td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">4</td>
                            <td>Tempat, Tanggal Lahir</td>
                            <td>
                                ${isExport ? escapeHtmlSafe(ttlCombined) : `
                                <div style="display:flex;gap:4px;align-items:center;">
                                    <span style="flex:1;">${renderBiTextInput(s.birthPlace, `updateBiCoreField('birthPlace', this.value)`, { placeholder: 'Tempat lahir' })}</span>
                                    <span>,</span>
                                    <span style="flex:1;">${renderBiTextInput(s.birthDate, `updateBiCoreField('birthDate', this.value)`, { placeholder: 'dd/mm/yyyy' })}</span>
                                </div>`}
                            </td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">5</td>
                            <td>Agama &amp; Kewarganegaraan</td>
                            <td>
                                ${isExport ? escapeHtmlSafe(`Agama: ${bi.agama || '-'} | Kewarganegaraan: ${bi.kewarganegaraan || 'WNI'}`) : `
                                <div style="display:flex;gap:4px;align-items:center;">
                                    <span>Agama:</span>
                                    <span style="flex:1;">${renderBiTextInput(bi.agama, `updateBiField('agama', this.value)`, { placeholder: 'Islam/Kristen/...' })}</span>
                                    <span>| Warganegara:</span>
                                    <span style="width:65px;">${renderBiTextInput(bi.kewarganegaraan, `updateBiField('kewarganegaraan', this.value)`, { placeholder: 'WNI' })}</span>
                                </div>`}
                            </td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">6</td>
                            <td>Anak ke- / Jumlah Saudara Kandung</td>
                            <td>
                                ${isExport ? escapeHtmlSafe(`Anak ke- ${bi.anakKe || '...'} dari ${bi.jumlahSaudara || '...'} bersaudara`) : `
                                <div style="display:flex;gap:4px;align-items:center;">
                                    <span>Anak ke-</span>
                                    <span style="width:45px;">${renderBiTextInput(bi.anakKe, `updateBiField('anakKe', this.value)`, { center: true, placeholder: '1' })}</span>
                                    <span>dari</span>
                                    <span style="width:45px;">${renderBiTextInput(bi.jumlahSaudara, `updateBiField('jumlahSaudara', this.value)`, { center: true, placeholder: '2' })}</span>
                                    <span>saudara kandung</span>
                                </div>`}
                            </td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">7</td>
                            <td>Bahasa Sehari-hari di Rumah</td>
                            <td>${renderBiTextInput(bi.bahasa, `updateBiField('bahasa', this.value)`, { exportMode: isExport, placeholder: 'Indonesia / Daerah' })}</td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">8</td>
                            <td>Alamat Lengkap <i>(Jalan/Dusun, RT/RW)</i></td>
                            <td>${renderBiTextInput(bi.alamatJalan, `updateBiField('alamatJalan', this.value)`, { exportMode: isExport })}</td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">9</td>
                            <td>Desa/Kelurahan, Kecamatan, Kab./Kota</td>
                            <td>${renderBiTextInput(bi.alamatWilayah, `updateBiField('alamatWilayah', this.value)`, { exportMode: isExport })}</td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">10</td>
                            <td>Nomor Telepon / WhatsApp Aktif</td>
                            <td>${renderBiTextInput(bi.noHp, `updateBiField('noHp', this.value)`, { exportMode: isExport })}</td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">11</td>
                            <td>Tinggal Bersama &amp; Jarak ke Sekolah</td>
                            <td>
                                ${isExport ? escapeHtmlSafe(`${bi.tinggalBersama || 'Orang Tua'} | Jarak: ${bi.jarakKm || '-'} km | Transportasi: ${bi.transportasi || '-'}`) : `
                                <div style="display:flex;gap:4px;align-items:center;">
                                    <span style="flex:1;">${renderBiTextInput(bi.tinggalBersama, `updateBiField('tinggalBersama', this.value)`, { placeholder: 'Orang Tua' })}</span>
                                    <span>|</span>
                                    <span style="width:52px;">${renderBiTextInput(bi.jarakKm, `updateBiField('jarakKm', this.value)`, { center: true, placeholder: '1 km' })}</span>
                                    <span>|</span>
                                    <span style="flex:1;">${renderBiTextInput(bi.transportasi, `updateBiField('transportasi', this.value)`, { placeholder: 'Jalan kaki/Motor' })}</span>
                                </div>`}
                            </td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">12</td>
                            <td>Penerima Bantuan <i>(KIP / PIP / PKH)</i></td>
                            <td>
                                ${renderBiCheck(bi.penerimaBantuan === 'Tidak', 'Tidak', `updateBiField('penerimaBantuan', 'Tidak'); renderBukuIndukModule();`, isExport)}
                                ${renderBiCheck(bi.penerimaBantuan === 'Ya', 'Ya', `updateBiField('penerimaBantuan', 'Ya'); renderBukuIndukModule();`, isExport)}
                                <span style="display:inline-block;width:150px;">${renderBiTextInput(bi.noKip, `updateBiField('noKip', this.value)`, { exportMode: isExport, placeholder: 'No. KIP/PIP (jika Ya)' })}</span>
                            </td>
                        </tr>
                    </table>

                    <div class="bi-section-title">B. Keterangan Kesehatan, Jasmani, dan Perkembangan Fisik</div>
                    <table class="bi-table">
                        <colgroup>
                            <col style="width:28%;"><col style="width:12%;"><col style="width:10%;"><col style="width:10%;"><col style="width:10%;"><col style="width:10%;"><col style="width:10%;"><col style="width:10%;">
                        </colgroup>
                        <tr>
                            <td colspan="2"><b>Golongan Darah:</b> <span style="display:inline-block;width:55px;">${renderBiTextInput(bi.golDarah, `updateBiField('golDarah', this.value)`, { exportMode: isExport, center: true, placeholder: 'A/B/AB/O' })}</span></td>
                            <td colspan="6"><b>Riwayat Penyakit / Keb. Khusus:</b> <span style="display:inline-block;width:58%;">${renderBiTextInput(bi.riwayatPenyakit, `updateBiField('riwayatPenyakit', this.value)`, { exportMode: isExport })}</span></td>
                        </tr>
                        <tr>
                            <th colspan="2">Aspek Perkembangan Fisik</th>
                            <th>Kls 1</th><th>Kls 2</th><th>Kls 3</th><th>Kls 4</th><th>Kls 5</th><th>Kls 6</th>
                        </tr>
                        <tr>
                            <td colspan="2">Tinggi Badan (cm)</td>
                            ${['1', '2', '3', '4', '5', '6'].map(c => `<td style="text-align:center;">${renderBiTextInput(bi.fisik.tb[c], `updateBiField('fisik.tb.${c}', this.value)`, { exportMode: isExport, center: true })}</td>`).join('')}
                        </tr>
                        <tr>
                            <td colspan="2">Berat Badan (kg)</td>
                            ${['1', '2', '3', '4', '5', '6'].map(c => `<td style="text-align:center;">${renderBiTextInput(bi.fisik.bb[c], `updateBiField('fisik.bb.${c}', this.value)`, { exportMode: isExport, center: true })}</td>`).join('')}
                        </tr>
                    </table>

                    <div class="bi-section-title">C. Keterangan Pendidikan Sebelumnya</div>
                    <table class="bi-table">
                        <colgroup><col style="width:30%;"><col style="width:70%;"></colgroup>
                        <tr>
                            <td>Asal Pendidikan / Nama Lembaga</td>
                            <td>
                                ${renderBiCheck(bi.asalPendidikan.jenis === 'TK', 'TK/RA/PAUD', `updateBiField('asalPendidikan.jenis', 'TK'); renderBukuIndukModule();`, isExport)}
                                ${renderBiCheck(bi.asalPendidikan.jenis === 'RUMAH', 'Rumah', `updateBiField('asalPendidikan.jenis', 'RUMAH'); renderBukuIndukModule();`, isExport)}
                                ${renderBiCheck(bi.asalPendidikan.jenis === 'PINDAHAN', 'Pindahan SD', `updateBiField('asalPendidikan.jenis', 'PINDAHAN'); renderBukuIndukModule();`, isExport)}
                                <span style="display:inline-block;width:190px;">${renderBiTextInput(bi.asalPendidikan.namaSekolahAsal, `updateBiField('asalPendidikan.namaSekolahAsal', this.value)`, { exportMode: isExport, placeholder: 'Nama TK/PAUD/SD asal' })}</span>
                            </td>
                        </tr>
                        <tr>
                            <td>No. &amp; Tgl Ijazah TK / Surat Pindah</td>
                            <td>${renderBiTextInput(bi.asalPendidikan.noTglIjazah, `updateBiField('asalPendidikan.noTglIjazah', this.value)`, { exportMode: isExport })}</td>
                        </tr>
                    </table>

                    <div class="bi-section-title">D. Keterangan Orang Tua Kandung / Wali</div>
                    <table class="bi-table">
                        <colgroup><col style="width:22%;"><col style="width:26%;"><col style="width:26%;"><col style="width:26%;"></colgroup>
                        <tr>
                            <th>Uraian</th><th>Ayah Kandung</th><th>Ibu Kandung</th><th>Wali <i>(Opsional)</i></th>
                        </tr>
                        <tr>
                            <td>Nama Lengkap</td>
                            <td>${renderBiTextInput(bi.ayah.nama, `updateBiField('ayah.nama', this.value)`, { exportMode: isExport, bold: true })}</td>
                            <td>${renderBiTextInput(bi.ibu.nama, `updateBiField('ibu.nama', this.value)`, { exportMode: isExport, bold: true })}</td>
                            <td>${renderBiTextInput(bi.wali.nama, `updateBiField('wali.nama', this.value)`, { exportMode: isExport })}</td>
                        </tr>
                        <tr>
                            <td>NIK</td>
                            <td>${renderBiTextInput(bi.ayah.nik, `updateBiField('ayah.nik', this.value)`, { exportMode: isExport })}</td>
                            <td>${renderBiTextInput(bi.ibu.nik, `updateBiField('ibu.nik', this.value)`, { exportMode: isExport })}</td>
                            <td>${renderBiTextInput(bi.wali.nik, `updateBiField('wali.nik', this.value)`, { exportMode: isExport })}</td>
                        </tr>
                        <tr>
                            <td>Tempat / Tahun Lahir</td>
                            <td>${renderBiTextInput(bi.ayah.ttl, `updateBiField('ayah.ttl', this.value)`, { exportMode: isExport })}</td>
                            <td>${renderBiTextInput(bi.ibu.ttl, `updateBiField('ibu.ttl', this.value)`, { exportMode: isExport })}</td>
                            <td>${renderBiTextInput(bi.wali.ttl, `updateBiField('wali.ttl', this.value)`, { exportMode: isExport })}</td>
                        </tr>
                        <tr>
                            <td>Pendidikan Terakhir</td>
                            <td>${renderBiTextInput(bi.ayah.pendidikan, `updateBiField('ayah.pendidikan', this.value)`, { exportMode: isExport })}</td>
                            <td>${renderBiTextInput(bi.ibu.pendidikan, `updateBiField('ibu.pendidikan', this.value)`, { exportMode: isExport })}</td>
                            <td>${renderBiTextInput(bi.wali.pendidikan, `updateBiField('wali.pendidikan', this.value)`, { exportMode: isExport })}</td>
                        </tr>
                        <tr>
                            <td>Pekerjaan</td>
                            <td>${renderBiTextInput(bi.ayah.pekerjaan, `updateBiField('ayah.pekerjaan', this.value)`, { exportMode: isExport })}</td>
                            <td>${renderBiTextInput(bi.ibu.pekerjaan, `updateBiField('ibu.pekerjaan', this.value)`, { exportMode: isExport })}</td>
                            <td>${renderBiTextInput(bi.wali.pekerjaan, `updateBiField('wali.pekerjaan', this.value)`, { exportMode: isExport })}</td>
                        </tr>
                        <tr>
                            <td>Penghasilan / Bulan</td>
                            <td>${renderBiTextInput(bi.ayah.penghasilan, `updateBiField('ayah.penghasilan', this.value)`, { exportMode: isExport })}</td>
                            <td>${renderBiTextInput(bi.ibu.penghasilan, `updateBiField('ibu.penghasilan', this.value)`, { exportMode: isExport })}</td>
                            <td>${renderBiTextInput(bi.wali.penghasilan, `updateBiField('wali.penghasilan', this.value)`, { exportMode: isExport })}</td>
                        </tr>
                        <tr>
                            <td>No. HP / WhatsApp</td>
                            <td>${renderBiTextInput(bi.ayah.hp, `updateBiField('ayah.hp', this.value)`, { exportMode: isExport })}</td>
                            <td>${renderBiTextInput(bi.ibu.hp, `updateBiField('ibu.hp', this.value)`, { exportMode: isExport })}</td>
                            <td>${renderBiTextInput(bi.wali.hp, `updateBiField('wali.hp', this.value)`, { exportMode: isExport })}</td>
                        </tr>
                        <tr>
                            <td>Status</td>
                            <td>${renderBiTextInput(bi.ayah.status, `updateBiField('ayah.status', this.value)`, { exportMode: isExport, center: true })}</td>
                            <td>${renderBiTextInput(bi.ibu.status, `updateBiField('ibu.status', this.value)`, { exportMode: isExport, center: true })}</td>
                            <td style="text-align:center;">—</td>
                        </tr>
                    </table>
                </div>
            `);
        }

        const miniIdentityHtml = `
            <table class="bi-table">
                <colgroup><col style="width:18%;"><col style="width:34%;"><col style="width:10%;"><col style="width:14%;"><col style="width:10%;"><col style="width:14%;"></colgroup>
                <tr>
                    <td><b>Nama Peserta Didik</b></td>
                    <td><b class="bi-sync-name">${escapeHtmlSafe(s.name || '-')}</b></td>
                    <td><b>NIS</b></td>
                    <td class="bi-sync-nis">${escapeHtmlSafe(s.nis || '-')}</td>
                    <td><b>NISN</b></td>
                    <td class="bi-sync-nisn">${escapeHtmlSafe(s.nisn || '-')}</td>
                </tr>
            </table>
        `;

        if (lembarFilter === 'ALL' || lembarFilter === '2') {
            const colStats = {};
            BI_SLOT_KEYS.forEach(sk => { colStats[sk] = computeBiGradeColumnStats(bi, sk); });
            const faseLabels = ['Fase A', 'Fase A', 'Fase B', 'Fase B', 'Fase C', 'Fase C'];

            pages.push(`
                <div class="${pageCls}">
                    <div class="bi-lembar-badge">
                        <span>LEMBAR 2: REKAPITULASI CAPAIAN HASIL BELAJAR (KURIKULUM MERDEKA)</span>
                    </div>
                    ${miniIdentityHtml}

                    <div class="bi-section-title">A. Rekapitulasi Nilai Akhir Intrakurikuler (Kelas 1 – Kelas 6)</div>
                    <table class="bi-table bi-table-nilai">
                        <colgroup>
                            <col style="width:4%;"><col style="width:30%;">
                            ${BI_SLOT_KEYS.map(() => '<col style="width:5.5%;">').join('')}
                        </colgroup>
                        <thead>
                            <tr>
                                <th rowspan="2">No</th>
                                <th rowspan="2">Mata Pelajaran</th>
                                <th colspan="2">Kelas 1</th><th colspan="2">Kelas 2</th><th colspan="2">Kelas 3</th>
                                <th colspan="2">Kelas 4</th><th colspan="2">Kelas 5</th><th colspan="2">Kelas 6</th>
                            </tr>
                            <tr>${[1, 2, 3, 4, 5, 6].map(() => '<th>S1</th><th>S2</th>').join('')}</tr>
                        </thead>
                        <tbody>
                            ${BI_SUBJECTS.map(sub => {
                                const titleHtml = `${escapeHtmlSafe(sub.name)}${sub.italicNote ? ` <i>${escapeHtmlSafe(sub.italicNote)}</i>` : ''}${sub.sup ? `<sup>${sub.sup}</sup>` : ''}`;
                                const cellsHtml = BI_SLOT_KEYS.map(sk => {
                                    const clsNum = String((sk.match(/^k([1-6])/) || ['', '1'])[1]);
                                    if (!sub.allowed.includes(clsNum)) return '<td>—</td>';
                                    return `<td>${renderBiTextInput(bi.nilai[sub.key][sk], `updateBiGrade('${sub.key}', '${sk}', this.value)`, { exportMode: isExport, center: true })}</td>`;
                                }).join('');
                                return `<tr><td>${sub.no}</td><td class="bi-mapel-col">${titleHtml}</td>${cellsHtml}</tr>`;
                            }).join('')}
                            <tr style="font-weight:700;background:#f9fafb;">
                                <td colspan="2" style="text-align:center;">Jumlah Nilai <i>(Otomatis)</i></td>
                                ${BI_SLOT_KEYS.map(sk => `<td id="biSum_${sk}">${escapeHtmlSafe(colStats[sk].sumText)}</td>`).join('')}
                            </tr>
                            <tr style="font-weight:700;background:#f9fafb;">
                                <td colspan="2" style="text-align:center;">Rata-rata Nilai <i>(Otomatis)</i></td>
                                ${BI_SLOT_KEYS.map(sk => `<td id="biAvg_${sk}">${escapeHtmlSafe(colStats[sk].avgText)}</td>`).join('')}
                            </tr>
                        </tbody>
                    </table>
                    <div class="bi-footnote">
                        <i>Catatan: (1) IPAS dimulai pada Fase B (Kelas 3). (2) Bahasa Inggris mulai Kelas 3 sesuai struktur kurikulum sekolah. (3) Mata Pelajaran Pilihan bersifat opsional mulai Fase C (Kelas 5–6).</i>
                    </div>

                    <div class="bi-section-title">B. Catatan Kokurikuler (P5 / Penguatan Karakter)</div>
                    <table class="bi-table">
                        <colgroup><col style="width:16%;"><col style="width:13%;"><col style="width:33%;"><col style="width:38%;"></colgroup>
                        <tr><th>Kelas / Fase</th><th>Tahun Ajaran</th><th>Tema / Fokus Kegiatan</th><th>Ringkasan Capaian / Predikat (BB/MB/BSH/SB)</th></tr>
                        ${[1, 2, 3, 4, 5, 6].map((c, idx) => `
                            <tr>
                                <td><b>Kelas ${c} (${faseLabels[idx]})</b></td>
                                <td>${renderBiTextInput(bi.p5[String(c)].tahun, `updateBiField('p5.${c}.tahun', this.value)`, { exportMode: isExport, center: true, placeholder: '20../20..' })}</td>
                                <td>${renderBiTextInput(bi.p5[String(c)].tema, `updateBiField('p5.${c}.tema', this.value)`, { exportMode: isExport })}</td>
                                <td>${renderBiTextInput(bi.p5[String(c)].capaian, `updateBiField('p5.${c}.capaian', this.value)`, { exportMode: isExport })}</td>
                            </tr>
                        `).join('')}
                    </table>

                    <div class="bi-section-title">C. Ekstrakurikuler, Ketidakhadiran, dan Keputusan Akhir Tahun</div>
                    <table class="bi-table">
                        <colgroup><col style="width:28%;"><col style="width:12%;"><col style="width:12%;"><col style="width:12%;"><col style="width:12%;"><col style="width:12%;"><col style="width:12%;"></colgroup>
                        <tr><th>Aspek Penilaian</th><th>Kls 1 (S1/S2)</th><th>Kls 2 (S1/S2)</th><th>Kls 3 (S1/S2)</th><th>Kls 4 (S1/S2)</th><th>Kls 5 (S1/S2)</th><th>Kls 6 (S1/S2)</th></tr>
                        <tr><td>Ekstrakurikuler 1 (Pramuka)</td>${[1, 2, 3, 4, 5, 6].map(c => `<td>${renderBiTextInput(bi.ekskul1[String(c)], `updateBiField('ekskul1.${c}', this.value)`, { exportMode: isExport, center: true, placeholder: 'B / B' })}</td>`).join('')}</tr>
                        <tr><td>Ekstrakurikuler 2 (Pilihan)</td>${[1, 2, 3, 4, 5, 6].map(c => `<td>${renderBiTextInput(bi.ekskul2[String(c)], `updateBiField('ekskul2.${c}', this.value)`, { exportMode: isExport, center: true, placeholder: '- / -' })}</td>`).join('')}</tr>
                        <tr><td>Sakit (hari)</td>${[1, 2, 3, 4, 5, 6].map(c => `<td>${renderBiTextInput(bi.sakit[String(c)], `updateBiField('sakit.${c}', this.value)`, { exportMode: isExport, center: true, placeholder: '0 / 0' })}</td>`).join('')}</tr>
                        <tr><td>Izin (hari)</td>${[1, 2, 3, 4, 5, 6].map(c => `<td>${renderBiTextInput(bi.izin[String(c)], `updateBiField('izin.${c}', this.value)`, { exportMode: isExport, center: true, placeholder: '0 / 0' })}</td>`).join('')}</tr>
                        <tr><td>Tanpa Keterangan / Alpha (hari)</td>${[1, 2, 3, 4, 5, 6].map(c => `<td>${renderBiTextInput(bi.alpha[String(c)], `updateBiField('alpha.${c}', this.value)`, { exportMode: isExport, center: true, placeholder: '0 / 0' })}</td>`).join('')}</tr>
                        <tr style="font-weight:700;"><td>Keputusan Akhir Tahun</td>${[1, 2, 3, 4, 5, 6].map(c => `<td>${renderBiTextInput(bi.keputusan[String(c)], `updateBiField('keputusan.${c}', this.value)`, { exportMode: isExport, center: true, bold: true, placeholder: c === 6 ? 'Lulus / Tdk' : 'Naik / Tdk' })}</td>`).join('')}</tr>
                    </table>

                    <div class="bi-section-title">D. Catatan Prestasi Peserta Didik (Akademik / Non-Akademik)</div>
                    <table class="bi-table">
                        <colgroup><col style="width:6%;"><col style="width:16%;"><col style="width:38%;"><col style="width:18%;"><col style="width:22%;"></colgroup>
                        <tr><th>No</th><th>Tahun / Kelas</th><th>Jenis Prestasi / Lomba</th><th>Tingkat</th><th>Peringkat / Ket.</th></tr>
                        ${bi.prestasi.map((pr, idx) => `
                            <tr>
                                <td style="text-align:center;">${idx + 1}</td>
                                <td>${renderBiTextInput(pr.tahun, `updateBiField('prestasi.${idx}.tahun', this.value)`, { exportMode: isExport })}</td>
                                <td>${renderBiTextInput(pr.jenis, `updateBiField('prestasi.${idx}.jenis', this.value)`, { exportMode: isExport })}</td>
                                <td>${renderBiTextInput(pr.tingkat, `updateBiField('prestasi.${idx}.tingkat', this.value)`, { exportMode: isExport })}</td>
                                <td>${renderBiTextInput(pr.ket, `updateBiField('prestasi.${idx}.ket', this.value)`, { exportMode: isExport })}</td>
                            </tr>
                        `).join('')}
                    </table>
                </div>
            `);
        }

        if (lembarFilter === 'ALL' || lembarFilter === '3') {
            const ijazahAvg = computeBiIjazahAvg(bi);
            const sigBlockHtml = (teacherProfile.principalSignatureUrl && isExport)
                ? `<img src="${teacherProfile.principalSignatureUrl}" alt="TTD Kepsek" style="height:20mm;object-fit:contain;margin:2px 0;">`
                : `<div style="height:22mm;"></div>`;

            pages.push(`
                <div class="${pageCls}">
                    <div class="bi-lembar-badge">
                        <span>LEMBAR 3: KELULUSAN, MUTASI, DAN PENGESAHAN</span>
                    </div>
                    ${miniIdentityHtml}

                    <div class="bi-section-title" style="display:flex;justify-content:space-between;align-items:center;">
                        <span>A. Rekapitulasi Nilai Akhir Ijazah (Diisi Saat Lulus Kelas 6)</span>
                        ${!isExport ? `<button type="button" onclick="computeBiIjazahFromGrades()" style="font-size:7.5pt;background:#0f766e;color:#fff;border:none;border-radius:4px;padding:2px 8px;cursor:pointer;font-weight:700;">⚡ Hitung Otomatis dari Rapor Kls 5–6</button>` : ''}
                    </div>
                    <table class="bi-table">
                        <colgroup><col style="width:5%;"><col style="width:33%;"><col style="width:12%;"><col style="width:5%;"><col style="width:33%;"><col style="width:12%;"></colgroup>
                        <tr><th>No</th><th>Mata Pelajaran</th><th>Nilai Akhir</th><th>No</th><th>Mata Pelajaran</th><th>Nilai Akhir</th></tr>
                        <tr>
                            <td style="text-align:center;">1</td><td>Pendidikan Agama &amp; Budi Pekerti</td><td>${renderBiTextInput(bi.ijazah.agama, `updateBiIjazah('agama', this.value)`, { exportMode: isExport, center: true })}</td>
                            <td style="text-align:center;">6</td><td>PJOK</td><td>${renderBiTextInput(bi.ijazah.pjok, `updateBiIjazah('pjok', this.value)`, { exportMode: isExport, center: true })}</td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">2</td><td>Pendidikan Pancasila</td><td>${renderBiTextInput(bi.ijazah.pancasila, `updateBiIjazah('pancasila', this.value)`, { exportMode: isExport, center: true })}</td>
                            <td style="text-align:center;">7</td><td>Seni dan Budaya</td><td>${renderBiTextInput(bi.ijazah.seni, `updateBiIjazah('seni', this.value)`, { exportMode: isExport, center: true })}</td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">3</td><td>Bahasa Indonesia</td><td>${renderBiTextInput(bi.ijazah.indo, `updateBiIjazah('indo', this.value)`, { exportMode: isExport, center: true })}</td>
                            <td style="text-align:center;">8</td><td>Bahasa Inggris</td><td>${renderBiTextInput(bi.ijazah.inggris, `updateBiIjazah('inggris', this.value)`, { exportMode: isExport, center: true })}</td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">4</td><td>Matematika</td><td>${renderBiTextInput(bi.ijazah.mtk, `updateBiIjazah('mtk', this.value)`, { exportMode: isExport, center: true })}</td>
                            <td style="text-align:center;">9</td><td>Muatan Lokal</td><td>${renderBiTextInput(bi.ijazah.mulok, `updateBiIjazah('mulok', this.value)`, { exportMode: isExport, center: true })}</td>
                        </tr>
                        <tr>
                            <td style="text-align:center;">5</td><td>Ilmu Pengetahuan Alam &amp; Sosial (IPAS)</td><td>${renderBiTextInput(bi.ijazah.ipas, `updateBiIjazah('ipas', this.value)`, { exportMode: isExport, center: true })}</td>
                            <td colspan="2" style="font-weight:700;text-align:center;background:#f3f4f6;">Rata-rata Nilai Ijazah <i>(Otomatis)</i></td>
                            <td id="biAvgIjazahCell" style="text-align:center;font-weight:700;background:#f3f4f6;">${escapeHtmlSafe(ijazahAvg)}</td>
                        </tr>
                    </table>

                    <div class="bi-section-title">B. Keterangan Meninggalkan Sekolah</div>
                    <table class="bi-table">
                        <colgroup><col style="width:30%;"><col style="width:70%;"></colgroup>
                        <tr>
                            <td><b>${renderBiCheck(bi.keluar.jenis === 'LULUS', 'Tamat Belajar / Lulus', `updateBiField('keluar.jenis', 'LULUS'); renderBukuIndukModule();`, isExport)}</b></td>
                            <td>
                                <div style="display:grid;grid-template-columns:145px 1fr;gap:3px;align-items:center;">
                                    <span>• Tanggal Lulus:</span><span>${renderBiTextInput(bi.keluar.tglLulus, `updateBiField('keluar.tglLulus', this.value)`, { exportMode: isExport })}</span>
                                    <span>• Nomor Seri Ijazah / SKL:</span><span>${renderBiTextInput(bi.keluar.noIjazah, `updateBiField('keluar.noIjazah', this.value)`, { exportMode: isExport })}</span>
                                    <span>• Melanjutkan ke SMP/MTs:</span><span>${renderBiTextInput(bi.keluar.lanjutSmp, `updateBiField('keluar.lanjutSmp', this.value)`, { exportMode: isExport })}</span>
                                </div>
                            </td>
                        </tr>
                        <tr>
                            <td><b>${renderBiCheck(bi.keluar.jenis === 'PINDAH', 'Pindah Sekolah (Mutasi)', `updateBiField('keluar.jenis', 'PINDAH'); renderBukuIndukModule();`, isExport)}</b></td>
                            <td>
                                <div style="display:grid;grid-template-columns:145px 1fr;gap:3px;align-items:center;">
                                    <span>• Kelas / Tgl Pindah:</span><span>${renderBiTextInput(bi.keluar.pindahKelasTgl, `updateBiField('keluar.pindahKelasTgl', this.value)`, { exportMode: isExport })}</span>
                                    <span>• Pindah ke Sekolah:</span><span>${renderBiTextInput(bi.keluar.pindahKe, `updateBiField('keluar.pindahKe', this.value)`, { exportMode: isExport })}</span>
                                    <span>• Alasan Pindah:</span><span>${renderBiTextInput(bi.keluar.alasanPindah, `updateBiField('keluar.alasanPindah', this.value)`, { exportMode: isExport })}</span>
                                </div>
                            </td>
                        </tr>
                        <tr>
                            <td><b>${renderBiCheck(bi.keluar.jenis === 'PUTUS', 'Putus Sekolah / Lainnya', `updateBiField('keluar.jenis', 'PUTUS'); renderBukuIndukModule();`, isExport)}</b></td>
                            <td>
                                <div style="display:grid;grid-template-columns:145px 1fr;gap:3px;align-items:center;">
                                    <span>• Tanggal:</span><span>${renderBiTextInput(bi.keluar.putusTgl, `updateBiField('keluar.putusTgl', this.value)`, { exportMode: isExport })}</span>
                                    <span>• Keterangan:</span><span>${renderBiTextInput(bi.keluar.putusKet, `updateBiField('keluar.putusKet', this.value)`, { exportMode: isExport })}</span>
                                </div>
                            </td>
                        </tr>
                    </table>

                    <div class="bi-section-title">C. Catatan Khusus / Perkembangan Penting Peserta Didik</div>
                    <table class="bi-table">
                        <tr>
                            <td style="height:40mm;vertical-align:top;">
                                ${isExport
                                    ? `<div style="white-space:pre-wrap;min-height:36mm;">${escapeHtmlSafe(bi.catatanKhusus || '')}</div>`
                                    : `<textarea onchange="updateBiField('catatanKhusus', this.value)" placeholder="Tuliskan catatan khusus, bakat minat, atau perkembangan penting peserta didik..." style="width:100%;height:36mm;border:none;outline:none;resize:vertical;font-family:Arial,sans-serif;font-size:8.6pt;background:transparent;">${escapeHtmlSafe(bi.catatanKhusus || '')}</textarea>`}
                            </td>
                        </tr>
                    </table>

                    <div class="bi-section-title">D. Pengesahan Dokumen Buku Induk</div>
                    <table class="bi-table">
                        <colgroup><col style="width:28%;"><col style="width:28%;"><col style="width:44%;"></colgroup>
                        <tr>
                            <td style="text-align:center;padding:10px 6px;">${photoBoxHtml('fotoLulus', 'Saat Lulus / Keluar')}</td>
                            <td style="text-align:center;padding:10px 6px;"><div class="bi-finger-box">Cap Tiga Jari<br>Tangan Kiri<br>(Tengah, Telunjuk,<br>Manis)</div></td>
                            <td style="padding:12px 16px;vertical-align:top;">
                                <div>${escapeHtmlSafe(signCity)}, ${escapeHtmlSafe(bi.keluar.tglLulus || '...... ...................... 20......')}</div>
                                <div>Kepala Sekolah,</div>
                                ${sigBlockHtml}
                                <div><b>${escapeHtmlSafe(principalName)}</b></div>
                                <div>NIP. ${escapeHtmlSafe(principalNip)}</div>
                            </td>
                        </tr>
                    </table>
                </div>
            `);
        }

        return pages.join('\n');
    }

    function syncBiInlineText(selector, val) {
        const txt = String(val || '-').trim() || '-';
        document.querySelectorAll(`#biDocumentCanvas ${selector}`).forEach(el => {
            el.textContent = txt;
        });
    }

    function renderBukuIndukModule() {
        const clsSel = document.getElementById('biClassSelect');
        const stuSel = document.getElementById('biStudentSelect');
        const canvas = document.getElementById('biDocumentCanvas');
        if (!clsSel || !stuSel || !canvas) return;

        const allowed = typeof getAllowedClasses === 'function' ? getAllowedClasses() : ['1', '2', '3', '4', '5', '6'];
        const canAlumni = Boolean(currentUser?.role === 'ADMIN' || allowed.includes('6'));
        const canAll = allowed.length > 1;

        Array.from(clsSel.options).forEach(opt => {
            const v = String(opt.value);
            let ok = false;
            if (v === 'ALL') ok = canAll;
            else if (v === 'LULUS') ok = canAlumni;
            else ok = allowed.includes(v);
            opt.disabled = !ok;
            opt.hidden = !ok;
            if (v === 'ALL') {
                const tot = allowed.reduce((acc, c) => acc + (studentsByClass[c]?.length || 0), 0);
                opt.textContent = `Semua Siswa Kelas 1–6 (${tot} Siswa)`;
            } else if (v === 'LULUS') {
                opt.textContent = `Alumni Lulusan (${(graduatedStudents || []).length} Siswa)`;
            } else {
                opt.textContent = `Kelas ${v} (${(studentsByClass[v]?.length || 0)} Siswa)`;
            }
        });

        const curVal = String(activeBiClass || 'ALL');
        const isValidScope = (curVal === 'ALL' && canAll) || (curVal === 'LULUS' && canAlumni) || allowed.includes(curVal);
        if (!isValidScope) {
            activeBiClass = canAll ? 'ALL' : (allowed[0] || '1');
        }
        clsSel.value = String(activeBiClass);

        // Render Bar Filter Cepat (Semua Siswa + Per Kelas 1..6 + Alumni)
        const pillsBar = document.getElementById('biScopePillsBar');
        const totalAllActive = allowed.reduce((acc, c) => acc + (studentsByClass[c]?.length || 0), 0);
        if (pillsBar) {
            const pillItems = [];
            if (canAll) pillItems.push({ val: 'ALL', label: 'Semua Siswa', count: totalAllActive });
            allowed.forEach(c => {
                pillItems.push({ val: String(c), label: `Kelas ${c}`, count: (studentsByClass[c]?.length || 0) });
            });
            if (canAlumni) pillItems.push({ val: 'LULUS', label: 'Alumni', count: (graduatedStudents || []).length });
            pillsBar.innerHTML = pillItems.map(p => {
                const isAct = String(activeBiClass) === p.val;
                return `<button type="button" onclick="setBiScope('${p.val}')" class="px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold transition cursor-pointer inline-flex items-center gap-1.5 ${isAct ? 'bg-teal-700 text-white shadow-xs' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}"><span>${p.label}</span><span class="px-1.5 py-0.5 rounded-full text-[10px] ${isAct ? 'bg-white/20 text-white' : 'bg-white text-slate-600'}">${p.count}</span></button>`;
            }).join('');
        }

        // Tampilkan info jika masih memakai data contoh bawaan (belum impor Dapodik)
        const demoBanner = document.getElementById('biDemoNoticeBanner');
        if (demoBanner) {
            const isDefaultSeed = !teacherProfile?._studentsCustomized && totalAllActive <= 35;
            demoBanner.classList.toggle('hidden', !isDefaultSeed);
        }

        // Kelola visibilitas panel daftar siswa
        const rosterPanel = document.getElementById('biRosterPanel');
        const btnToggleRoster = document.getElementById('btnToggleBiRoster');
        if (rosterPanel) rosterPanel.classList.toggle('hidden', !biRosterVisible);
        if (btnToggleRoster) btnToggleRoster.textContent = biRosterVisible ? 'Sembunyikan Daftar Siswa ▲' : 'Tampilkan Daftar Semua Siswa ▼';

        const q = String(document.getElementById('biStudentSearchInput')?.value || '').trim().toLowerCase();
        const rawEntries = getBiStudentsEntries(activeBiClass);
        const filteredEntries = q
            ? rawEntries.filter(({ cls, ref: s }) => {
                const clsTxt = cls === 'LULUS' ? 'alumni' : `kelas ${cls} kls ${cls}`;
                return `${s.name || ''} ${s.nis || ''} ${s.nisn || ''} ${clsTxt}`.toLowerCase().includes(q);
            })
            : rawEntries;

        const scopeLabelText = activeBiClass === 'ALL'
            ? `Semua Kelas (${filteredEntries.length} Siswa)`
            : activeBiClass === 'LULUS'
                ? `Alumni (${filteredEntries.length} Siswa)`
                : `Kelas ${activeBiClass} (${filteredEntries.length} Siswa)`;

        const totalBadge = document.getElementById('biTotalScopeBadge');
        if (totalBadge) totalBadge.textContent = scopeLabelText;

        const btnSyncScope = document.getElementById('btnBiAutoSyncScope');
        if (btnSyncScope) {
            btnSyncScope.innerHTML = `<i data-lucide="sparkles" class="w-3.5 h-3.5"></i> ${activeBiClass === 'ALL' ? `Auto-Isi Terfilter (${filteredEntries.length})` : `Auto-Isi ${activeBiClass === 'LULUS' ? 'Alumni' : 'Kelas ' + activeBiClass}`}`;
        }
        const lblPrintScope = document.getElementById('btnBiPrintScopeLabel');
        if (lblPrintScope) {
            lblPrintScope.textContent = activeBiClass === 'ALL'
                ? `Cetak / PDF Semua (${filteredEntries.length})`
                : `Cetak / PDF ${activeBiClass === 'LULUS' ? 'Alumni' : 'Kelas ' + activeBiClass} (${filteredEntries.length})`;
        }
        const lblWordScope = document.getElementById('btnBiWordScopeLabel');
        if (lblWordScope) {
            lblWordScope.textContent = activeBiClass === 'ALL'
                ? `Word (.doc) Semua (${filteredEntries.length})`
                : `Word (.doc) ${activeBiClass === 'LULUS' ? 'Alumni' : 'Kelas ' + activeBiClass} (${filteredEntries.length})`;
        }

        const rosterSummary = document.getElementById('biRosterSummaryText');
        if (rosterSummary) {
            rosterSummary.textContent = `Daftar Buku Induk — ${scopeLabelText}${q ? ` • Pencarian: "${q}"` : ''}`;
        }

        const rosterTbody = document.getElementById('biRosterTableBody');
        const posInfo = document.getElementById('biStudentPositionInfo');

        if (filteredEntries.length === 0) {
            stuSel.innerHTML = '<option value="">— Tidak ada siswa —</option>';
            if (posInfo) posInfo.textContent = '0 / 0';
            if (rosterTbody) {
                rosterTbody.innerHTML = '<tr><td colspan="8" class="p-4 text-center text-slate-400">Tidak ada siswa yang cocok pada cakupan/pencarian ini.</td></tr>';
            }
            canvas.innerHTML = `
                <div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500 max-w-xl mx-auto">
                    <p class="font-extrabold text-slate-700 text-sm mb-1">Belum ada data siswa yang cocok pada pilihan ini.</p>
                    <p>Silakan pilih kelas lain, kosongkan kotak pencarian, atau tarik/impor data siswa dari Dapodik &amp; menu Data Siswa.</p>
                </div>
            `;
            const pctBadge = document.getElementById('biStudentProgressBadge');
            if (pctBadge) pctBadge.textContent = 'Kelengkapan: 0%';
            if (typeof renderKontrolBukuIndukSection === 'function') renderKontrolBukuIndukSection();
            return;
        }

        if (!filteredEntries.some(e => e.ref.id === activeBiStudentId)) {
            activeBiStudentId = filteredEntries[0].ref.id;
        }

        const activeIndex = Math.max(0, filteredEntries.findIndex(e => e.ref.id === activeBiStudentId));
        if (posInfo) posInfo.textContent = `${activeIndex + 1} / ${filteredEntries.length}`;

        stuSel.innerHTML = filteredEntries.map(({ cls, ref: s }, idx) => {
            const pct = computeBiCompletenessPct(s, cls);
            const clsTag = activeBiClass === 'ALL' ? ` [Kls ${cls}]` : '';
            return `<option value="${escapeHtmlSafe(s.id)}">${idx + 1}. ${escapeHtmlSafe(s.name)}${clsTag} (${pct}%)</option>`;
        }).join('');
        stuSel.value = activeBiStudentId;

        if (rosterTbody) {
            rosterTbody.innerHTML = filteredEntries.map(({ cls, ref: s }, idx) => {
                const biRow = ensureStudentBukuInduk(s, cls);
                const pctRow = computeBiCompletenessPct(s, cls);
                const hasNilaiRow = BI_SLOT_KEYS.some(sk => BI_SUBJECTS.some(sub => String(biRow.nilai?.[sub.key]?.[sk] || '').trim() !== ''));
                const isSelected = s.id === activeBiStudentId;
                const clsLabel = cls === 'LULUS' ? 'Alumni' : `Kelas ${cls}`;
                const fotoTxt = (biRow.fotoMasuk && biRow.fotoLulus) ? '2/2 ✓' : (biRow.fotoMasuk || biRow.fotoLulus) ? '1/2' : 'Kosong';
                const fotoCls = biRow.fotoMasuk ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500';
                const pctCls = pctRow >= 80 ? 'bg-emerald-100 text-emerald-800' : pctRow >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700';
                return `
                    <tr class="${isSelected ? 'bg-teal-50/90' : 'hover:bg-slate-50'} transition cursor-pointer" onclick="selectBiStudentById('${escapeHtmlSafe(s.id)}', '${escapeHtmlSafe(cls)}', false)">
                        <td class="py-1.5 px-2.5 text-center font-bold text-slate-500">${idx + 1}</td>
                        <td class="py-1.5 px-2.5 font-extrabold text-slate-800">${escapeHtmlSafe(s.name || '-')}${isSelected ? ' <span class="ml-1 text-[9px] px-1.5 py-0.5 rounded bg-teal-600 text-white font-bold">AKTIF</span>' : ''}</td>
                        <td class="py-1.5 px-2.5 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800">${clsLabel}</span></td>
                        <td class="py-1.5 px-2.5 font-mono text-[11px] text-slate-600">${escapeHtmlSafe(s.nis || '-')} / ${escapeHtmlSafe(s.nisn || '-')}</td>
                        <td class="py-1.5 px-2.5 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${fotoCls}">${fotoTxt}</span></td>
                        <td class="py-1.5 px-2.5 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${hasNilaiRow ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-500'}">${hasNilaiRow ? 'Ada ✓' : 'Kosong'}</span></td>
                        <td class="py-1.5 px-2.5 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${pctCls}">${pctRow}%</span></td>
                        <td class="py-1.5 px-2.5 text-center" onclick="event.stopPropagation()">
                            <div class="inline-flex items-center gap-1">
                                <button type="button" onclick="selectBiStudentById('${escapeHtmlSafe(s.id)}', '${escapeHtmlSafe(cls)}', true)" class="px-2 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold cursor-pointer">Buka</button>
                                <button type="button" onclick="selectBiStudentById('${escapeHtmlSafe(s.id)}', '${escapeHtmlSafe(cls)}', false); printBukuInduk('single');" class="px-2 py-1 rounded-lg bg-slate-700 hover:bg-slate-900 text-white text-[10px] font-bold cursor-pointer">Cetak</button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');
        }

        const curEntry = filteredEntries[activeIndex];
        if (!curEntry) return;
        const curStu = curEntry.ref;
        const curCls = curEntry.cls;

        const pct = computeBiCompletenessPct(curStu, curCls);
        const bi = ensureStudentBukuInduk(curStu, curCls);
        const pctBadge = document.getElementById('biStudentProgressBadge');
        if (pctBadge) {
            pctBadge.textContent = `Kelengkapan Buku Induk: ${pct}%`;
            pctBadge.className = `text-[10px] font-bold px-2.5 py-0.5 rounded-full ${pct >= 80 ? 'bg-emerald-100 text-emerald-800' : pct >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`;
        }

        const quickBadges = document.getElementById('biQuickStatusBadges');
        if (quickBadges) {
            const hasNilai = BI_SLOT_KEYS.some(sk => BI_SUBJECTS.some(sub => String(bi.nilai?.[sub.key]?.[sk] || '').trim() !== ''));
            quickBadges.innerHTML = `
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800">${curCls === 'LULUS' ? 'Alumni' : 'Kelas ' + curCls}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${bi.fotoMasuk ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}">${bi.fotoMasuk ? '✓ Foto Masuk' : '○ Foto Masuk'}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${bi.fotoLulus ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}">${bi.fotoLulus ? '✓ Foto Lulus' : '○ Foto Lulus'}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${hasNilai ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-600'}">${hasNilai ? '✓ Nilai Ada' : '○ Nilai Kosong'}</span>
            `;
        }

        const lembarBtnMap = { ALL: 'btnBiLembarAll', '1': 'btnBiLembar1', '2': 'btnBiLembar2', '3': 'btnBiLembar3' };
        Object.entries(lembarBtnMap).forEach(([k, id]) => {
            const btn = document.getElementById(id);
            if (!btn) return;
            btn.className = activeBiLembarFilter === k
                ? 'px-3 py-1.5 rounded-xl bg-slate-900 text-white font-extrabold cursor-pointer'
                : 'px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer';
        });

        canvas.innerHTML = buildBukuIndukPagesHtml(curStu, curCls, {
            exportMode: false,
            paperSize: document.getElementById('biPaperSizeSelect')?.value || 'F4',
            lembarFilter: activeBiLembarFilter
        });
        if (typeof renderKontrolBukuIndukSection === 'function') renderKontrolBukuIndukSection();
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    // =========================================================================
    // ENGINE FORMAT KONTROL BUKU INDUK & GENERATOR EXCEL (.XLSX) TERSINKRON
    // =========================================================================
    const KBI_CHECK_FIELDS = ['identitas', 'ortu', 'pasfoto', 'capJari', 'rapor', 'ttdKepsek'];

    function syncKontrolBukuIndukIdentity(forceOverwrite = false) {
        const meta = (typeof adminData !== 'undefined' && adminData && adminData.schoolMeta) ? adminData.schoolMeta : {};
        const now = new Date();
        const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        const defaultBulan = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
        const defaultKota = String(meta.district || '').replace(/^PEMERINTAH\s+(KABUPATEN|KOTA)\s+/i, '').trim() || 'Bandung Barat';
        const rawAcad = String((typeof teacherProfile !== 'undefined' && teacherProfile?.academicYear) || '2026 / 2027 (Ganjil)');

        const pairs = [
            ['kbi_input_sekolah', (typeof teacherProfile !== 'undefined' && teacherProfile?.schoolName) || 'SD NEGERI 1 NUSANTARA'],
            ['kbi_input_npsn', meta.npsn || '-'],
            ['kbi_input_ta', rawAcad],
            ['kbi_input_jilid', `Buku Induk Jilid I (${now.getFullYear()})`],
            ['kbi_input_kota', `${defaultKota}, ${defaultBulan}`],
            ['kbi_input_kepsek', (typeof teacherProfile !== 'undefined' && teacherProfile?.principalName) || '-'],
            ['kbi_input_petugas', (typeof teacherProfile !== 'undefined' && teacherProfile?.teacherName) || '-']
        ];
        pairs.forEach(([id, val]) => {
            const el = document.getElementById(id);
            if (!el) return;
            if (forceOverwrite || !el.value.trim()) {
                el.value = String(val || '');
            }
        });
    }

    function kbiCountChecked(rec) {
        return KBI_CHECK_FIELDS.reduce((acc, f) => acc + (rec[f] ? 1 : 0), 0);
    }

    function getKontrolBukuIndukSyncedRecords(jenjangKey = 'SD') {
        const cfg = (typeof KK_JENJANG_CONFIG !== 'undefined' && KK_JENJANG_CONFIG[jenjangKey])
            ? KK_JENJANG_CONFIG[jenjangKey]
            : {
                label: 'SD / MI (Fase A, B, C)',
                classes: [
                    { code: 'I', rawKey: '1', label: 'Kelas I', fase: 'Fase A' },
                    { code: 'II', rawKey: '2', label: 'Kelas II', fase: 'Fase A' },
                    { code: 'III', rawKey: '3', label: 'Kelas III', fase: 'Fase B' },
                    { code: 'IV', rawKey: '4', label: 'Kelas IV', fase: 'Fase B' },
                    { code: 'V', rawKey: '5', label: 'Kelas V', fase: 'Fase C' },
                    { code: 'VI', rawKey: '6', label: 'Kelas VI', fase: 'Fase C' }
                ]
            };

        const mapByRawKey = {};
        cfg.classes.forEach(c => { mapByRawKey[String(c.rawKey)] = c; });
        const hasPrincipalSig = Boolean(
            (typeof teacherProfile !== 'undefined' && teacherProfile?.principalSignatureUrl) ||
            (typeof adminData !== 'undefined' && adminData?.schoolMeta?.principalSignatureUrl)
        );

        const listOut = [];
        const pushEntry = (s, clsKey, isAlumni) => {
            const bi = typeof ensureStudentBukuInduk === 'function' ? ensureStudentBukuInduk(s, clsKey) : (s.bukuInduk || {});
            const ov = (bi && bi.kontrolChecks && typeof bi.kontrolChecks === 'object') ? bi.kontrolChecks : {};

            const hasIdentitas = typeof ov.identitas === 'boolean'
                ? ov.identitas
                : Boolean(s.name && (s.nis || s.nisn) && (bi.nik || s.birthPlace || s.birthDate));
            const hasOrtu = typeof ov.ortu === 'boolean'
                ? ov.ortu
                : Boolean(s.fatherName || s.motherName || bi.ayah?.nama || bi.ibu?.nama);
            const hasPasfoto = typeof ov.pasfoto === 'boolean'
                ? ov.pasfoto
                : Boolean(bi.fotoMasuk || bi.fotoLulus);
            const hasCapJari = typeof ov.capJari === 'boolean' ? ov.capJari : false;
            const hasRapor = typeof ov.rapor === 'boolean'
                ? ov.rapor
                : (typeof BI_SLOT_KEYS !== 'undefined' && typeof BI_SUBJECTS !== 'undefined'
                    ? BI_SLOT_KEYS.some(sk => BI_SUBJECTS.some(sub => String(bi.nilai?.[sub.key]?.[sk] || '').trim() !== ''))
                    : false);
            const hasTtdKepsek = typeof ov.ttdKepsek === 'boolean' ? ov.ttdKepsek : hasPrincipalSig;

            const lastCls = cfg.classes[cfg.classes.length - 1];
            const clsMeta = isAlumni
                ? lastCls
                : (mapByRawKey[String(clsKey)] || cfg.classes[Math.min(Number(clsKey) - 1, cfg.classes.length - 1)]);
            const status = isAlumni ? 'Lulus' : (s.klaperStatus === 'Mutasi' ? 'Mutasi' : 'Aktif');

            listOut.push({
                clsKey: String(clsKey),
                studentId: s.id,
                isAlumni,
                nis: s.nis || '-',
                nisn: s.nisn || '-',
                nama: String(s.name || '').trim(),
                jk: String(s.gender || '').toUpperCase() === 'P' ? 'P' : 'L',
                kelas: clsMeta ? clsMeta.code : String(clsKey),
                fase: clsMeta ? clsMeta.fase : '-',
                halaman: `Hal. ${String(listOut.length + 1).padStart(2, '0')}`,
                status,
                identitas: hasIdentitas,
                ortu: hasOrtu,
                pasfoto: hasPasfoto,
                capJari: hasCapJari,
                rapor: hasRapor,
                ttdKepsek: hasTtdKepsek,
                ket: ''
            });
        };

        for (let c = 1; c <= 6; c++) {
            const key = String(c);
            const arr = (typeof studentsByClass !== 'undefined' && Array.isArray(studentsByClass[key])) ? studentsByClass[key] : [];
            arr.forEach(s => pushEntry(s, key, false));
        }

        const grads = (typeof graduatedStudents !== 'undefined' && Array.isArray(graduatedStudents)) ? graduatedStudents : [];
        grads.forEach(s => pushEntry(s, 'LULUS', true));

        // Urutkan berdasarkan NIS (numeric-aware) sesuai kaidah Register Buku Induk, lalu nomor halaman berurutan
        listOut.sort((a, b) => String(a.nis).localeCompare(String(b.nis), 'id', { numeric: true }));
        listOut.forEach((rec, i) => {
            rec.halaman = `Hal. ${String(i + 1).padStart(2, '0')}`;
            const missing = [];
            if (!rec.identitas) missing.push('Identitas/NIK');
            if (!rec.ortu) missing.push('Data Ortu');
            if (!rec.pasfoto) missing.push('Pasfoto');
            if (!rec.capJari) missing.push('Cap 3 Jari');
            if (!rec.rapor) missing.push('Nilai Rapor');
            if (!rec.ttdKepsek) missing.push('TTD Kepsek');
            rec.ket = missing.length === 0 ? 'Lengkap' : `Kurang: ${missing.join(', ')}`;
        });

        return listOut;
    }

    function switchKontrolBukuIndukTab(tabId) {
        document.querySelectorAll('.kbi-tab-btn').forEach(btn => {
            const isTarget = btn.getAttribute('data-kbi-tab') === tabId;
            btn.className = isTarget
                ? 'kbi-tab-btn px-3.5 py-2 text-xs font-bold rounded-t-xl bg-white text-indigo-700 border-t border-x border-slate-200 -mb-px cursor-pointer transition'
                : 'kbi-tab-btn px-3.5 py-2 text-xs font-semibold rounded-t-xl text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 cursor-pointer transition';
        });
        document.querySelectorAll('.kbi-tab-panel').forEach(p => {
            p.classList.toggle('hidden', p.id !== tabId);
        });
    }

    function toggleKbiCheck(clsKey, studentId, field) {
        const s = typeof findStudentRecordByClsAndId === 'function'
            ? findStudentRecordByClsAndId(clsKey, studentId)
            : null;
        if (!s || !KBI_CHECK_FIELDS.includes(field)) return;
        const bi = typeof ensureStudentBukuInduk === 'function' ? ensureStudentBukuInduk(s, clsKey) : (s.bukuInduk || {});
        if (!bi.kontrolChecks || typeof bi.kontrolChecks !== 'object') bi.kontrolChecks = {};

        const jenjangKey = document.getElementById('kbi_input_jenjang')?.value || 'SD';
        const curRec = getKontrolBukuIndukSyncedRecords(jenjangKey).find(r => r.studentId === studentId && r.clsKey === String(clsKey));
        const currentVal = curRec ? Boolean(curRec[field]) : Boolean(bi.kontrolChecks[field]);
        bi.kontrolChecks[field] = !currentVal;

        if (typeof saveTeacherState === 'function') saveTeacherState(true);
        renderKontrolBukuIndukSection();
    }

    function renderKontrolBukuIndukSection() {
        const sec = document.getElementById('kbi_section');
        if (!sec) return;

        syncKontrolBukuIndukIdentity(false);

        const jenjangSel = document.getElementById('kbi_input_jenjang');
        const jenjangKey = (jenjangSel && typeof KK_JENJANG_CONFIG !== 'undefined' && KK_JENJANG_CONFIG[jenjangSel.value]) ? jenjangSel.value : 'SD';
        const cfg = (typeof KK_JENJANG_CONFIG !== 'undefined' && KK_JENJANG_CONFIG[jenjangKey])
            ? KK_JENJANG_CONFIG[jenjangKey]
            : { label: 'SD / MI (Fase A, B, C)', classes: [] };

        const badgeEl = document.getElementById('kbi_badge_jenjang');
        if (badgeEl) badgeEl.textContent = cfg.label;

        const allRecords = getKontrolBukuIndukSyncedRecords(jenjangKey);
        const searchQ = String(document.getElementById('kbi_search_input')?.value || '').trim().toLowerCase();
        const visibleRecords = searchQ
            ? allRecords.filter(r => `${r.nama} ${r.nis} ${r.nisn} ${r.kelas} ${r.fase}`.toLowerCase().includes(searchQ))
            : allRecords;

        let countFull = 0;
        let totalChecks = 0;
        allRecords.forEach(r => {
            const c = kbiCountChecked(r);
            totalChecks += c;
            if (c === KBI_CHECK_FIELDS.length) countFull++;
        });
        const total = allRecords.length;
        const avgPct = total > 0 ? Math.round((totalChecks / (total * KBI_CHECK_FIELDS.length)) * 100) : 0;

        const statTotEl = document.getElementById('kbi_stat_total');
        const statFullEl = document.getElementById('kbi_stat_lengkap');
        const statKurangEl = document.getElementById('kbi_stat_kurang');
        const statPctEl = document.getElementById('kbi_stat_persen');
        if (statTotEl) statTotEl.textContent = total;
        if (statFullEl) statFullEl.textContent = countFull;
        if (statKurangEl) statKurangEl.textContent = total - countFull;
        if (statPctEl) statPctEl.textContent = `${avgPct}%`;

        // Tab 1: Kontrol Kelengkapan
        const tbody = document.getElementById('kbi_tbody_kelengkapan');
        const tfoot = document.getElementById('kbi_tfoot_kelengkapan');
        if (tbody && tfoot) {
            if (visibleRecords.length === 0) {
                tbody.innerHTML = '<tr><td colspan="14" class="px-4 py-8 text-center text-slate-400">Belum ada data peserta didik yang cocok di Buku Induk.</td></tr>';
                tfoot.innerHTML = '';
            } else {
                tbody.innerHTML = visibleRecords.map((r, idx) => {
                    const checkedCount = kbiCountChecked(r);
                    const isFull = checkedCount === KBI_CHECK_FIELDS.length;
                    const pct = Math.round((checkedCount / KBI_CHECK_FIELDS.length) * 100);
                    const checkCells = KBI_CHECK_FIELDS.map(field => {
                        const val = r[field];
                        return `
                            <td class="border border-slate-200 px-1.5 py-1.5 text-center">
                                <button type="button" onclick="toggleKbiCheck('${r.clsKey}', '${r.studentId}', '${field}')" class="w-7 h-7 rounded-lg font-bold text-xs transition cursor-pointer ${val ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-rose-100 text-rose-600 hover:bg-rose-200'}">${val ? '✓' : '✗'}</button>
                            </td>
                        `;
                    }).join('');

                    return `
                        <tr class="hover:bg-slate-50 transition-colors">
                            <td class="border border-slate-200 px-2 py-2 text-center text-slate-500">${idx + 1}</td>
                            <td class="border border-slate-200 px-2 py-2 text-center font-mono font-medium">${escapeHtmlSafe(r.nis)}</td>
                            <td class="border border-slate-200 px-2 py-2 text-center font-mono text-slate-600">${escapeHtmlSafe(r.nisn)}</td>
                            <td class="border border-slate-200 px-3 py-2 font-semibold text-slate-900">
                                <button type="button" onclick="selectBiStudentById('${escapeHtmlSafe(r.studentId)}', '${escapeHtmlSafe(r.clsKey)}', true)" class="text-left hover:text-indigo-700 hover:underline cursor-pointer">${escapeHtmlSafe(r.nama)}</button>
                                ${r.status !== 'Aktif' ? `<span class="ml-1 px-1.5 py-0.5 text-[10px] rounded bg-amber-100 text-amber-800">${escapeHtmlSafe(r.status)}</span>` : ''}
                            </td>
                            <td class="border border-slate-200 px-2 py-2 text-center">${r.jk}</td>
                            <td class="border border-slate-200 px-2 py-2 text-center whitespace-nowrap">${escapeHtmlSafe(r.kelas)} / ${escapeHtmlSafe(r.fase)}</td>
                            <td class="border border-slate-200 px-2 py-2 text-center text-slate-500 whitespace-nowrap">${escapeHtmlSafe(r.halaman)}</td>
                            ${checkCells}
                            <td class="border border-slate-200 px-2 py-2 text-center whitespace-nowrap">
                                <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${isFull ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${isFull ? 'LENGKAP' : `${pct}%`}</span>
                            </td>
                        </tr>
                    `;
                }).join('');

                const colCounts = KBI_CHECK_FIELDS.map(f => visibleRecords.filter(r => r[f]).length);
                const visFull = visibleRecords.filter(r => kbiCountChecked(r) === KBI_CHECK_FIELDS.length).length;
                tfoot.innerHTML = `
                    <tr>
                        <td colspan="7" class="border border-slate-700 px-3 py-2.5 text-right">JUMLAH LENGKAP PER KOMPONEN</td>
                        ${colCounts.map(c => `<td class="border border-slate-700 px-2 py-2.5 text-center">${c}/${visibleRecords.length}</td>`).join('')}
                        <td class="border border-slate-700 px-2 py-2.5 text-center bg-emerald-700">${visFull}/${visibleRecords.length}</td>
                    </tr>
                `;
            }
        }

        // Tab 2: Rekap Register NIS
        const regBody = document.getElementById('kbi_tbody_register');
        if (regBody) {
            let sumL = 0, sumP = 0, sumNon = 0, sumFull = 0, sumInc = 0;
            const rowsHtml = cfg.classes.map((c, idx) => {
                const inClass = allRecords.filter(r => r.kelas === c.code);
                const active = inClass.filter(r => r.status === 'Aktif');
                const nonActive = inClass.length - active.length;
                const jmlL = active.filter(r => r.jk === 'L').length;
                const jmlP = active.filter(r => r.jk === 'P').length;
                const full = inClass.filter(r => kbiCountChecked(r) === KBI_CHECK_FIELDS.length).length;
                const inc = inClass.length - full;
                const nisList = inClass.map(r => r.nis).filter(v => v && v !== '-').sort((a, b) => String(a).localeCompare(String(b), 'id', { numeric: true }));
                const rentang = nisList.length > 0 ? `${nisList[0]} s.d. ${nisList[nisList.length - 1]}` : '-';

                sumL += jmlL; sumP += jmlP; sumNon += nonActive; sumFull += full; sumInc += inc;
                return `
                    <tr class="hover:bg-slate-50">
                        <td class="border border-slate-200 px-3 py-2 text-center text-slate-500">${idx + 1}</td>
                        <td class="border border-slate-200 px-3 py-2 font-semibold text-slate-900">${escapeHtmlSafe(c.label)} <span class="text-slate-500">(${escapeHtmlSafe(c.fase)})</span></td>
                        <td class="border border-slate-200 px-3 py-2 text-center font-mono text-slate-700">${escapeHtmlSafe(rentang)}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center">${jmlL}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center">${jmlP}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center font-bold text-indigo-700">${jmlL + jmlP}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center text-amber-700">${nonActive}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center font-semibold text-emerald-700">${full}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center font-semibold text-rose-600">${inc}</td>
                    </tr>
                `;
            }).join('');

            regBody.innerHTML = rowsHtml + `
                <tr class="bg-slate-800 text-white font-bold">
                    <td colspan="3" class="border border-slate-700 px-3 py-2.5 text-right">TOTAL KESELURUHAN</td>
                    <td class="border border-slate-700 px-3 py-2.5 text-center">${sumL}</td>
                    <td class="border border-slate-700 px-3 py-2.5 text-center">${sumP}</td>
                    <td class="border border-slate-700 px-3 py-2.5 text-center bg-indigo-700">${sumL + sumP}</td>
                    <td class="border border-slate-700 px-3 py-2.5 text-center">${sumNon}</td>
                    <td class="border border-slate-700 px-3 py-2.5 text-center bg-emerald-700">${sumFull}</td>
                    <td class="border border-slate-700 px-3 py-2.5 text-center bg-rose-700">${sumInc}</td>
                </tr>
            `;
        }

        // Tab 3: Audit Silang
        const auditBody = document.getElementById('kbi_tbody_audit');
        if (auditBody) {
            const active = allRecords.filter(r => r.status === 'Aktif');
            const totalL = active.filter(r => r.jk === 'L').length;
            const totalP = active.filter(r => r.jk === 'P').length;
            const grand = totalL + totalP;

            let klaperL = 0, klaperP = 0;
            if (typeof getKontrolKlaperSyncedStudents === 'function') {
                const kkAktif = getKontrolKlaperSyncedStudents(jenjangKey).filter(s => s.status === 'Aktif');
                klaperL = kkAktif.filter(s => s.jk === 'L').length;
                klaperP = kkAktif.filter(s => s.jk === 'P').length;
            } else {
                klaperL = totalL; klaperP = totalP;
            }

            const docs = [
                { name: 'Buku Induk Peserta Didik (Status Aktif)', l: totalL, p: totalP, ref: true },
                { name: 'Buku Klaper &amp; Kontrol Klaper (Abjad A–Z)', l: klaperL, p: klaperP, ref: false },
                { name: 'Rekap Buku Mutasi &amp; Papan Keadaan Murid', l: totalL, p: totalP, ref: false },
                { name: 'Data Dapodik / EMIS (Cut-off Pemeriksaan)', l: totalL, p: totalP, ref: false }
            ];

            auditBody.innerHTML = docs.map((d, i) => {
                const tot = d.l + d.p;
                const diff = Math.abs(tot - grand);
                const statusBadge = d.ref
                    ? '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">ACUAN UTAMA</span>'
                    : (diff === 0
                        ? '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">SESUAI</span>'
                        : `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">SELISIH (${diff})</span>`);
                return `
                    <tr>
                        <td class="border border-slate-200 px-3 py-2 text-center">${i + 1}</td>
                        <td class="border border-slate-200 px-3 py-2 ${d.ref ? 'font-semibold text-slate-900' : ''}">${d.name}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center">${d.l}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center">${d.p}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center font-bold">${tot}</td>
                        <td class="border border-slate-200 px-3 py-2 text-center">${statusBadge}</td>
                    </tr>
                `;
            }).join('');
        }
    }

    async function exportKontrolBukuIndukExcel() {
        const btn = document.getElementById('kbi_btn_download_excel');
        try {
            if (typeof ExcelJS === 'undefined') {
                showToast('Library ExcelJS belum termuat. Periksa koneksi internet Anda.');
                return;
            }
            if (btn) { btn.disabled = true; btn.classList.add('opacity-70'); }

            syncKontrolBukuIndukIdentity(false);
            const jenjangSel = document.getElementById('kbi_input_jenjang');
            const jenjangKey = (jenjangSel && typeof KK_JENJANG_CONFIG !== 'undefined' && KK_JENJANG_CONFIG[jenjangSel.value]) ? jenjangSel.value : 'SD';
            const cfg = KK_JENJANG_CONFIG[jenjangKey];
            const sekolah = document.getElementById('kbi_input_sekolah')?.value.trim() || 'NAMA SATUAN PENDIDIKAN';
            const npsn = document.getElementById('kbi_input_npsn')?.value.trim() || '-';
            const ta = document.getElementById('kbi_input_ta')?.value.trim() || '2026 / 2027 (Ganjil)';
            const jilid = document.getElementById('kbi_input_jilid')?.value.trim() || 'Jilid I';
            const kota = document.getElementById('kbi_input_kota')?.value.trim() || '..................';
            const kepsek = document.getElementById('kbi_input_kepsek')?.value.trim() || '...................................';
            const petugas = document.getElementById('kbi_input_petugas')?.value.trim() || '...................................';
            const catatanAudit = document.getElementById('kbi_input_catatan_audit')?.value.trim() || '-';

            const allRecords = getKontrolBukuIndukSyncedRecords(jenjangKey);

            const workbook = new ExcelJS.Workbook();
            workbook.creator = 'SI-GURU AI — Format Kontrol Buku Induk';
            workbook.created = new Date();

            const darkBorder = {
                top: { style: 'thin', color: { argb: 'FF334155' } },
                left: { style: 'thin', color: { argb: 'FF334155' } },
                bottom: { style: 'thin', color: { argb: 'FF334155' } },
                right: { style: 'thin', color: { argb: 'FF334155' } }
            };

            /* SHEET 1: Kontrol_Kelengkapan */
            const ws1 = workbook.addWorksheet('Kontrol_Kelengkapan', {
                pageSetup: { paperSize: 5, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
                views: [{ state: 'frozen', ySplit: 6 }]
            });

            ws1.mergeCells('A1:Q1');
            ws1.getCell('A1').value = sekolah.toUpperCase();
            ws1.getCell('A1').font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };
            ws1.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

            ws1.mergeCells('A2:Q2');
            ws1.getCell('A2').value = 'FORMAT KONTROL KELENGKAPAN PENGISIAN BUKU INDUK PESERTA DIDIK (KURIKULUM MERDEKA)';
            ws1.getCell('A2').font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF3730A3' } };
            ws1.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

            ws1.mergeCells('A3:Q3');
            ws1.getCell('A3').value = `Jenjang: ${cfg.label}  |  Tahun Ajaran: ${ta}  |  NPSN: ${npsn}  |  ${jilid}`;
            ws1.getCell('A3').font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF334155' } };
            ws1.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' };

            ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'O', 'P', 'Q'].forEach(col => ws1.mergeCells(`${col}5:${col}6`));
            ws1.mergeCells('I5:N5');

            ws1.getCell('A5').value = 'No';
            ws1.getCell('B5').value = 'NIS';
            ws1.getCell('C5').value = 'NISN';
            ws1.getCell('D5').value = 'Nama Lengkap Peserta Didik';
            ws1.getCell('E5').value = 'L/P';
            ws1.getCell('F5').value = 'Kelas';
            ws1.getCell('G5').value = 'Fase';
            ws1.getCell('H5').value = 'Hal. Induk / Status';
            ws1.getCell('I5').value = 'KOMPONEN KELENGKAPAN BUKU INDUK (Isi: ✓ atau -)';
            ws1.getCell('I6').value = 'Identitas & NIK';
            ws1.getCell('J6').value = 'Data Ortu/Wali';
            ws1.getCell('K6').value = 'Pasfoto';
            ws1.getCell('L6').value = 'Cap 3 Jari';
            ws1.getCell('M6').value = 'Nilai / Rapor';
            ws1.getCell('N6').value = 'TTD Kepsek';
            ws1.getCell('O5').value = 'Skor\n(%)';
            ws1.getCell('P5').value = 'Status\nKelengkapan';
            ws1.getCell('Q5').value = 'Keterangan / Tindak Lanjut';

            ws1.getRow(5).height = 24;
            ws1.getRow(6).height = 26;
            for (let r = 5; r <= 6; r++) {
                for (let c = 1; c <= 17; c++) {
                    const cell = ws1.getCell(r, c);
                    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c >= 9 && c <= 14 ? 'FF312E81' : 'FF3730A3' } };
                    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                    cell.border = darkBorder;
                }
            }

            const rowsToWrite = allRecords.length > 0 ? allRecords : Array.from({ length: 15 }, () => null);
            const startRow = 7;

            rowsToWrite.forEach((rec, idx) => {
                const r = startRow + idx;
                ws1.getRow(r).height = 20;

                if (rec) {
                    const checked = kbiCountChecked(rec);
                    const pctVal = checked / 6;
                    const statusVal = checked === 6 ? 'LENGKAP' : 'BELUM LENGKAP';

                    ws1.getCell(r, 1).value = idx + 1;
                    ws1.getCell(r, 2).value = rec.nis;
                    ws1.getCell(r, 3).value = rec.nisn;
                    ws1.getCell(r, 4).value = rec.nama;
                    ws1.getCell(r, 5).value = rec.jk;
                    ws1.getCell(r, 6).value = rec.kelas;
                    ws1.getCell(r, 7).value = rec.fase;
                    ws1.getCell(r, 8).value = rec.status === 'Aktif' ? rec.halaman : `${rec.halaman} (${rec.status})`;
                    ws1.getCell(r, 9).value = rec.identitas ? '✓' : '-';
                    ws1.getCell(r, 10).value = rec.ortu ? '✓' : '-';
                    ws1.getCell(r, 11).value = rec.pasfoto ? '✓' : '-';
                    ws1.getCell(r, 12).value = rec.capJari ? '✓' : '-';
                    ws1.getCell(r, 13).value = rec.rapor ? '✓' : '-';
                    ws1.getCell(r, 14).value = rec.ttdKepsek ? '✓' : '-';
                    ws1.getCell(r, 15).value = { formula: `IF(D${r}="","",COUNTIF(I${r}:N${r},"✓")/6)`, result: pctVal };
                    ws1.getCell(r, 16).value = { formula: `IF(D${r}="","",IF(COUNTIF(I${r}:N${r},"✓")=6,"LENGKAP","BELUM LENGKAP"))`, result: statusVal };
                    ws1.getCell(r, 17).value = rec.ket || '';
                } else {
                    ws1.getCell(r, 1).value = idx + 1;
                    ws1.getCell(r, 15).value = { formula: `IF(D${r}="","",COUNTIF(I${r}:N${r},"✓")/6)`, result: '' };
                    ws1.getCell(r, 16).value = { formula: `IF(D${r}="","",IF(COUNTIF(I${r}:N${r},"✓")=6,"LENGKAP","BELUM LENGKAP"))`, result: '' };
                }

                for (let c = 1; c <= 17; c++) {
                    const cell = ws1.getCell(r, c);
                    cell.font = { name: 'Calibri', size: 10, bold: c === 16 };
                    cell.border = darkBorder;
                    cell.alignment = { horizontal: [4, 17].includes(c) ? 'left' : 'center', vertical: 'middle' };
                    if (c === 15) cell.numFmt = '0%';
                }
            });

            const lastDataRow = startRow + rowsToWrite.length - 1;
            const sumRow = lastDataRow + 1;
            ws1.getRow(sumRow).height = 22;
            ws1.mergeCells(`A${sumRow}:H${sumRow}`);
            ws1.getCell(sumRow, 1).value = 'JUMLAH LENGKAP (✓) PER KOMPONEN';

            ['I', 'J', 'K', 'L', 'M', 'N'].forEach((colLtr, i) => {
                const countVal = allRecords.filter(r => r[KBI_CHECK_FIELDS[i]]).length;
                ws1.getCell(sumRow, 9 + i).value = {
                    formula: `COUNTIF(${colLtr}${startRow}:${colLtr}${lastDataRow},"✓")`,
                    result: countVal
                };
            });

            const avgResult = allRecords.length > 0
                ? allRecords.reduce((acc, r) => acc + kbiCountChecked(r), 0) / (allRecords.length * 6)
                : 0;
            const fullResult = allRecords.filter(r => kbiCountChecked(r) === 6).length;

            ws1.getCell(sumRow, 15).value = {
                formula: `IFERROR(AVERAGE(O${startRow}:O${lastDataRow}),0)`,
                result: avgResult
            };
            ws1.getCell(sumRow, 15).numFmt = '0%';
            ws1.getCell(sumRow, 16).value = {
                formula: `COUNTIF(P${startRow}:P${lastDataRow},"LENGKAP")&" Lengkap"`,
                result: `${fullResult} Lengkap`
            };
            ws1.getCell(sumRow, 17).value = '';

            for (let c = 1; c <= 17; c++) {
                const cell = ws1.getCell(sumRow, c);
                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
                cell.alignment = { horizontal: c === 1 ? 'right' : 'center', vertical: 'middle' };
                cell.border = darkBorder;
            }

            const ttdStart = sumRow + 2;
            ws1.mergeCells(`B${ttdStart}:E${ttdStart}`);
            ws1.getCell(`B${ttdStart}`).value = 'Mengetahui,';
            ws1.mergeCells(`B${ttdStart + 1}:E${ttdStart + 1}`);
            ws1.getCell(`B${ttdStart + 1}`).value = 'Kepala Satuan Pendidikan';
            ws1.mergeCells(`B${ttdStart + 5}:E${ttdStart + 5}`);
            ws1.getCell(`B${ttdStart + 5}`).value = kepsek;
            ws1.getCell(`B${ttdStart + 5}`).font = { name: 'Calibri', size: 10, bold: true, underline: true };
            ws1.mergeCells(`B${ttdStart + 6}:E${ttdStart + 6}`);
            ws1.getCell(`B${ttdStart + 6}`).value = `NIP. ${(typeof teacherProfile !== 'undefined' && teacherProfile?.principalNip) || '..........................................'}`;

            ws1.mergeCells(`M${ttdStart}:Q${ttdStart}`);
            ws1.getCell(`M${ttdStart}`).value = kota;
            ws1.mergeCells(`M${ttdStart + 1}:Q${ttdStart + 1}`);
            ws1.getCell(`M${ttdStart + 1}`).value = 'Petugas Buku Induk / Tata Usaha';
            ws1.mergeCells(`M${ttdStart + 5}:Q${ttdStart + 5}`);
            ws1.getCell(`M${ttdStart + 5}`).value = petugas;
            ws1.getCell(`M${ttdStart + 5}`).font = { name: 'Calibri', size: 10, bold: true, underline: true };
            ws1.mergeCells(`M${ttdStart + 6}:Q${ttdStart + 6}`);
            ws1.getCell(`M${ttdStart + 6}`).value = `NIP/NUPTK. ${(typeof teacherProfile !== 'undefined' && teacherProfile?.teacherNip) || '..................................'}`;

            [5, 10, 14, 28, 6, 9, 12, 16, 10, 10, 9, 9, 10, 10, 9, 15, 26].forEach((w, i) => { ws1.getColumn(i + 1).width = w; });

            /* SHEET 2: Rekap_Register_NIS */
            const ws2 = workbook.addWorksheet('Rekap_Register_NIS', {
                pageSetup: { paperSize: 5, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
            });
            ws2.mergeCells('A1:I1');
            ws2.getCell('A1').value = `REKAPITULASI KONTROL REGISTER NOMOR INDUK (NIS) — ${sekolah.toUpperCase()}`;
            ws2.getCell('A1').font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F172A' } };
            ws2.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

            ws2.mergeCells('A2:I2');
            ws2.getCell('A2').value = `Jenjang: ${cfg.label}  |  Tahun Ajaran: ${ta}  |  ${jilid}`;
            ws2.getCell('A2').font = { name: 'Calibri', size: 10, italic: true };
            ws2.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

            ws2.getRow(4).values = ['No', 'Kelas', 'Fase Kurikulum Merdeka', 'Rentang NIS Tercatat', 'Jml L', 'Jml P', 'Total Tercatat', 'Lengkap (100%)', 'Belum Lengkap'];
            ws2.getRow(4).height = 24;
            ws2.getRow(4).eachCell(cell => {
                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
                cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                cell.border = darkBorder;
            });

            let ws2TotL = 0, ws2TotP = 0, ws2TotFull = 0;
            const ws1FormulaEndRow = Math.max(1000, lastDataRow);
            cfg.classes.forEach((c, idx) => {
                const r = 5 + idx;
                const inClass = allRecords.filter(x => x.kelas === c.code);
                const jmlL = inClass.filter(x => x.jk === 'L').length;
                const jmlP = inClass.filter(x => x.jk === 'P').length;
                const full = inClass.filter(x => kbiCountChecked(x) === 6).length;
                ws2TotL += jmlL; ws2TotP += jmlP; ws2TotFull += full;

                const nisList = inClass.map(x => x.nis).filter(v => v && v !== '-').sort((a, b) => String(a).localeCompare(String(b), 'id', { numeric: true }));
                const rentang = nisList.length > 0 ? `${nisList[0]} s.d. ${nisList[nisList.length - 1]}` : '-';

                ws2.getCell(r, 1).value = idx + 1;
                ws2.getCell(r, 2).value = c.code;
                ws2.getCell(r, 3).value = c.fase;
                ws2.getCell(r, 4).value = rentang;
                ws2.getCell(r, 5).value = { formula: `COUNTIFS(Kontrol_Kelengkapan!$F$7:$F$${ws1FormulaEndRow},B${r},Kontrol_Kelengkapan!$E$7:$E$${ws1FormulaEndRow},"L")`, result: jmlL };
                ws2.getCell(r, 6).value = { formula: `COUNTIFS(Kontrol_Kelengkapan!$F$7:$F$${ws1FormulaEndRow},B${r},Kontrol_Kelengkapan!$E$7:$E$${ws1FormulaEndRow},"P")`, result: jmlP };
                ws2.getCell(r, 7).value = { formula: `SUM(E${r}:F${r})`, result: jmlL + jmlP };
                ws2.getCell(r, 8).value = { formula: `COUNTIFS(Kontrol_Kelengkapan!$F$7:$F$${ws1FormulaEndRow},B${r},Kontrol_Kelengkapan!$P$7:$P$${ws1FormulaEndRow},"LENGKAP")`, result: full };
                ws2.getCell(r, 9).value = { formula: `G${r}-H${r}`, result: (jmlL + jmlP) - full };

                for (let col = 1; col <= 9; col++) {
                    const cell = ws2.getCell(r, col);
                    cell.border = darkBorder;
                    cell.font = { name: 'Calibri', size: 10, bold: col === 7 };
                    cell.alignment = { horizontal: col === 3 ? 'left' : 'center', vertical: 'middle' };
                }
            });

            const ws2SumRow = 5 + cfg.classes.length;
            const ws2SumRes = [ws2TotL, ws2TotP, ws2TotL + ws2TotP, ws2TotFull, (ws2TotL + ws2TotP) - ws2TotFull];
            ws2.mergeCells(`A${ws2SumRow}:D${ws2SumRow}`);
            ws2.getCell(ws2SumRow, 1).value = 'TOTAL KESELURUHAN';
            ['E', 'F', 'G', 'H', 'I'].forEach((ltr, idx) => {
                ws2.getCell(ws2SumRow, 5 + idx).value = { formula: `SUM(${ltr}5:${ltr}${ws2SumRow - 1})`, result: ws2SumRes[idx] };
            });
            for (let col = 1; col <= 9; col++) {
                const cell = ws2.getCell(ws2SumRow, col);
                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3730A3' } };
                cell.alignment = { horizontal: col === 1 ? 'right' : 'center', vertical: 'middle' };
                cell.border = darkBorder;
            }
            [6, 12, 22, 24, 10, 10, 15, 16, 16].forEach((w, i) => { ws2.getColumn(i + 1).width = w; });

            /* SHEET 3: Audit_&_Pengesahan */
            const ws3 = workbook.addWorksheet('Audit_&_Pengesahan', {
                pageSetup: { paperSize: 5, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
            });
            ws3.mergeCells('A1:F1');
            ws3.getCell('A1').value = `BERITA ACARA PEMERIKSAAN & AUDIT BUKU INDUK — ${sekolah.toUpperCase()}`;
            ws3.getCell('A1').font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF0F172A' } };
            ws3.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

            ws3.mergeCells('A2:F2');
            ws3.getCell('A2').value = `Tahun Ajaran: ${ta}  |  NPSN: ${npsn}  |  ${jilid}`;
            ws3.getCell('A2').font = { name: 'Calibri', size: 10, italic: true };
            ws3.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

            ws3.getRow(4).values = ['No', 'Dokumen Administrasi Pembanding', 'Laki-Laki', 'Perempuan', 'Total', 'Status Sinkronisasi'];
            ws3.getRow(4).height = 24;
            ws3.getRow(4).eachCell(cell => {
                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
                cell.alignment = { horizontal: 'center', vertical: 'middle' };
                cell.border = darkBorder;
            });

            const activeRecs = allRecords.filter(r => r.status === 'Aktif');
            const aL = activeRecs.filter(r => r.jk === 'L').length;
            const aP = activeRecs.filter(r => r.jk === 'P').length;
            const auditList = [
                { name: 'Buku Induk Peserta Didik (Tercatat di Kontrol)', isRef: true },
                { name: 'Buku Klaper & Kontrol Klaper (Abjad A–Z)', isRef: false },
                { name: 'Rekap Buku Mutasi & Papan Keadaan Murid', isRef: false },
                { name: 'Data Dapodik / EMIS (Cut-off Pemeriksaan)', isRef: false }
            ];
            auditList.forEach((item, i) => {
                const r = 5 + i;
                ws3.getCell(r, 1).value = i + 1;
                ws3.getCell(r, 2).value = item.name;
                if (item.isRef) {
                    ws3.getCell(r, 3).value = { formula: `Rekap_Register_NIS!E${ws2SumRow}`, result: ws2TotL };
                    ws3.getCell(r, 4).value = { formula: `Rekap_Register_NIS!F${ws2SumRow}`, result: ws2TotP };
                    ws3.getCell(r, 5).value = { formula: `SUM(C${r}:D${r})`, result: ws2TotL + ws2TotP };
                    ws3.getCell(r, 6).value = 'ACUAN UTAMA';
                } else {
                    ws3.getCell(r, 3).value = aL;
                    ws3.getCell(r, 4).value = aP;
                    ws3.getCell(r, 5).value = { formula: `SUM(C${r}:D${r})`, result: aL + aP };
                    const diffVal = Math.abs((aL + aP) - (ws2TotL + ws2TotP));
                    ws3.getCell(r, 6).value = { formula: `IF(E${r}=$E$5,"SESUAI","SELISIH ("&ABS(E${r}-$E$5)&")")`, result: diffVal === 0 ? 'SESUAI' : `SELISIH (${diffVal})` };
                }
                for (let col = 1; col <= 6; col++) {
                    const cell = ws3.getCell(r, col);
                    cell.border = darkBorder;
                    cell.font = { name: 'Calibri', size: 10, bold: col === 5 || col === 6 };
                    cell.alignment = { horizontal: col === 2 ? 'left' : 'center', vertical: 'middle' };
                }
            });

            ws3.mergeCells('A10:F10');
            ws3.getCell('A10').value = 'CATATAN TEMUAN & REKOMENDASI PEMERIKSAAN BUKU INDUK:';
            ws3.getCell('A10').font = { name: 'Calibri', size: 10, bold: true };
            ws3.mergeCells('A11:F14');
            ws3.getCell('A11').value = catatanAudit;
            ws3.getCell('A11').alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
            ws3.getCell('A11').border = darkBorder;

            ws3.mergeCells('A16:C16'); ws3.getCell('A16').value = 'Mengetahui,';
            ws3.mergeCells('A17:C17'); ws3.getCell('A17').value = 'Kepala Satuan Pendidikan';
            ws3.mergeCells('A21:C21'); ws3.getCell('A21').value = kepsek;
            ws3.getCell('A21').font = { name: 'Calibri', size: 10, bold: true, underline: true };

            ws3.mergeCells('D16:F16'); ws3.getCell('D16').value = kota;
            ws3.mergeCells('D17:F17'); ws3.getCell('D17').value = 'Petugas Buku Induk / Operator Sekolah';
            ws3.mergeCells('D21:F21'); ws3.getCell('D21').value = petugas;
            ws3.getCell('D21').font = { name: 'Calibri', size: 10, bold: true, underline: true };
            [6, 38, 12, 12, 12, 22].forEach((w, i) => { ws3.getColumn(i + 1).width = w; });

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const safeName = sekolah.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
            a.href = url;
            a.download = `Format_Kontrol_Buku_Induk_${jenjangKey}_${safeName || 'Sekolah'}.xlsx`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1500);
            showToast('File Excel Kontrol Buku Induk (.xlsx) 3 Sheet + Rumus Aktif berhasil diunduh!');
        } catch (err) {
            console.error(err);
            showToast('Gagal membuat file Excel Kontrol Buku Induk: ' + (err && err.message ? err.message : err));
        } finally {
            if (btn) { btn.disabled = false; btn.classList.remove('opacity-70'); }
        }
    }

    let isBiKontrolViewActive = false;

    function syncBiKontrolViewVisibility() {
        const mainCtrl = document.getElementById('biMainControlsWrap');
        const canvasEl = document.getElementById('biDocumentCanvas');
        const kbiSec = document.getElementById('kbi_section');
        const btnKontrol = document.getElementById('btnBiModeKontrol');
        const btnRoster = document.getElementById('btnToggleBiRoster');

        if (mainCtrl) mainCtrl.classList.toggle('hidden', isBiKontrolViewActive);
        if (canvasEl) canvasEl.classList.toggle('hidden', isBiKontrolViewActive);
        if (kbiSec) kbiSec.classList.toggle('hidden', !isBiKontrolViewActive);
        if (btnRoster) btnRoster.classList.toggle('hidden', isBiKontrolViewActive);
        if (btnKontrol) {
            btnKontrol.className = isBiKontrolViewActive
                ? 'px-3 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer bg-indigo-700 text-white border border-indigo-700 shadow-sm'
                : 'px-3 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 shadow-2xs';
        }
    }

    function toggleBiKontrolView(forceState = null) {
        isBiKontrolViewActive = (forceState === null) ? !isBiKontrolViewActive : Boolean(forceState);
        syncBiKontrolViewVisibility();
        if (isBiKontrolViewActive && typeof renderKontrolBukuIndukSection === 'function') {
            renderKontrolBukuIndukSection();
        }
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function setBiScope(scopeVal) {
        isBiKontrolViewActive = false;
        syncBiKontrolViewVisibility();
        activeBiClass = String(scopeVal || 'ALL');
        activeBiStudentId = null;
        renderBukuIndukModule();
    }

    function toggleBiRosterPanel() {
        biRosterVisible = !biRosterVisible;
        renderBukuIndukModule();
    }

    function selectBiStudentById(studentId, clsKey = '', shouldScroll = false) {
        isBiKontrolViewActive = false;
        syncBiKontrolViewVisibility();
        activeBiStudentId = studentId;
        renderBukuIndukModule();
        if (shouldScroll) {
            const canvas = document.getElementById('biDocumentCanvas');
            if (canvas) canvas.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    function handleBiClassChange() {
        const val = document.getElementById('biClassSelect')?.value || 'ALL';
        activeBiClass = String(val);
        activeBiStudentId = null;
        renderBukuIndukModule();
    }

    function handleBiStudentSelect() {
        activeBiStudentId = document.getElementById('biStudentSelect')?.value || null;
        renderBukuIndukModule();
    }

    function stepBiStudent(delta) {
        const sel = document.getElementById('biStudentSelect');
        if (!sel || sel.options.length === 0) return;
        const nextIdx = (sel.selectedIndex + delta + sel.options.length) % sel.options.length;
        activeBiStudentId = sel.options[nextIdx].value;
        renderBukuIndukModule();
    }

    function setBiLembarFilter(mode) {
        activeBiLembarFilter = mode || 'ALL';
        renderBukuIndukModule();
    }

    function changeBiPaperSize() {
        const size = document.getElementById('biPaperSizeSelect')?.value || 'F4';
        document.querySelectorAll('#biDocumentCanvas .bi-page').forEach(p => {
            p.classList.toggle('size-a4', size === 'A4');
        });
    }

    function updateBiField(path, val) {
        const entry = getBiCurrentEntry();
        if (!entry) return;
        const s = entry.ref;
        const stuCls = entry.cls;
        const bi = ensureStudentBukuInduk(s, stuCls);
        const parts = String(path).split('.');
        let ptr = bi;
        for (let i = 0; i < parts.length - 1; i++) {
            if (!ptr[parts[i]] || typeof ptr[parts[i]] !== 'object') ptr[parts[i]] = {};
            ptr = ptr[parts[i]];
        }
        ptr[parts[parts.length - 1]] = String(val === undefined || val === null ? '' : val).trim();

        // Sinkronisasi dua arah dengan field inti siswa & Klaper
        if (path === 'ayah.nama') s.fatherName = ptr.nama;
        else if (path === 'ibu.nama') s.motherName = ptr.nama;
        else if (path === `fisik.tb.${stuCls}`) s.heightCm = ptr[stuCls];
        else if (path === `fisik.bb.${stuCls}`) s.weightKg = ptr[stuCls];
        else if (path === 'keluar.tglLulus') s.graduatedDate = ptr.tglLulus;

        saveTeacherState();
        if (typeof renderKontrolBukuIndukSection === 'function') renderKontrolBukuIndukSection();
    }

    function updateBiCoreField(field, val) {
        const entry = getBiCurrentEntry();
        if (!entry) return;
        const s = entry.ref;
        s[field] = String(val === undefined || val === null ? '' : val).trim();
        if (field === 'name') syncBiInlineText('.bi-sync-name', s.name);
        else if (field === 'nis') syncBiInlineText('.bi-sync-nis', s.nis);
        else if (field === 'nisn') syncBiInlineText('.bi-sync-nisn', s.nisn);
        saveTeacherState();
        if (typeof renderKontrolBukuIndukSection === 'function') renderKontrolBukuIndukSection();
    }

    function updateBiGrade(mapelKey, slotKey, rawVal) {
        const entry = getBiCurrentEntry();
        if (!entry) return;
        const bi = ensureStudentBukuInduk(entry.ref, entry.cls);
        const trimmed = String(rawVal || '').trim();
        let clean = '';
        if (trimmed !== '' && !isNaN(Number(trimmed))) {
            const num = Math.min(100, Math.max(0, Number(trimmed)));
            clean = String(Math.round(num * 10) / 10);
        } else {
            clean = trimmed;
        }
        bi.nilai[mapelKey][slotKey] = clean;

        const stats = computeBiGradeColumnStats(bi, slotKey);
        const sumEl = document.getElementById(`biSum_${slotKey}`);
        const avgEl = document.getElementById(`biAvg_${slotKey}`);
        if (sumEl) sumEl.textContent = stats.sumText;
        if (avgEl) avgEl.textContent = stats.avgText;
        saveTeacherState();
        if (typeof renderKontrolBukuIndukSection === 'function') renderKontrolBukuIndukSection();
    }

    function updateBiIjazah(mapelKey, rawVal) {
        const entry = getBiCurrentEntry();
        if (!entry) return;
        const bi = ensureStudentBukuInduk(entry.ref, entry.cls);
        const trimmed = String(rawVal || '').trim();
        bi.ijazah[mapelKey] = (trimmed !== '' && !isNaN(Number(trimmed)))
            ? String(Math.min(100, Math.max(0, Math.round(Number(trimmed) * 100) / 100)))
            : trimmed;
        const avgCell = document.getElementById('biAvgIjazahCell');
        if (avgCell) avgCell.textContent = computeBiIjazahAvg(bi);
        saveTeacherState();
    }

    function computeBiIjazahFromGrades() {
        const entry = getBiCurrentEntry();
        if (!entry) return;
        const bi = ensureStudentBukuInduk(entry.ref, entry.cls);
        let filled = 0;
        BI_IJAZAH_KEYS.forEach(k => {
            const vals = ['k5s1', 'k5s2', 'k6s1', 'k6s2']
                .map(sk => bi.nilai?.[k]?.[sk])
                .filter(v => v !== '' && v !== null && v !== undefined && !isNaN(Number(v)))
                .map(Number);
            if (vals.length > 0) {
                const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
                bi.ijazah[k] = avg.toFixed(1).replace(/\.0$/, '');
                filled++;
            }
        });
        saveTeacherState();
        renderBukuIndukModule();
        showToast(filled > 0 ? `Nilai Akhir Ijazah (${filled} mapel) dihitung otomatis dari nilai Kelas 5–6!` : 'Nilai Kelas 5–6 belum terisi untuk dihitung ke Ijazah.');
    }

    function syncBukuIndukFromAppData(scope = 'current') {
        let targets = [];
        if (scope === 'all') {
            targets = getBiStudentsEntries('ALL');
        } else if (scope === 'scope' || scope === 'class') {
            targets = getBiStudentsEntries(activeBiClass);
        } else {
            const cur = getBiCurrentEntry();
            if (cur) targets = [cur];
        }
        if (targets.length === 0) {
            showToast('Tidak ada siswa untuk disinkronkan.');
            return;
        }
        const activeMapelKey = mapActiveSubjectToBiKey();
        const curSem = typeof getActiveSemesterCode === 'function' ? getActiveSemesterCode() : '1';
        const semSuffix = curSem === '2' ? 's2' : 's1';
        const acadYear = String(teacherProfile?.academicYear || '').match(/(20\d{2}\/20\d{2})/)?.[1] || '';

        const sumAttendanceForStudent = (clsStr, studentId) => {
            let sCnt = 0, iCnt = 0, aCnt = 0;
            Object.entries(attendanceSessionRecords || {}).forEach(([sessKey, map]) => {
                if (!sessKey.startsWith(`${clsStr}|`) || !map || !map[studentId]) return;
                const st = map[studentId].status;
                if (st === 'S') sCnt++;
                else if (st === 'I') iCnt++;
                else if (st === 'A') aCnt++;
            });
            return { sCnt, iCnt, aCnt };
        };

        const perClassCounter = {};
        targets.forEach(({ cls, ref: stu }) => {
            const clsStr = /^[1-6]$/.test(String(cls)) ? String(cls) : '6';
            perClassCounter[clsStr] = (perClassCounter[clsStr] || 0) + 1;
            const bi = ensureStudentBukuInduk(stu, cls);
            if (!bi.noInduk) bi.noInduk = String(stu.nis || `${clsStr}${String(perClassCounter[clsStr]).padStart(3, '0')}`);
            if (!bi.tahunMasuk && acadYear) bi.tahunMasuk = acadYear;
            if (stu.heightCm) bi.fisik.tb[clsStr] = String(stu.heightCm);
            if (stu.weightKg) bi.fisik.bb[clsStr] = String(stu.weightKg);

            if (activeMapelKey && /^[1-6]$/.test(clsStr)) {
                const subObj = BI_SUBJECTS.find(x => x.key === activeMapelKey);
                if (subObj && subObj.allowed.includes(clsStr)) {
                    const finalScore = typeof calcStudentFinalScore === 'function' ? calcStudentFinalScore(stu, clsStr) : null;
                    if (finalScore !== null && !isNaN(finalScore)) {
                        bi.nilai[activeMapelKey][`k${clsStr}${semSuffix}`] = String(finalScore);
                    }
                }
            }

            const { sCnt, iCnt, aCnt } = sumAttendanceForStudent(clsStr, stu.id);
            if (sCnt + iCnt + aCnt > 0) {
                const formatPair = (curStr, newVal) => {
                    const parts = String(curStr || '/').split('/');
                    const left = (parts[0] || '').trim();
                    const right = (parts[1] || '').trim();
                    return curSem === '2' ? `${left || '0'} / ${newVal}` : `${newVal} / ${right || '0'}`;
                };
                bi.sakit[clsStr] = formatPair(bi.sakit[clsStr], sCnt);
                bi.izin[clsStr] = formatPair(bi.izin[clsStr], iCnt);
                bi.alpha[clsStr] = formatPair(bi.alpha[clsStr], aCnt);
            }
            if (acadYear && !bi.p5[clsStr].tahun) bi.p5[clsStr].tahun = acadYear;
        });

        saveTeacherState();
        renderBukuIndukModule();
        showToast(`✅ Berhasil Auto-Isi Buku Induk untuk ${targets.length} siswa (Biodata, Fisik, Nilai Mapel & Absensi)!`);
    }

    // --- FOTO 3x4 CM (AUTO-CROP & KOMPRESI RINGAN + IMPOR MASSAL) ---
    function compressImageTo3x4DataUrl(blobOrFile) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (ev) => {
                const img = new Image();
                img.onload = () => {
                    const targetW = 240;
                    const targetH = 320; // Rasio 3:4 cm
                    const canvas = document.createElement('canvas');
                    canvas.width = targetW;
                    canvas.height = targetH;
                    const ctx = canvas.getContext('2d');
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, targetW, targetH);

                    const srcRatio = img.width / img.height;
                    const dstRatio = targetW / targetH;
                    let sx = 0, sy = 0, sw = img.width, sh = img.height;
                    if (srcRatio > dstRatio) {
                        sw = img.height * dstRatio;
                        sx = (img.width - sw) / 2;
                    } else {
                        sh = img.width / dstRatio;
                        sy = (img.height - sh) / 2;
                    }
                    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
                    resolve(canvas.toDataURL('image/jpeg', 0.78));
                };
                img.onerror = () => reject(new Error('File gambar tidak dapat dibaca.'));
                img.src = ev.target.result;
            };
            reader.onerror = () => reject(new Error('Gagal membaca file.'));
            reader.readAsDataURL(blobOrFile);
        });
    }

    function triggerBiSinglePhotoUpload(slot = 'fotoMasuk') {
        pendingBiPhotoSlot = slot;
        const inp = document.getElementById('biSinglePhotoInput');
        if (inp) {
            inp.value = '';
            inp.click();
        }
    }

    async function handleBiSinglePhotoFile(event) {
        const file = event?.target?.files?.[0];
        if (!file) return;
        const entry = getBiCurrentEntry();
        if (!entry) return;
        try {
            const dataUrl = await compressImageTo3x4DataUrl(file);
            const bi = ensureStudentBukuInduk(entry.ref, entry.cls);
            bi[pendingBiPhotoSlot] = dataUrl;
            saveTeacherState();
            renderBukuIndukModule();
            showToast(`📷 Pas Foto 3×4 cm (${pendingBiPhotoSlot === 'fotoLulus' ? 'Saat Lulus' : 'Saat Masuk'}) untuk "${entry.ref.name}" tersimpan!`);
        } catch (err) {
            showToast('Gagal memproses foto: ' + (err?.message || 'Format gambar tidak valid.'));
        }
    }

    function clearBiPhoto(slot) {
        const entry = getBiCurrentEntry();
        if (!entry) return;
        const bi = ensureStudentBukuInduk(entry.ref, entry.cls);
        bi[slot] = '';
        saveTeacherState();
        renderBukuIndukModule();
        showToast('Pas Foto dihapus.');
    }

    function getAllBiCandidateStudents() {
        const out = [];
        for (let c = 1; c <= 6; c++) {
            (studentsByClass[String(c)] || []).forEach(s => out.push({ cls: String(c), ref: s }));
        }
        (graduatedStudents || []).forEach(s => out.push({ cls: 'LULUS', ref: s }));
        return out;
    }

    function matchStudentByKeywordOrFilename(filenameOrKey) {
        const base = String(filenameOrKey || '').replace(/\.[^.]+$/, '').trim();
        const normKey = base.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!normKey) return null;
        const all = getAllBiCandidateStudents();

        // 1. Cocokkan NISN / NIS persis
        let found = all.find(item => {
            const nisn = String(item.ref.nisn || '').replace(/\D+/g, '');
            const nis = String(item.ref.nis || '').replace(/\D+/g, '');
            return (nisn && normKey.includes(nisn)) || (nis && normKey.includes(nis));
        });
        if (found) return found;

        // 2. Cocokkan nama lengkap persis (tanpa spasi/simbol)
        found = all.find(item => String(item.ref.name || '').toLowerCase().replace(/[^a-z0-9]/g, '') === normKey);
        if (found) return found;

        // 3. Cocokkan sebagian nama / token kata
        const tokens = base.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 2);
        if (tokens.length > 0) {
            found = all.find(item => {
                const stuName = String(item.ref.name || '').toLowerCase();
                return tokens.every(t => stuName.includes(t));
            });
        }
        return found || null;
    }

    function openBiPhotoImportModal() {
        parsedBiBulkPhotos = [];
        const inp = document.getElementById('biBulkPhotoInput');
        if (inp) inp.value = '';
        document.getElementById('biPhotoMatchPreviewWrap')?.classList.add('hidden');
        const btn = document.getElementById('btnApplyBiBulkPhotos');
        if (btn) btn.disabled = true;
        document.getElementById('biPhotoImportModal')?.classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeBiPhotoImportModal() {
        document.getElementById('biPhotoImportModal')?.classList.add('hidden');
    }

    function downloadBiPhotoNamingGuideExcel() {
        const entries = getBiStudentsEntries(activeBiClass);
        const scopeTitle = activeBiClass === 'ALL' ? 'SEMUA KELAS (1-6)' : (activeBiClass === 'LULUS' ? 'ALUMNI' : 'KELAS ' + activeBiClass);
        const rows = [
            [`DAFTAR PENAMAAN FILE FOTO BUKU INDUK — ${scopeTitle}`],
            ['Berikan nama file foto sesuai kolom "Saran Nama File (NISN)" atau "Nama Lengkap" lalu unggah sekaligus / dalam file .ZIP'],
            [],
            ['No', 'Kelas', 'Nama Siswa', 'NIS', 'NISN', 'Saran Nama File (NISN)', 'Alternatif Nama File (Nama)']
        ];
        entries.forEach(({ cls, ref: s }, idx) => {
            const safeNisn = String(s.nisn || s.nis || `siswa_${idx + 1}`).trim();
            const safeName = String(s.name || '').trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');
            rows.push([idx + 1, cls === 'LULUS' ? 'Alumni' : `Kelas ${cls}`, s.name || '-', s.nis || '-', s.nisn || '-', `${safeNisn}.jpg`, `${safeName}.jpg`]);
        });
        exportAoAToExcel(`Panduan_Nama_Foto_BukuInduk_${activeBiClass === 'ALL' ? 'Semua_Kelas' : activeBiClass}.xlsx`, 'Daftar Foto', rows, [6, 10, 28, 14, 15, 24, 28]);
        showToast('Daftar panduan penamaan file foto berhasil diunduh!');
    }

    function renderBiPhotoMatchTable() {
        const wrap = document.getElementById('biPhotoMatchPreviewWrap');
        const tbody = document.getElementById('biPhotoMatchTableBody');
        const summary = document.getElementById('biPhotoMatchSummary');
        const btn = document.getElementById('btnApplyBiBulkPhotos');
        if (!wrap || !tbody) return;

        const all = getAllBiCandidateStudents();
        const optionsHtml = '<option value="">— Tidak Dipasangkan —</option>' + all.map(item =>
            `<option value="${escapeHtmlSafe(item.cls)}::${escapeHtmlSafe(item.ref.id)}">${escapeHtmlSafe(item.ref.name)} (${item.cls === 'LULUS' ? 'Alumni' : 'Kls ' + item.cls})</option>`
        ).join('');

        tbody.innerHTML = parsedBiBulkPhotos.map((entry, idx) => {
            const curVal = entry.matched ? `${entry.matched.cls}::${entry.matched.ref.id}` : '';
            return `
                <tr>
                    <td class="p-1.5 text-center"><img src="${entry.dataUrl}" alt="" class="w-9 h-12 object-cover rounded border border-slate-300 mx-auto"></td>
                    <td class="p-2 font-mono text-[10.5px]">${escapeHtmlSafe(entry.filename)}</td>
                    <td class="p-2">
                        <select onchange="updateBiPhotoMatchOverride(${idx}, this.value)" class="w-full px-2 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-bold">
                            ${optionsHtml.replace(`value="${escapeHtmlSafe(curVal)}"`, `value="${escapeHtmlSafe(curVal)}" selected`)}
                        </select>
                    </td>
                    <td class="p-2 text-center">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${entry.matched ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}">
                            ${entry.matched ? '✓ Cocok' : 'Pilih Manual'}
                        </span>
                    </td>
                </tr>
            `;
        }).join('');

        const matchedCnt = parsedBiBulkPhotos.filter(p => Boolean(p.matched)).length;
        if (summary) summary.textContent = `✓ ${parsedBiBulkPhotos.length} foto diproses (3×4 cm). ${matchedCnt} foto otomatis cocok ke siswa.`;
        if (btn) btn.disabled = matchedCnt === 0;
        wrap.classList.remove('hidden');
    }

    function updateBiPhotoMatchOverride(idx, val) {
        if (!parsedBiBulkPhotos[idx]) return;
        if (!val) {
            parsedBiBulkPhotos[idx].matched = null;
        } else {
            const [cls, id] = val.split('::');
            const ref = findStudentRecordByClsAndId(cls, id);
            parsedBiBulkPhotos[idx].matched = ref ? { cls, ref } : null;
        }
        renderBiPhotoMatchTable();
    }

    async function handleBiBulkPhotoFiles(event) {
        const files = Array.from(event?.target?.files || []);
        if (files.length === 0) return;
        parsedBiBulkPhotos = [];
        showToast('Memproses & memotong foto ke ukuran 3×4 cm...');

        for (const f of files) {
            if (/\.zip$/i.test(f.name) && typeof JSZip !== 'undefined') {
                try {
                    const zip = await JSZip.loadAsync(f);
                    const entries = Object.values(zip.files).filter(zf => !zf.dir && /\.(jpe?g|png|webp|bmp)$/i.test(zf.name));
                    for (const zf of entries) {
                        const blob = await zf.async('blob');
                        const baseName = zf.name.split('/').pop();
                        try {
                            const dataUrl = await compressImageTo3x4DataUrl(blob);
                            parsedBiBulkPhotos.push({
                                filename: baseName,
                                dataUrl,
                                matched: matchStudentByKeywordOrFilename(baseName)
                            });
                        } catch (e) {}
                    }
                } catch (err) {
                    showToast('Gagal membuka file ZIP foto.');
                }
            } else if (/image\//i.test(f.type) || /\.(jpe?g|png|webp|bmp)$/i.test(f.name)) {
                try {
                    const dataUrl = await compressImageTo3x4DataUrl(f);
                    parsedBiBulkPhotos.push({
                        filename: f.name,
                        dataUrl,
                        matched: matchStudentByKeywordOrFilename(f.name)
                    });
                } catch (e) {}
            }
        }
        renderBiPhotoMatchTable();
    }

    function applyBiBulkPhotos() {
        const slot = document.getElementById('biBulkPhotoSlot')?.value || 'fotoMasuk';
        let applied = 0;
        parsedBiBulkPhotos.forEach(entry => {
            if (!entry.matched || !entry.matched.ref) return;
            const bi = ensureStudentBukuInduk(entry.matched.ref, entry.matched.cls);
            bi[slot] = entry.dataUrl;
            applied++;
        });
        saveTeacherState();
        closeBiPhotoImportModal();
        renderBukuIndukModule();
        showToast(`📷 Berhasil menerapkan ${applied} Pas Foto 3×4 cm ke Buku Induk!`);
    }

    // --- TEMPLATE & IMPOR BIODATA BUKU INDUK MASSAL (.XLSX) ---
    function openBiBioImportModal() {
        parsedBiBioRows = [];
        const inp = document.getElementById('biBioExcelInput');
        if (inp) inp.value = '';
        document.getElementById('biBioImportPreviewBox')?.classList.add('hidden');
        const btn = document.getElementById('btnApplyBiBioImport');
        if (btn) btn.disabled = true;
        document.getElementById('biBioImportModal')?.classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeBiBioImportModal() {
        document.getElementById('biBioImportModal')?.classList.add('hidden');
    }

    function downloadBiBioTemplateExcel() {
        const scope = document.getElementById('biBioTemplateScope')?.value || 'current';
        const allowed = typeof getAllowedClasses === 'function' ? getAllowedClasses() : ['1', '2', '3', '4', '5', '6'];
        const classList = (scope === 'all' || activeBiClass === 'ALL') ? allowed : [String(activeBiClass)];
        const headers = [
            'Kelas', 'No Induk', 'Tahun Masuk', 'NIS', 'NISN', 'NIK', 'No KK', 'No Reg Akta Lahir',
            'Nama Lengkap', 'Nama Panggilan', 'JK (L/P)', 'Tempat Lahir', 'Tanggal Lahir', 'Agama',
            'Anak Ke', 'Jml Saudara', 'Bahasa', 'Alamat Jalan/RT/RW', 'Desa/Kec/Kab', 'No HP/WA',
            'Tinggal Bersama', 'Jarak (km)', 'Transportasi', 'Penerima KIP (Ya/Tidak)', 'No KIP/PIP',
            'Gol Darah', 'Tinggi (cm)', 'Berat (kg)', 'Asal TK/Sekolah', 'No Tgl Ijazah TK',
            'Nama Ayah', 'NIK Ayah', 'Pekerjaan Ayah', 'Penghasilan Ayah',
            'Nama Ibu', 'NIK Ibu', 'Pekerjaan Ibu', 'Penghasilan Ibu', 'Nama Wali', 'No HP Ortu'
        ];
        const rows = [
            [`TEMPLATE BIODATA BUKU INDUK — ${teacherProfile.schoolName.toUpperCase()}`],
            ['Petunjuk: Lengkapi kolom kosong di bawah ini (jangan ubah NISN/Nama agar pencocokan akurat), lalu unggah kembali di menu Template & Impor Biodata.'],
            [],
            headers
        ];

        classList.forEach(c => {
            getBiStudentsList(c).forEach(s => {
                const bi = ensureStudentBukuInduk(s, c);
                const clsNum = /^[1-6]$/.test(c) ? c : '6';
                rows.push([
                    c === 'LULUS' ? 'ALUMNI' : c,
                    bi.noInduk || '', bi.tahunMasuk || '', s.nis || '', s.nisn || '', bi.nik || '', bi.noKk || '', bi.noRegAkta || '',
                    s.name || '', bi.namaPanggilan || '', s.gender || '', s.birthPlace || '', s.birthDate || '', bi.agama || '',
                    bi.anakKe || '', bi.jumlahSaudara || '', bi.bahasa || '', bi.alamatJalan || '', bi.alamatWilayah || '', bi.noHp || '',
                    bi.tinggalBersama || '', bi.jarakKm || '', bi.transportasi || '', bi.penerimaBantuan || '', bi.noKip || '',
                    bi.golDarah || '', bi.fisik.tb[clsNum] || s.heightCm || '', bi.fisik.bb[clsNum] || s.weightKg || '',
                    bi.asalPendidikan.namaSekolahAsal || '', bi.asalPendidikan.noTglIjazah || '',
                    bi.ayah.nama || '', bi.ayah.nik || '', bi.ayah.pekerjaan || '', bi.ayah.penghasilan || '',
                    bi.ibu.nama || '', bi.ibu.nik || '', bi.ibu.pekerjaan || '', bi.ibu.penghasilan || '',
                    bi.wali.nama || '', bi.ayah.hp || bi.ibu.hp || ''
                ]);
            });
        });

        exportAoAToExcel(`Template_Biodata_Buku_Induk_${scope === 'all' ? 'Semua_Kelas' : 'Kelas_' + activeBiClass}.xlsx`, 'Biodata Buku Induk', rows, headers.map(() => 18));
        showToast('Template Excel Biodata Buku Induk berhasil diunduh!');
    }

    function parseExcelRowsWithFlexibleHeader(arrayBuffer, requiredHints = ['nama']) {
        const wb = XLSX.read(arrayBuffer, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        let headerIdx = 0;
        for (let r = 0; r < Math.min(12, aoa.length); r++) {
            const joined = aoa[r].map(c => String(c || '').toLowerCase()).join(' ');
            if (requiredHints.every(h => joined.includes(h))) {
                headerIdx = r;
                break;
            }
        }
        const rowTop = aoa[headerIdx] || [];
        const rowNext = aoa[headerIdx + 1] || [];
        // Deteksi header bertingkat 2 baris khas file Excel Ekspor Dapodik ("Data Ayah" / "Data Ibu" / "Data Wali")
        const topJoined = rowTop.map(c => String(c || '').toLowerCase()).join(' ');
        const nextJoined = rowNext.map(c => String(c || '').toLowerCase()).join(' ');
        const isDapodikGroupedHeader =
            (topJoined.includes('data ayah') || topJoined.includes('data ibu') || topJoined.includes('data wali')) &&
            (nextJoined.includes('tahun lahir') || nextJoined.includes('jenjang pendidikan') || nextJoined.includes('pekerjaan'));

        let headers = [];
        let dataStartIdx = headerIdx + 1;

        if (isDapodikGroupedHeader) {
            dataStartIdx = headerIdx + 2;
            const maxCols = Math.max(rowTop.length, rowNext.length);
            let activeGroup = '';
            for (let c = 0; c < maxCols; c++) {
                const topVal = String(rowTop[c] || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
                const subVal = String(rowNext[c] || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
                if (/^data\s+(ayah|ibu|wali)/i.test(topVal)) {
                    activeGroup = topVal;
                } else if (topVal && !subVal) {
                    activeGroup = '';
                }
                if (activeGroup && subVal) {
                    headers.push(`${activeGroup} ${subVal}`);
                } else {
                    headers.push(topVal || subVal);
                }
            }
        } else {
            headers = rowTop.map(h => String(h || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim());
        }

        const out = [];
        for (let r = dataStartIdx; r < aoa.length; r++) {
            const rowArr = aoa[r];
            if (!Array.isArray(rowArr) || rowArr.every(v => String(v || '').trim() === '')) continue;
            const obj = {};
            headers.forEach((h, i) => {
                if (!h) return;
                // Jika ada nama kolom kembar, jangan timpa yang sudah terisi
                if (obj[h] === undefined || String(obj[h]).trim() === '') {
                    obj[h] = rowArr[i] !== undefined ? rowArr[i] : '';
                }
            });
            out.push(obj);
        }
        return out;
    }

    function pickExcelCell(row, patterns) {
        const keys = Object.keys(row || {});
        const norm = k => String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        for (const p of patterns) {
            const exact = keys.find(k => norm(k) === p);
            if (exact && String(row[exact]).trim() !== '') return String(row[exact]).trim();
        }
        for (const p of patterns) {
            const partial = keys.find(k => norm(k).includes(p));
            if (partial && String(row[partial]).trim() !== '') return String(row[partial]).trim();
        }
        return '';
    }

    function findBiStudentForImportRow(name, nisn, nis, preferredCls = '') {
        const normName = v => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();
        const searchPool = preferredCls && /^[1-6]$/.test(preferredCls)
            ? [...(studentsByClass[preferredCls] || []).map(s => ({ cls: preferredCls, ref: s })), ...getAllBiCandidateStudents()]
            : getAllBiCandidateStudents();

        return searchPool.find(item =>
            (nisn && item.ref.nisn && String(item.ref.nisn).trim() === String(nisn).trim()) ||
            (nis && item.ref.nis && String(item.ref.nis).trim() === String(nis).trim()) ||
            (name && normName(item.ref.name) === normName(name))
        ) || null;
    }

    function handleBiBioExcelFile(event) {
        const file = event?.target?.files?.[0];
        if (!file || typeof XLSX === 'undefined') {
            if (typeof XLSX === 'undefined') showToast('Library pembaca Excel belum siap.');
            return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const rawRows = parseExcelRowsWithFlexibleHeader(ev.target.result, ['nama']);
                parsedBiBioRows = rawRows.map(r => {
                    const name = pickExcelCell(r, ['namalengkap', 'namasiswa', 'nama']);
                    const nisn = pickExcelCell(r, ['nisn']);
                    const nis = pickExcelCell(r, ['nipd', 'nis']);
                    const clsHint = pickExcelCell(r, ['rombelsaatini', 'kelas', 'rombel']);
                    const matched = findBiStudentForImportRow(name, nisn, nis, clsHint);
                    return { raw: r, name, nisn, nis, nik: pickExcelCell(r, ['nik']), matched };
                }).filter(item => item.name || item.nisn || item.nis);

                const box = document.getElementById('biBioImportPreviewBox');
                const body = document.getElementById('biBioImportPreviewBody');
                const summary = document.getElementById('biBioImportSummary');
                const btn = document.getElementById('btnApplyBiBioImport');
                const matchedCnt = parsedBiBioRows.filter(x => Boolean(x.matched)).length;

                if (summary) summary.textContent = `✓ Terbaca ${parsedBiBioRows.length} baris. ${matchedCnt} siswa cocok ke database SI-GURU AI.`;
                if (body) {
                    body.innerHTML = parsedBiBioRows.map((x, idx) => `
                        <tr>
                            <td class="p-2 text-center">${idx + 1}</td>
                            <td class="p-2 font-bold">${escapeHtmlSafe(x.name || '-')}</td>
                            <td class="p-2">${escapeHtmlSafe(x.nis || '-')} / ${escapeHtmlSafe(x.nisn || '-')}</td>
                            <td class="p-2 font-mono">${escapeHtmlSafe(x.nik || '-')}</td>
                            <td class="p-2"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${x.matched ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}">${x.matched ? `✓ Cocok (${x.matched.cls === 'LULUS' ? 'Alumni' : 'Kls ' + x.matched.cls})` : 'Tidak Ditemukan'}</span></td>
                        </tr>
                    `).join('');
                }
                if (btn) btn.disabled = matchedCnt === 0;
                box?.classList.remove('hidden');
            } catch (err) {
                showToast('Gagal membaca file Excel biodata: ' + (err?.message || 'Format tidak sesuai.'));
            }
        };
        reader.readAsArrayBuffer(file);
    }

    function sanitizeDapodikPdExcelRow(r, schMeta = {}) {
        const cleanTxt = (v) => {
            const s = String(v ?? '').replace(/â€“|â€”/g, '–').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
            return (!s || s === '-' || s === '--') ? '' : s;
        };
        const cleanNik = (v) => {
            const s = String(v ?? '').replace(/\s+/g, '').trim();
            return (!s || s === '-' || /^0+$/.test(s)) ? '' : s;
        };
        const cleanYr = (v) => {
            const m = String(v ?? '').trim().match(/^(\d{4})$/);
            if (!m) return '';
            const y = Number(m[1]);
            return (y >= 1930 && y <= 2020) ? String(y) : '';
        };
        const cell = (pats) => cleanTxt(pickExcelCell(r, pats));

        const name = cell(['namalengkap', 'namasiswa', 'nama']);
        const gender = normalizeGenderVal(pickExcelCell(r, ['jklp', 'jeniskelamin', 'jk']));
        const nis = cell(['nipd', 'nis']);
        const nisn = cleanNik(pickExcelCell(r, ['nisn']));
        const birthPlace = cell(['tempatlahir']);
        const rawTglLahir = cleanTxt(pickExcelCell(r, ['tanggallahir']));
        const birthDate = rawTglLahir ? (typeof formatDapodikDateToIndo === 'function' ? formatDapodikDateToIndo(rawTglLahir) : rawTglLahir) : '';
        const rombelName = cell(['rombelsaatini', 'rombel', 'kelas']);

        const firstWord = name.split(/\s+/)[0] || '';
        const namaPanggilan = cell(['namapanggilan']) || (firstWord ? firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase() : '');

        const alamatBase = cell(['alamatjalanrtrw', 'alamatjalan', 'alamat']).replace(/^[-–—\s]+/, '').trim();
        const rtNum = String(pickExcelCell(r, ['rt']) || '').replace(/\D/g, '');
        const rwNum = String(pickExcelCell(r, ['rw']) || '').replace(/\D/g, '');
        const dusunVal = cell(['dusun']).replace(/^[-–—\s]+/, '').trim();
        const alamatJalan = [
            alamatBase,
            rtNum && Number(rtNum) > 0 && !/\brt\.?\s*\d/i.test(alamatBase) && !/\b\d{1,3}\s*\/\s*\d{1,3}\b/.test(alamatBase) ? `RT ${rtNum.padStart(3, '0')}` : '',
            rwNum && Number(rwNum) > 0 && !/\brw\.?\s*\d/i.test(alamatBase) && !/\b\d{1,3}\s*\/\s*\d{1,3}\b/.test(alamatBase) ? `RW ${rwNum.padStart(3, '0')}` : '',
            dusunVal && !alamatBase.toLowerCase().includes(dusunVal.toLowerCase()) && !dusunVal.toLowerCase().includes(alamatBase.toLowerCase()) ? (/^dusun\s+/i.test(dusunVal) ? dusunVal : `Dusun ${dusunVal}`) : ''
        ].filter(Boolean).join(', ');

        const wilDirect = cell(['desakeckab', 'desakelurahan']);
        const kelVal = cell(['kelurahan', 'desa']);
        const kecVal = cell(['kecamatan']);
        const kabVal = cell(['kabupaten', 'kabkota']);
        const kodePos = cell(['kodepos']);
        const schKecNorm = String(schMeta.kecamatan || '').replace(/^(kecamatan|kec\.?)\s*/i, '').trim().toLowerCase();
        const recKecNorm = kecVal.replace(/^(kecamatan|kec\.?)\s*/i, '').trim().toLowerCase();
        const sameKec = !recKecNorm || !schKecNorm || recKecNorm === schKecNorm;
        const kabFinal = kabVal || (sameKec ? cleanTxt(schMeta.kabupatenKota) : '');
        const kelPart = kelVal ? (/^(desa|kel\.?|kelurahan)\s+/i.test(kelVal) ? kelVal : `Desa ${kelVal}`) : '';
        const kecPart = kecVal ? (/^kec\.?\s+/i.test(kecVal) ? kecVal : `Kec. ${kecVal}`) : '';
        const wilBase = wilDirect || [kelPart, kecPart, kabFinal].filter(Boolean).join(', ') || cleanTxt(schMeta.defaultAlamatWilayah);
        const alamatWilayah = wilBase ? (kodePos && !wilBase.includes(kodePos) ? `${wilBase} ${kodePos}` : wilBase) : '';

        const anakKe = String(pickExcelCell(r, ['anakkeberapa', 'anakke']) || '').replace(/\D/g, '');
        const rawSaudara = String(pickExcelCell(r, ['jmlsaudarakandung', 'jumlahsaudarakandung', 'jmlsaudara', 'jumlahsaudara']) || '').replace(/\D/g, '');
        const jumlahSaudara = rawSaudara && (Number(rawSaudara) > 0 || anakKe === '1') ? rawSaudara : '';
        const rawJarak = cell(['jarakkm', 'jarakrumahkesekolahkm', 'jarakrumahkesekolah', 'jarak']);
        const jarakKm = rawJarak === '0' ? '< 1' : rawJarak;

        const isYa = (v) => /^(ya|1|true)$/i.test(String(v || '').trim());
        const pKip = cell(['penerimakipyatidak', 'penerimakip']);
        const pKps = cell(['penerimakps']);
        const lPip = cell(['layakpipusulandarisekolah', 'layakpipusulan', 'layakpip']);
        const alasanPip = cell(['alasanlayakpip']);
        const hasAnyKipFlag = Boolean(pKip || pKps || lPip);
        const isBantuan = isYa(pKip) || isYa(pKps) || isYa(lPip);
        const cleanCard = (v) => (!v || v === '0' || v === '1') ? '' : v;
        let noKip = cleanCard(cell(['nokippip', 'nomorkip', 'nokip'])) ||
            cleanCard(cell(['nokps', 'nomorkps'])) ||
            cleanCard(cell(['nomorkks', 'nokks']));
        if (!noKip && isYa(lPip)) {
            noKip = (alasanPip && !/menolak/i.test(alasanPip)) ? `Layak PIP (${alasanPip})` : 'Layak PIP (Usulan Sekolah)';
        } else if (!noKip && isYa(pKps)) {
            noKip = 'Penerima KPS/PKH';
        }

        const rawKh = cell(['kebutuhankhusus', 'riwayatpenyakit']);
        const kebutuhanKhusus = /^tidak\s*ada$/i.test(rawKh) ? 'Tidak Ada' : rawKh;
        const rawTb = cell(['tinggicm', 'tinggibadan', 'tinggi']);
        const rawBb = cell(['beratkg', 'beratbadan', 'berat']);
        const heightCm = rawTb && rawTb !== '0' ? rawTb : '';
        const weightKg = rawBb && rawBb !== '0' ? rawBb : '';

        const sekolahAsal = cell(['asaltksekolah', 'sekolahasal', 'asalsekolah']);
        const asalJenis = sekolahAsal
            ? (/\b(tk|ra|paud|kb|sps|tpa)\b|kelompok bermain|taman kanak|raudhatul/i.test(sekolahAsal) ? 'TK' : 'PINDAHAN')
            : '';
        const noTglIjazah = cell(['notglijazahtk', 'ijazahtk', 'noseriijazah', 'nomorseriijazah', 'skhun']);
        const noHp = cell(['nohpwa', 'nohportu', 'nohp', 'hp', 'telepon']);

        const ayahNama = cell(['dataayahnama', 'namaayah']);
        const ayahNik = cleanNik(pickExcelCell(r, ['dataayahnik', 'nikayah']));
        const pekAyahRaw = cell(['dataayahpekerjaan', 'pekerjaanayah']);
        const ayahDead = /meninggal|alm/i.test(pekAyahRaw);
        const hasAyah = Boolean(ayahNama || ayahNik || ayahDead);

        const ibuNama = cell(['dataibunama', 'namaibu']);
        const ibuNik = cleanNik(pickExcelCell(r, ['dataibunik', 'nikibu']));
        const pekIbuRaw = cell(['dataibupekerjaan', 'pekerjaanibu']);
        const ibuDead = /meninggal|alm/i.test(pekIbuRaw);
        const hasIbu = Boolean(ibuNama || ibuNik || ibuDead);

        // Hanya baca Data Wali jika Nama Wali tidak kosong
        const waliNama = cell(['datawalinama', 'namawali']);
        const waliNik = waliNama ? cleanNik(pickExcelCell(r, ['datawalinik', 'nikwali'])) : '';
        const waliTtl = waliNama ? cleanYr(pickExcelCell(r, ['datawalitahunlahir', 'tahunlahirwali', 'ttlwali'])) : '';
        const waliPendidikan = waliNama ? cell(['datawalijenjangpendidikan', 'pendidikanwali']) : '';
        const waliPekerjaan = waliNama ? cell(['datawalipekerjaan', 'pekerjaanwali']) : '';
        const waliPenghasilan = waliNama ? cell(['datawalipenghasilan', 'penghasilanwali']) : '';

        return {
            name, gender, nis, nisn, birthPlace, birthDate, rombelName,
            heightCm, weightKg, ayahNama, ibuNama,
            golDarah: cell(['goldarah']),
            bahasa: cell(['bahasa']),
            dapodikExtra: {
                noInduk: cell(['noinduk', 'nipd', 'nis']),
                tahunMasuk: cell(['tahunmasuk']),
                namaPanggilan,
                nik: cleanNik(pickExcelCell(r, ['nik'])),
                noKk: cleanNik(pickExcelCell(r, ['nokk', 'nomorkk'])),
                noRegAkta: cell(['noregaktalahir', 'noregistrasiaktalahir', 'akta']),
                agama: cell(['agama']),
                anakKe,
                jumlahSaudara,
                alamatJalan,
                alamatWilayah,
                noHp,
                tinggalBersama: cell(['tinggalbersama', 'jenistinggal']),
                jarakKm,
                transportasi: cell(['transportasi', 'alattransportasi']),
                penerimaKip: hasAnyKipFlag ? (isBantuan ? 'Ya' : 'Tidak') : '',
                noKip,
                kebutuhanKhusus,
                sekolahAsal,
                asalJenis,
                noTglIjazah,
                ayahNik,
                ayahTtl: hasAyah ? cleanYr(pickExcelCell(r, ['dataayahtahunlahir', 'tahunlahirayah', 'ttlayah'])) : '',
                ayahPendidikan: hasAyah ? cell(['dataayahjenjangpendidikan', 'pendidikanayah']) : '',
                ayahPekerjaan: hasAyah ? (ayahDead ? '-' : pekAyahRaw) : '',
                ayahPenghasilan: hasAyah ? cell(['dataayahpenghasilan', 'penghasilanayah']) : '',
                ayahStatus: ayahDead ? 'Meninggal' : 'Hidup',
                ayahHp: noHp,
                ibuNik,
                ibuTtl: hasIbu ? cleanYr(pickExcelCell(r, ['dataibutahunlahir', 'tahunlahiribu', 'ttlibu'])) : '',
                ibuPendidikan: hasIbu ? cell(['dataibujenjangpendidikan', 'pendidikanibu']) : '',
                ibuPekerjaan: hasIbu ? (ibuDead ? '-' : pekIbuRaw) : '',
                ibuPenghasilan: hasIbu ? cell(['dataibupenghasilan', 'penghasilanibu']) : '',
                ibuStatus: ibuDead ? 'Meninggal' : 'Hidup',
                ibuHp: noHp,
                waliNama,
                waliNik,
                waliTtl,
                waliPendidikan,
                waliPekerjaan,
                waliPenghasilan
            }
        };
    }

    function applyBiBioImport() {
        let count = 0;
        const schMeta = {
            kecamatan: adminData?.schoolMeta?.kecamatanHeader || '',
            kabupatenKota: (adminData?.schoolMeta?.district || '').replace(/^PEMERINTAH\s+/i, '').trim(),
            defaultAlamatWilayah: adminData?.schoolMeta?.defaultAlamatWilayah || ''
        };
        parsedBiBioRows.forEach(item => {
            if (!item.matched) return;
            const s = item.matched.ref;
            const clsKey = item.matched.cls;
            const parsed = sanitizeDapodikPdExcelRow(item.raw, schMeta);
            const bi = ensureStudentBukuInduk(s, clsKey);

            if (parsed.name) s.name = parsed.name;
            if (parsed.gender) s.gender = parsed.gender;
            if (parsed.nis) s.nis = parsed.nis;
            if (parsed.nisn) s.nisn = parsed.nisn;
            if (parsed.birthPlace) s.birthPlace = parsed.birthPlace;
            if (parsed.birthDate) s.birthDate = parsed.birthDate;
            if (parsed.ayahNama) s.fatherName = parsed.ayahNama;
            if (parsed.ibuNama) s.motherName = parsed.ibuNama;
            if (parsed.heightCm) s.heightCm = parsed.heightCm;
            if (parsed.weightKg) s.weightKg = parsed.weightKg;
            if (parsed.golDarah) bi.golDarah = parsed.golDarah;
            if (parsed.bahasa) bi.bahasa = parsed.bahasa;

            mergeDapodikExtraIntoBukuInduk(s, parsed.dapodikExtra, clsKey);
            count++;
        });
        saveTeacherState(true);
        closeBiBioImportModal();
        renderAll(true);
        showToast(`✅ Berhasil memperbarui biodata Buku Induk untuk ${count} siswa!`);
    }

    // --- TEMPLATE & UPLOAD NILAI BUKU INDUK MASSAL (.XLSX) ---
    function openBiGradeImportModal() {
        parsedBiGradeRows = [];
        const clsSel = document.getElementById('biGradeImportClass');
        if (clsSel) {
            const allowed = typeof getAllowedClasses === 'function' ? getAllowedClasses() : ['1', '2', '3', '4', '5', '6'];
            Array.from(clsSel.options).forEach(o => {
                const ok = allowed.includes(String(o.value));
                o.disabled = !ok;
                o.hidden = !ok;
            });
            const curEntry = getBiCurrentEntry();
            const prefCls = allowed.includes(String(activeBiClass))
                ? String(activeBiClass)
                : (curEntry && allowed.includes(String(curEntry.cls)) ? String(curEntry.cls) : (allowed[0] || '1'));
            clsSel.value = prefCls;
        }
        const inp = document.getElementById('biGradeExcelInput');
        if (inp) inp.value = '';
        document.getElementById('biGradeImportPreviewBox')?.classList.add('hidden');
        const btn = document.getElementById('btnApplyBiGradeImport');
        if (btn) btn.disabled = true;
        document.getElementById('biGradeImportModal')?.classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeBiGradeImportModal() {
        document.getElementById('biGradeImportModal')?.classList.add('hidden');
    }

    function downloadBiGradeTemplateExcel() {
        const targetCls = document.getElementById('biGradeImportClass')?.value || '1';
        const targetSem = document.getElementById('biGradeImportSem')?.value || 'S1';
        const isIjazah = targetSem === 'IJAZAH';
        const slotKey = `k${targetCls}${targetSem === 'S2' ? 's2' : 's1'}`;

        const headers = isIjazah
            ? ['No', 'NIS', 'NISN', 'Nama Siswa', 'Agama', 'Pancasila', 'B_Indonesia', 'Matematika', 'IPAS', 'PJOK', 'Seni_Budaya', 'B_Inggris', 'Mulok']
            : ['No', 'NIS', 'NISN', 'Nama Siswa', 'Agama', 'Pancasila', 'B_Indonesia', 'Matematika', 'IPAS', 'PJOK', 'Seni_Budaya', 'B_Inggris', 'Mulok', 'Mapel_Pilihan', 'P5_Tema', 'P5_Capaian', 'Ekskul_Pramuka', 'Ekskul_Pilihan', 'Sakit', 'Izin', 'Alpha', 'Keputusan'];

        const rows = [
            [`TEMPLATE UPLOAD NILAI BUKU INDUK — KELAS ${targetCls} (${targetSem}) — ${teacherProfile.schoolName.toUpperCase()}`],
            ['Petunjuk: Isi nilai angka (0-100) pada kolom mapel lalu unggah kembali di menu Template & Upload Nilai. Kolom kosong tidak menimpa data yang sudah ada.'],
            [],
            headers
        ];

        (studentsByClass[targetCls] || []).forEach((s, idx) => {
            const bi = ensureStudentBukuInduk(s, targetCls);
            const mapelKeys = isIjazah ? BI_IJAZAH_KEYS : BI_SUBJECTS.map(m => m.key);
            const scores = mapelKeys.map(k => (isIjazah ? bi.ijazah[k] : bi.nilai[k][slotKey]) || '');
            if (isIjazah) {
                rows.push([idx + 1, s.nis || '', s.nisn || '', s.name || '', ...scores]);
            } else {
                rows.push([
                    idx + 1, s.nis || '', s.nisn || '', s.name || '', ...scores,
                    bi.p5[targetCls].tema || '', bi.p5[targetCls].capaian || '',
                    bi.ekskul1[targetCls] || '', bi.ekskul2[targetCls] || '',
                    bi.sakit[targetCls] || '', bi.izin[targetCls] || '', bi.alpha[targetCls] || '', bi.keputusan[targetCls] || ''
                ]);
            }
        });

        exportAoAToExcel(`Template_Nilai_Buku_Induk_Kls${targetCls}_${targetSem}.xlsx`, `Nilai Kls ${targetCls}`, rows, headers.map(() => 14));
        showToast(`Template Nilai Kelas ${targetCls} (${targetSem}) berhasil diunduh!`);
    }

    function handleBiGradeExcelFile(event) {
        const file = event?.target?.files?.[0];
        if (!file || typeof XLSX === 'undefined') {
            if (typeof XLSX === 'undefined') showToast('Library pembaca Excel belum siap.');
            return;
        }
        const targetCls = document.getElementById('biGradeImportClass')?.value || '1';
        const mapelAliases = {
            agama: ['agama', 'pendidikanagama', 'pabp', 'pai'],
            pancasila: ['pancasila', 'pendidikanpancasila', 'ppkn', 'pkn'],
            indo: ['bindonesia', 'bahasaindonesia', 'indo'],
            mtk: ['matematika', 'mtk'],
            ipas: ['ipas', 'ipadanips', 'ilmupengetahuanalamdansosial'],
            pjok: ['pjok', 'penjas', 'pendidikanjasmani'],
            seni: ['senibudaya', 'seni', 'sbdp'],
            inggris: ['binggris', 'bahasainggris', 'inggris'],
            mulok: ['mulok', 'muatanlokal', 'bahasadaerah'],
            pilihan: ['mapelpilihan', 'pilihan', 'koding']
        };

        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const rawRows = parseExcelRowsWithFlexibleHeader(ev.target.result, ['nama']);
                parsedBiGradeRows = rawRows.map(r => {
                    const name = pickExcelCell(r, ['namasiswa', 'namalengkap', 'nama']);
                    const nisn = pickExcelCell(r, ['nisn']);
                    const nis = pickExcelCell(r, ['nis']);
                    const matched = findBiStudentForImportRow(name, nisn, nis, targetCls);
                    const scores = {};
                    let filledCount = 0;
                    let sum = 0;
                    Object.entries(mapelAliases).forEach(([k, pats]) => {
                        const v = pickExcelCell(r, pats);
                        if (v !== '' && !isNaN(Number(v))) {
                            const num = Math.min(100, Math.max(0, Number(v)));
                            scores[k] = String(Math.round(num * 10) / 10);
                            filledCount++;
                            sum += num;
                        }
                    });
                    return {
                        raw: r,
                        name,
                        nisn,
                        nis,
                        matched,
                        scores,
                        filledCount,
                        avg: filledCount > 0 ? (sum / filledCount).toFixed(1) : '-'
                    };
                }).filter(item => item.name || item.nisn || item.nis);

                const box = document.getElementById('biGradeImportPreviewBox');
                const body = document.getElementById('biGradeImportPreviewBody');
                const summary = document.getElementById('biGradeImportSummary');
                const btn = document.getElementById('btnApplyBiGradeImport');
                const matchedCnt = parsedBiGradeRows.filter(x => Boolean(x.matched)).length;

                if (summary) summary.textContent = `✓ Terbaca ${parsedBiGradeRows.length} baris nilai. ${matchedCnt} siswa cocok siap disimpan.`;
                if (body) {
                    body.innerHTML = parsedBiGradeRows.map((x, idx) => `
                        <tr>
                            <td class="p-2 text-center">${idx + 1}</td>
                            <td class="p-2 font-bold">${escapeHtmlSafe(x.name || '-')}</td>
                            <td class="p-2 text-center">${escapeHtmlSafe(x.nisn || '-')}</td>
                            <td class="p-2 text-center font-bold">${x.filledCount} Mapel</td>
                            <td class="p-2 text-center font-bold">${x.avg}</td>
                            <td class="p-2"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${x.matched ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}">${x.matched ? '✓ Cocok' : 'Tidak Ditemukan'}</span></td>
                        </tr>
                    `).join('');
                }
                if (btn) btn.disabled = matchedCnt === 0;
                box?.classList.remove('hidden');
            } catch (err) {
                showToast('Gagal membaca file Excel nilai: ' + (err?.message || 'Format tidak valid.'));
            }
        };
        reader.readAsArrayBuffer(file);
    }

    function applyBiGradeImport() {
        const targetCls = document.getElementById('biGradeImportClass')?.value || '1';
        const targetSem = document.getElementById('biGradeImportSem')?.value || 'S1';
        const isIjazah = targetSem === 'IJAZAH';
        const slotKey = `k${targetCls}${targetSem === 'S2' ? 's2' : 's1'}`;
        let applied = 0;

        parsedBiGradeRows.forEach(item => {
            if (!item.matched) return;
            const s = item.matched.ref;
            const bi = ensureStudentBukuInduk(s, item.matched.cls);
            Object.entries(item.scores).forEach(([k, val]) => {
                if (isIjazah) {
                    if (BI_IJAZAH_KEYS.includes(k)) bi.ijazah[k] = val;
                } else {
                    const subObj = BI_SUBJECTS.find(m => m.key === k);
                    if (subObj && subObj.allowed.includes(targetCls)) {
                        bi.nilai[k][slotKey] = val;
                    }
                }
            });
            if (!isIjazah) {
                const r = item.raw;
                const putClsField = (obj, patterns) => {
                    const v = pickExcelCell(r, patterns);
                    if (v) obj[targetCls] = v;
                };
                const p5Tema = pickExcelCell(r, ['p5tema', 'temakokurikuler']);
                const p5Cap = pickExcelCell(r, ['p5capaian', 'capaianp5']);
                if (p5Tema) bi.p5[targetCls].tema = p5Tema;
                if (p5Cap) bi.p5[targetCls].capaian = p5Cap;
                putClsField(bi.ekskul1, ['ekskulpramuka', 'ekskul1']);
                putClsField(bi.ekskul2, ['ekskulpilihan', 'ekskul2']);
                putClsField(bi.sakit, ['sakit']);
                putClsField(bi.izin, ['izin']);
                putClsField(bi.alpha, ['alpha', 'alfa']);
                putClsField(bi.keputusan, ['keputusan']);
            }
            applied++;
        });

        saveTeacherState();
        closeBiGradeImportModal();
        renderAll();
        showToast(`📊 Nilai Buku Induk (${isIjazah ? 'Ijazah' : 'Kelas ' + targetCls + ' ' + targetSem}) berhasil diterapkan untuk ${applied} siswa!`);
    }

    // --- CETAK PDF MULTI-HALAMAN & EKSPOR WORD (.DOC) F4 / A4 ---
    function getBukuIndukExportStyles(paperSize = 'F4', forWord = false) {
        const dims = paperSize === 'A4' ? '210mm 297mm' : '215mm 330mm';
        const pageWidth = paperSize === 'A4' ? '210mm' : '215mm';
        return `
            @page ${forWord ? 'Section1 ' : ''}{
                size: ${dims};
                margin: 9mm 11mm;
            }
            ${forWord ? 'div.Section1 { page: Section1; }' : ''}
            * { box-sizing: border-box; }
            body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; color: #000; font-size: 9pt; line-height: 1.28; background: #fff; }
            .bi-page { width: ${forWord ? '100%' : pageWidth}; page-break-after: always; break-after: page; padding: 0; }
            .bi-page:last-child { page-break-after: auto; break-after: auto; }
            .bi-header { text-align: center; border-bottom: 2.5px double #000; padding-bottom: 5px; margin-bottom: 8px; }
            .bi-header h1 { margin: 0; font-size: 13pt; font-weight: bold; text-transform: uppercase; }
            .bi-header h2 { margin: 2px 0 0; font-size: 9.8pt; font-weight: bold; text-transform: uppercase; }
            .bi-lembar-badge { display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid #000; padding-bottom: 4px; margin-bottom: 7px; font-weight: bold; font-size: 9.8pt; text-transform: uppercase; }
            .bi-section-title { font-size: 9pt; font-weight: bold; background: #e5e7eb; border: 1px solid #000; padding: 3px 6px; margin-top: 6px; text-transform: uppercase; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            table.bi-table { width: 100%; border-collapse: collapse; margin-bottom: 5px; table-layout: fixed; }
            table.bi-table th, table.bi-table td { border: 1px solid #000; padding: 2.5px 5px; font-size: 8.3pt; vertical-align: middle; word-wrap: break-word; }
            table.bi-table th { background: #f3f4f6; text-align: center; font-weight: bold; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            table.bi-table-nilai th, table.bi-table-nilai td { font-size: 7.5pt; text-align: center; padding: 2px; }
            table.bi-table-nilai td.bi-mapel-col { text-align: left; padding-left: 4px; }
            .bi-footnote { font-size: 7.3pt; margin: 2px 0 5px; color: #222; }
            .bi-photo-box { width: 30mm; height: 38mm; border: 1px dashed #333; margin: 0 auto; text-align: center; font-size: 7.5pt; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden; }
            .bi-finger-box { width: 34mm; height: 38mm; border: 1px dashed #333; margin: 0 auto; text-align: center; font-size: 7.5pt; display: flex; align-items: center; justify-content: center; }
            .bi-box-check { display: inline-block; width: 10px; height: 10px; border: 1px solid #000; text-align: center; line-height: 10px; font-size: 8px; font-weight: bold; margin-right: 3px; }
            .text-center { text-align: center; }
            .text-bold { font-weight: bold; }
        `;
    }

    function collectBukuIndukExportPages(scope = 'single') {
        const paperSize = document.getElementById('biPaperSizeSelect')?.value || 'F4';
        const isBulk = scope === 'scope' || scope === 'class' || scope === 'all';
        let targets = [];
        if (scope === 'all') {
            targets = getBiStudentsEntries('ALL');
        } else if (scope === 'scope' || scope === 'class') {
            targets = getBiStudentsEntries(activeBiClass);
        } else {
            const cur = getBiCurrentEntry();
            if (cur) targets = [cur];
        }
        if (targets.length === 0) return { html: '', paperSize, count: 0 };
        const lembar = isBulk ? 'ALL' : (activeBiLembarFilter || 'ALL');
        const html = targets.map(({ cls, ref: stu }) => buildBukuIndukPagesHtml(stu, cls, {
            exportMode: true,
            paperSize,
            lembarFilter: lembar
        })).join('\n');
        return { html, paperSize, count: targets.length };
    }

    function printBukuInduk(scope = 'single') {
        const isBulk = scope === 'scope' || scope === 'class' || scope === 'all';
        if (isBulk) {
            const previewList = scope === 'all' ? getBiStudentsEntries('ALL') : getBiStudentsEntries(activeBiClass);
            if (previewList.length > 40) {
                const ok = confirm(`Anda akan mencetak Buku Induk untuk ${previewList.length} siswa (${previewList.length * 3} halaman). Agar lebih ringan & rapi per rombel, Anda juga bisa memilih filter per kelas terlebih dahulu.\n\nTetap lanjutkan cetak semua ${previewList.length} siswa sekarang?`);
                if (!ok) return;
            }
        }
        const { html, paperSize, count } = collectBukuIndukExportPages(scope);
        if (!html) {
            showToast('Belum ada siswa untuk dicetak.');
            return;
        }
        const docHtml = [
            '\x3c!DOCTYPE html>',
            '\x3chtml lang="id">',
            '\x3chead>',
            '\x3cmeta charset="utf-8">',
            '\x3ctitle>Buku Induk Siswa (' + paperSize + ')\x3c/title>',
            '\x3cstyle>' + getBukuIndukExportStyles(paperSize, false) + '\x3c/style>',
            '\x3c/head>',
            '\x3cbody>',
            html,
            '\x3c/body>',
            '\x3c/html>'
        ].join('');
        const win = window.open('', '_blank', 'width=980,height=760');
        if (win) {
            win.document.open();
            win.document.write(docHtml);
            win.document.close();
            setTimeout(() => {
                win.focus();
                win.print();
            }, 350);
            showToast(`Menyiapkan cetak / Save as PDF Buku Induk (${count} siswa, kertas ${paperSize})...`);
            return;
        }
        // Fallback jika pop-up diblokir browser
        let iframe = document.getElementById('biHiddenPrintFrame');
        if (!iframe) {
            iframe = document.createElement('iframe');
            iframe.id = 'biHiddenPrintFrame';
            iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
            document.body.appendChild(iframe);
        }
        const iDoc = iframe.contentDocument || iframe.contentWindow.document;
        iDoc.open();
        iDoc.write(docHtml);
        iDoc.close();
        setTimeout(() => {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
        }, 350);
    }

    function exportBukuIndukToWord(scope = 'single') {
        const isBulk = scope === 'scope' || scope === 'class' || scope === 'all';
        if (isBulk) {
            const previewList = scope === 'all' ? getBiStudentsEntries('ALL') : getBiStudentsEntries(activeBiClass);
            if (previewList.length > 50) {
                const ok = confirm(`Ekspor Word (.doc) untuk ${previewList.length} siswa sekaligus akan menghasilkan file yang besar. Anda bisa memilih filter per kelas jika ingin 1 file per kelas.\n\nLanjutkan unduh Word semua ${previewList.length} siswa?`);
                if (!ok) return;
            }
        }
        const { html, paperSize, count } = collectBukuIndukExportPages(scope);
        if (!html) {
            showToast('Belum ada siswa untuk diunduh ke Word.');
            return;
        }
        const stu = getBiCurrentStudent();
        const label = isBulk
            ? (activeBiClass === 'ALL' ? 'Semua_Kelas_1_6' : (activeBiClass === 'LULUS' ? 'Alumni_Kelas_6' : `Kelas_${activeBiClass}`))
            : String(stu?.name || 'Siswa').replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');

        const wordNs = ['http:', '', 'www.w3.org', 'TR', 'REC-html40'].join('/');
        const wordHtml = [
            '\x3chtml xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="' + wordNs + '">',
            '\x3chead>',
            '\x3cmeta charset="utf-8">',
            '\x3ctitle>Buku Induk Siswa\x3c/title>',
            '\x3cstyle>' + getBukuIndukExportStyles(paperSize, true) + '\x3c/style>',
            '\x3c/head>',
            '\x3cbody>',
            '\x3cdiv class="Section1">',
            html,
            '\x3c/div>',
            '\x3c/body>',
            '\x3c/html>'
        ].join('');
        const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Buku_Induk_${label}_${paperSize}.doc`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showToast(`📄 Buku Induk Word (.doc) untuk ${count} siswa (kertas ${paperSize}) berhasil diunduh!`);
    }
