    // =========================================================================
    // 10. ENGINE DASHBOARD ADMIN SEKOLAH (MONITORING, VERIFIKASI, LAPORAN)
    // =========================================================================
    function handleHeaderNotifClick() {
        if (currentUser && currentUser.role === 'ADMIN') {
            switchTab('admin-verifikasi');
            const pendingCount = (adminData.adminDocumentsQueue || []).filter(d => d.status === 'PENDING').length;
            showToast(`Ada ${pendingCount} dokumen perangkat ajar menunggu verifikasi Admin/Kepsek.`);
        } else {
            const msg = (adminData.broadcastMessage || '').trim();
            const banner = document.getElementById('teacherBroadcastBanner');
            if (banner && msg) {
                document.getElementById('teacherBroadcastText').textContent = msg;
                banner.classList.remove('hidden');
            }
            showToast(msg ? `Pengumuman Sekolah: ${msg}` : 'Tidak ada pengumuman baru dari Admin.');
        }
    }

    function addAdminActivityLog(actor, action) {
        if (!Array.isArray(adminData.activityLogs)) adminData.activityLogs = [];
        const now = new Date();
        const t = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) + ' • ' +
            now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
        adminData.activityLogs.unshift({ time: t, actor, action });
        if (adminData.activityLogs.length > 20) adminData.activityLogs.length = 20;
    }

    function enqueueAdminDocumentReview(docType, title, subject, previewHtml) {
        if (!Array.isArray(adminData.adminDocumentsQueue)) adminData.adminDocumentsQueue = [];
        const now = new Date();
        const submittedAt = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) + ' • ' +
            now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
        const guruName = currentUser ? currentUser.teacherName : teacherProfile.teacherName;
        const guruUsername = currentUser ? currentUser.username : 'pjok';
        adminData.adminDocumentsQueue.unshift({
            id: 'admdoc-' + Date.now(),
            guruUsername,
            guruName,
            subject: subject || teacherProfile.shortSubject,
            docType,
            title,
            submittedAt,
            status: 'PENDING',
            note: '',
            verifiedBy: '',
            previewHtml: (previewHtml || '').slice(0, 4500)
        });
        addAdminActivityLog(guruName, `Mengajukan dokumen "${title}" untuk verifikasi Admin.`);
    }

    function getAdminDocTypeLabel(docType) {
        const labels = {
            KALDIK_RME: 'Kaldik & RME',
            CP_TP_ATP: 'Analisis CP/TP/ATP',
            PROTA_PROMES: 'Prota & Promes',
            MODUL_AJAR: 'Modul Ajar Deep Learning',
            KKTP_LKPD: 'KKTP & LKPD',
            ASESMEN: 'Bank Soal & Asesmen'
        };
        return labels[docType] || docType;
    }

    function getStatusBadgeHtml(status) {
        if (status === 'APPROVED') {
            return '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">🟢 Disetujui</span>';
        }
        if (status === 'PENDING') {
            return '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">🟡 Menunggu</span>';
        }
        if (status === 'REVISI') {
            return '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200">🔴 Revisi</span>';
        }
        return '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">⚪ Belum</span>';
    }

    function computeTeacherMatrixRow(acc) {
        const docs = (adminData.adminDocumentsQueue || []).filter(d => d.guruUsername === acc.username);
        const baselineByUser = {
            pjok: { KALDIK_RME: 'APPROVED', CP_TP_ATP: 'APPROVED', PROTA_PROMES: 'APPROVED', MODUL_AJAR: 'PENDING', KKTP_LKPD: 'APPROVED', ASESMEN: 'APPROVED' },
            kelas1: { KALDIK_RME: 'APPROVED', CP_TP_ATP: 'APPROVED', PROTA_PROMES: 'APPROVED', MODUL_AJAR: 'APPROVED', KKTP_LKPD: 'APPROVED', ASESMEN: 'PENDING' },
            kelas2: { KALDIK_RME: 'APPROVED', CP_TP_ATP: 'APPROVED', PROTA_PROMES: 'PENDING', MODUL_AJAR: 'REVISI', KKTP_LKPD: 'APPROVED', ASESMEN: 'NONE' },
            kelas3: { KALDIK_RME: 'APPROVED', CP_TP_ATP: 'APPROVED', PROTA_PROMES: 'APPROVED', MODUL_AJAR: 'APPROVED', KKTP_LKPD: 'PENDING', ASESMEN: 'NONE' },
            kelas4: { KALDIK_RME: 'APPROVED', CP_TP_ATP: 'APPROVED', PROTA_PROMES: 'PENDING', MODUL_AJAR: 'NONE', KKTP_LKPD: 'NONE', ASESMEN: 'NONE' },
            kelas5: { KALDIK_RME: 'APPROVED', CP_TP_ATP: 'APPROVED', PROTA_PROMES: 'APPROVED', MODUL_AJAR: 'PENDING', KKTP_LKPD: 'APPROVED', ASESMEN: 'APPROVED' },
            kelas6: { KALDIK_RME: 'APPROVED', CP_TP_ATP: 'APPROVED', PROTA_PROMES: 'APPROVED', MODUL_AJAR: 'APPROVED', KKTP_LKPD: 'APPROVED', ASESMEN: 'APPROVED' }
        };
        const base = baselineByUser[acc.username] || {
            KALDIK_RME: 'APPROVED', CP_TP_ATP: 'NONE', PROTA_PROMES: 'NONE', MODUL_AJAR: 'NONE', KKTP_LKPD: 'NONE', ASESMEN: 'NONE'
        };
        const statuses = { ...base };
        const keys = ['KALDIK_RME', 'CP_TP_ATP', 'PROTA_PROMES', 'MODUL_AJAR', 'KKTP_LKPD', 'ASESMEN'];
        keys.forEach(k => {
            const latest = docs.find(d => d.docType === k);
            if (latest) statuses[k] = latest.status;
        });
        const weights = { APPROVED: 100, PENDING: 65, REVISI: 40, NONE: 0 };
        const totalPct = Math.round(keys.reduce((sum, k) => sum + (weights[statuses[k]] || 0), 0) / keys.length);
        return { acc, statuses, totalPct };
    }

    function renderAdminAll() {
        const teachers = teacherAccounts.filter(a => a.role !== 'ADMIN');
        const pendingCount = (adminData.adminDocumentsQueue || []).filter(d => d.status === 'PENDING').length;

        const notifDot = document.getElementById('headerNotifDot');
        if (notifDot) {
            if (currentUser && currentUser.role === 'ADMIN') {
                notifDot.textContent = pendingCount;
                notifDot.classList.toggle('hidden', pendingCount === 0);
            } else {
                const hasBroadcast = Boolean((adminData.broadcastMessage || '').trim());
                notifDot.textContent = hasBroadcast ? '1' : '0';
                notifDot.classList.toggle('hidden', !hasBroadcast);
            }
        }
        const bGuru = document.getElementById('badgeAdminGuruCount');
        if (bGuru) bGuru.textContent = teachers.length;
        const bPending = document.getElementById('badgeAdminPendingDocs');
        if (bPending) {
            bPending.textContent = pendingCount;
            bPending.classList.toggle('hidden', pendingCount === 0);
        }

        renderAdminOverview();
        renderAdminMasterSchool();
        renderAdminMasterGuru();
        renderAdminMasterKelas();
        renderAdminVerifikasiModule();
        renderAdminKbmModule();
        renderAdminSupervisiModule();
        renderAdminLaporanModule();
        renderAdminSistemModule();
    }

    function renderAdminOverview() {
        const teachers = teacherAccounts.filter(a => a.role !== 'ADMIN');
        const rows = teachers.map(computeTeacherMatrixRow);
        const avgPct = rows.length ? Math.round(rows.reduce((s, r) => s + r.totalPct, 0) / rows.length) : 0;
        const pendingDocs = (adminData.adminDocumentsQueue || []).filter(d => d.status === 'PENDING');

        const mapelCnt = teachers.filter(t => t.role === 'GURU_MAPEL').length;
        const klsCnt = teachers.filter(t => t.role === 'GURU_KELAS').length;
        const pnsCnt = teachers.filter(t => (t.empStatus || 'PNS') === 'PNS').length;
        const pppkCnt = teachers.filter(t => t.empStatus === 'PPPK').length;
        const honCnt = teachers.filter(t => t.empStatus === 'Honorer').length;

        const elTotal = document.getElementById('admKpiTotalGuru');
        if (elTotal) elTotal.textContent = `${teachers.length} Guru`;
        const elBreak = document.getElementById('admKpiGuruBreakdown');
        if (elBreak) elBreak.textContent = `${mapelCnt} Mapel • ${klsCnt} Wali Kelas (${pnsCnt} PNS, ${pppkCnt} PPPK, ${honCnt} Honorer)`;
        const elPct = document.getElementById('admKpiPctLengkap');
        if (elPct) elPct.textContent = `${avgPct}%`;
        const elPend = document.getElementById('admKpiPendingDocs');
        if (elPend) elPend.textContent = `${pendingDocs.length} Dokumen`;

        const activeJurnalGuru = Math.min(teachers.length, Math.max(teachers.length - 1, jurnalGuru.length));
        const jurnalPct = teachers.length ? ((activeJurnalGuru / teachers.length) * 100).toFixed(1) : '0.0';
        const elJRatio = document.getElementById('admKpiJurnalRatio');
        if (elJRatio) elJRatio.textContent = `${activeJurnalGuru} / ${teachers.length} Guru`;
        const elJPct = document.getElementById('admKpiJurnalPct');
        if (elJPct) elJPct.textContent = `${jurnalPct}% Sudah Mengisi Jurnal`;

        // Progress bars per kategori dokumen
        const progEl = document.getElementById('admDocProgressBars');
        if (progEl) {
            const cats = [
                { key: 'KALDIK_RME', label: 'Kalender Pendidikan & Minggu Efektif', color: 'bg-emerald-500' },
                { key: 'CP_TP_ATP', label: 'Analisis CP → TP → ATP (Deep Learning)', color: 'bg-blue-600' },
                { key: 'PROTA_PROMES', label: 'Program Tahunan (Prota) & Semester (Promes)', color: 'bg-indigo-600' },
                { key: 'MODUL_AJAR', label: 'Modul Ajar Deep Learning (Rumus 8-3-3-4)', color: 'bg-purple-600' },
                { key: 'KKTP_LKPD', label: 'KKTP, Bahan Ajar & LKPD Kelompok', color: 'bg-amber-500' },
                { key: 'ASESMEN', label: 'Instrumen Asesmen & Bank Soal Sumatif', color: 'bg-teal-600' }
            ];
            progEl.innerHTML = cats.map(c => {
                const doneCnt = rows.filter(r => r.statuses[c.key] === 'APPROVED' || r.statuses[c.key] === 'PENDING').length;
                const approvedCnt = rows.filter(r => r.statuses[c.key] === 'APPROVED').length;
                const pct = rows.length ? Math.round((doneCnt / rows.length) * 100) : 0;
                return `
                    <div>
                        <div class="flex justify-between font-semibold text-slate-700 mb-1">
                            <span>${c.label}</span>
                            <span>${approvedCnt} Disetujui / ${doneCnt} dari ${teachers.length} Guru (${pct}%)</span>
                        </div>
                        <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div class="h-full ${c.color} rounded-full transition-all duration-500" style="width:${pct}%"></div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        // Antrean verifikasi terbaru
        const qEl = document.getElementById('admVerificationQueueList');
        if (qEl) {
            const queue = (adminData.adminDocumentsQueue || []).filter(d => d.status === 'PENDING' || d.status === 'REVISI');
            if (!queue.length) {
                qEl.innerHTML = `<div class="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-center">Semua dokumen perangkat ajar telah diverifikasi!</div>`;
            } else {
                qEl.innerHTML = queue.slice(0, 6).map(d => `
                    <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                ${getStatusBadgeHtml(d.status)}
                                <span class="text-[10px] font-bold text-slate-500">${d.submittedAt}</span>
                            </div>
                            <p class="text-xs font-extrabold text-slate-900 truncate mt-1">${d.title}</p>
                            <p class="text-[11px] text-slate-600">${d.guruName} • ${d.subject}</p>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button onclick="openAdminReviewDocModal('${d.id}')" class="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer">Periksa</button>
                            <button onclick="quickApproveAdminDoc('${d.id}')" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer">Setujui</button>
                        </div>
                    </div>
                `).join('');
            }
        }

        // Perlu tindakan segera
        const actEl = document.getElementById('admActionNeededList');
        if (actEl) {
            const alerts = [];
            rows.forEach(r => {
                if (r.totalPct < 75) {
                    alerts.push({
                        guru: r.acc.teacherName,
                        sub: `${r.acc.shortSubject} • Kelengkapan perangkat baru ${r.totalPct}%`,
                        tag: 'Belum Lengkap',
                        cls: 'bg-amber-50 border-amber-200 text-amber-900'
                    });
                }
            });
            (adminData.adminDocumentsQueue || []).filter(d => d.status === 'REVISI').forEach(d => {
                alerts.unshift({
                    guru: d.guruName,
                    sub: `Revisi Dokumen: ${d.title}`,
                    tag: 'Menunggu Perbaikan Guru',
                    cls: 'bg-rose-50 border-rose-200 text-rose-900'
                });
            });
            actEl.innerHTML = alerts.length
                ? alerts.slice(0, 5).map(a => `
                    <div class="p-2.5 rounded-xl border ${a.cls} flex items-center justify-between gap-2">
                        <div class="min-w-0">
                            <p class="font-extrabold truncate">${a.guru}</p>
                            <p class="text-[11px] opacity-85 truncate">${a.sub}</p>
                        </div>
                        <span class="px-2 py-0.5 rounded-full bg-white/80 text-[10px] font-black shrink-0">${a.tag}</span>
                    </div>
                `).join('')
                : `<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">Tidak ada tunggakan administrasi guru yang mendesak.</div>`;
        }

        // Recent Activity
        const logEl = document.getElementById('admRecentActivityList');
        if (logEl) {
            logEl.innerHTML = (adminData.activityLogs || []).slice(0, 8).map(l => `
                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                    <span class="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0"></span>
                    <div class="min-w-0">
                        <p class="text-[10.5px] font-bold text-slate-400">${l.time} • <span class="text-slate-700">${l.actor}</span></p>
                        <p class="text-[11px] font-medium text-slate-700">${l.action}</p>
                    </div>
                </div>
            `).join('');
        }

        // Matriks Pantauan Kelengkapan Administrasi Guru
        const matBody = document.getElementById('admOverviewMatrixBody');
        if (matBody) {
            matBody.innerHTML = rows.map(r => `
                <tr class="hover:bg-slate-50">
                    <td class="py-2.5 px-3 text-left font-bold text-slate-900">${r.acc.teacherName}<br><span class="text-[10px] font-normal text-slate-500">${r.acc.empStatus || 'PNS'}</span></td>
                    <td class="py-2.5 px-3 text-left text-slate-700 font-semibold">${r.acc.shortSubject}</td>
                    <td class="py-2.5 px-2">${getStatusBadgeHtml(r.statuses.KALDIK_RME)}</td>
                    <td class="py-2.5 px-2">${getStatusBadgeHtml(r.statuses.CP_TP_ATP)}</td>
                    <td class="py-2.5 px-2">${getStatusBadgeHtml(r.statuses.PROTA_PROMES)}</td>
                    <td class="py-2.5 px-2">${getStatusBadgeHtml(r.statuses.MODUL_AJAR)}</td>
                    <td class="py-2.5 px-2">${getStatusBadgeHtml(r.statuses.KKTP_LKPD)}</td>
                    <td class="py-2.5 px-2">${getStatusBadgeHtml(r.statuses.ASESMEN)}</td>
                    <td class="py-2.5 px-3">
                        <div class="flex items-center gap-1.5 justify-center">
                            <div class="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
                                <div class="h-full ${r.totalPct >= 80 ? 'bg-emerald-500' : r.totalPct >= 60 ? 'bg-amber-500' : 'bg-rose-500'}" style="width:${r.totalPct}%"></div>
                            </div>
                            <span class="font-extrabold text-[11px]">${r.totalPct}%</span>
                        </div>
                    </td>
                </tr>
            `).join('');
        }
    }

    function getNormalizedKopFields() {
        const meta = adminData?.schoolMeta || defaultAdminData.schoolMeta;
        let line1Pemkab = (meta.district || 'PEMERINTAH KABUPATEN BANDUNG BARAT').trim().toUpperCase();
        if (line1Pemkab.startsWith('DINAS PENDIDIKAN KABUPATEN ')) {
            line1Pemkab = line1Pemkab.replace(/^DINAS PENDIDIKAN\s+/, 'PEMERINTAH ');
        } else if (line1Pemkab === 'DINAS PENDIDIKAN KOTA NUSANTARA') {
            line1Pemkab = 'PEMERINTAH KABUPATEN BANDUNG BARAT';
        }
        const line2School = (teacherProfile.schoolName || 'SD NEGERI CIPTAGUMATI').trim().toUpperCase();
        let line3Kec = (meta.kecamatanHeader || '').trim().toUpperCase();
        if (!line3Kec) {
            const addrMatch = (meta.address || '').match(/Kec(?:amatan|\.)?\s+([A-Za-z\s]+?)(?:,|$)/i);
            if (addrMatch && addrMatch[1]) {
                line3Kec = `KECAMATAN ${addrMatch[1].trim().toUpperCase()}`;
            } else if (meta.signCity) {
                line3Kec = `KECAMATAN ${meta.signCity.trim().toUpperCase()}`;
            } else {
                line3Kec = 'KECAMATAN CIKALONGWETAN';
            }
        }
        const line4Addr = (meta.address && meta.address !== 'Jl. Merdeka Pendidikan No. 45, Kec. Nusantara Tengah')
            ? meta.address
            : 'Kp. Warungjati RT. 004 RW. 006 Desa Ciptagumati, Kec. Cikalongwetan, Kab. Bandung Barat';
        const postal = (meta.postalCode || '40556').trim();
        const phone = (meta.phone || '085155252380').trim();
        const email = (meta.email || 'sdn.Ciptagumati133.1@gmail.com').trim();
        const npsn = (meta.npsn && meta.npsn !== '20105432') ? meta.npsn : '20207517';

        return { line1Pemkab, line2School, line3Kec, line4Addr, postal, phone, email, npsn, meta };
    }

    function buildSchoolKopHtml(forWord = false) {
        const { line1Pemkab, line2School, line3Kec, line4Addr, postal, phone, email, npsn, meta } = getNormalizedKopFields();

        const leftLogo = meta.logoLeft
            ? `<img class="kop-logo-img" src="${meta.logoLeft}" alt="Logo Kiri" width="74" height="82" style="width:74px; height:82px; max-width:74px; max-height:82px; object-fit:contain; display:block; margin:0 auto;">`
            : '';
        const rightLogo = meta.logoRight
            ? `<img class="kop-logo-img" src="${meta.logoRight}" alt="Logo Kanan" width="74" height="80" style="width:74px; height:80px; max-width:74px; max-height:80px; object-fit:contain; display:block; margin:0 auto;">`
            : '';

        const fontFam = `'Times New Roman', Times, serif`;
        const tdSideStyle = `border:none !important; mso-border-alt:none !important; border-bottom:2.25pt solid #000000 !important; width:90px; text-align:center; vertical-align:middle; padding:2px 4px 8px 4px;`;
        const tdMidStyle = `border:none !important; mso-border-alt:none !important; border-bottom:2.25pt solid #000000 !important; text-align:center; vertical-align:middle; padding:2px 8px 8px 8px; font-family:${fontFam}; color:#000000;`;

        return `
            <table class="kop-surat-table" border="0" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:collapse; border:none !important; margin-bottom:14px;">
                <tr>
                    <td class="kop-cell" width="90" align="center" valign="middle" style="${tdSideStyle}">${leftLogo}</td>
                    <td class="kop-cell" align="center" valign="middle" style="${tdMidStyle}">
                        <div style="margin:0; font-family:${fontFam}; font-size:${forWord ? '14pt' : '15px'}; font-weight:bold; text-transform:uppercase; line-height:1.15; color:#000000;">${escapeHtmlSafe(line1Pemkab)}</div>
                        <div style="margin:1px 0; font-family:${fontFam}; font-size:${forWord ? '18pt' : '20px'}; font-weight:900; text-transform:uppercase; line-height:1.15; color:#000000;">${escapeHtmlSafe(line2School)}</div>
                        <div style="margin:1px 0 2px 0; font-family:${fontFam}; font-size:${forWord ? '15pt' : '16px'}; font-weight:bold; text-transform:uppercase; line-height:1.15; color:#000000;">${escapeHtmlSafe(line3Kec)}</div>
                        <div style="margin:0; font-family:${fontFam}; font-size:${forWord ? '10pt' : '11.5px'}; font-weight:normal; line-height:1.3; color:#000000;">${escapeHtmlSafe(line4Addr)}</div>
                        <div style="margin:1px 0 0 0; font-family:${fontFam}; font-size:${forWord ? '10pt' : '11.5px'}; font-weight:normal; line-height:1.3; color:#000000;">
                            Kode Pos ${escapeHtmlSafe(postal)} &nbsp;&nbsp; Tlp. ${escapeHtmlSafe(phone)} &nbsp;&nbsp; <span style="color:#1d4ed8; text-decoration:underline;">E-Mail :</span> ${escapeHtmlSafe(email)} &nbsp;&nbsp; <span style="color:#1d4ed8; text-decoration:underline;">NPSN :</span> ${escapeHtmlSafe(npsn)}
                        </div>
                    </td>
                    <td class="kop-cell" width="90" align="center" valign="middle" style="${tdSideStyle}">${rightLogo}</td>
                </tr>
            </table>
        `;
    }

    function toggleAdminWakaFields() {
        const enabled = document.getElementById('admSchWakaEnabled')?.checked || false;
        const wrap = document.getElementById('admSchWakaFieldsWrap');
        const lbl = document.getElementById('admSchWakaStatusLabel');
        const inpName = document.getElementById('admSchWaka');
        const inpNip = document.getElementById('admSchWakaNip');
        if (wrap) wrap.classList.toggle('opacity-45', !enabled);
        if (inpName) inpName.disabled = !enabled;
        if (inpNip) inpNip.disabled = !enabled;
        if (lbl) {
            lbl.textContent = enabled ? 'Aktif' : 'Nonaktif (SD)';
            lbl.className = enabled ? 'text-xs font-extrabold text-emerald-700' : 'text-xs font-extrabold text-slate-500';
        }
    }

    async function handleKopLogoUpload(side, event) {
        const file = event.target.files?.[0];
        if (!file || !file.type.startsWith('image/')) return;
        try {
            const rawUrl = await readProfileImageDataUrl(file, 260, true);
            const dataUrl = await createWordExactSizedImageDataUrl(rawUrl, 148, 164);
            if (!adminData.schoolMeta) adminData.schoolMeta = { ...defaultAdminData.schoolMeta };
            if (side === 'left') adminData.schoolMeta.logoLeft = dataUrl;
            else adminData.schoolMeta.logoRight = dataUrl;
            event.target.value = '';
            saveTeacherState();
            renderAdminKopPreview();
            applyTeacherProfileUI();
            showToast(`Logo ${side === 'left' ? 'Kiri' : 'Kanan'} Kop Surat berhasil diupload dengan ukuran proporsional!`);
        } catch (e) {
            showToast('Gagal membaca file logo.');
        }
    }

    function clearKopLogo(side) {
        if (!adminData.schoolMeta) return;
        if (side === 'left') adminData.schoolMeta.logoLeft = '';
        else adminData.schoolMeta.logoRight = '';
        saveTeacherState();
        renderAdminKopPreview();
        applyTeacherProfileUI();
        showToast(`Logo ${side === 'left' ? 'Kiri' : 'Kanan'} Kop Surat dihapus.`);
    }

    function renderAdminKopPreview() {
        const meta = adminData.schoolMeta || defaultAdminData.schoolMeta;
        const leftThumb = document.getElementById('admKopLeftThumb');
        const rightThumb = document.getElementById('admKopRightThumb');
        if (leftThumb) {
            leftThumb.innerHTML = meta.logoLeft ? `<img src="${meta.logoLeft}" class="w-full h-full object-contain">` : 'Kiri';
        }
        if (rightThumb) {
            rightThumb.innerHTML = meta.logoRight ? `<img src="${meta.logoRight}" class="w-full h-full object-contain">` : 'Kanan';
        }
        const prev = document.getElementById('admKopPreviewBox');
        if (prev) prev.innerHTML = buildSchoolKopHtml(false);
    }

    function renderAdminMasterSchool() {
        const { line1Pemkab, line2School, line3Kec, line4Addr, postal, phone, email, npsn, meta } = getNormalizedKopFields();
        const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
        setVal('admSchName', line2School);
        setVal('admSchNpsn', npsn);
        setVal('admSchDistrict', line1Pemkab);
        setVal('admSchKecamatan', line3Kec);
        setVal('admSchAddress', line4Addr);
        setVal('admSchPostalCode', postal);
        setVal('admSchPhone', phone);
        setVal('admSchEmail', email);
        setVal('admSchPrincipal', teacherProfile.principalName);
        setVal('admSchPrincipalNip', teacherProfile.principalNip);
        const wakaChk = document.getElementById('admSchWakaEnabled');
        if (wakaChk) wakaChk.checked = Boolean(meta.wakaEnabled);
        setVal('admSchWaka', meta.wakaName);
        setVal('admSchWakaNip', meta.wakaNip);
        toggleAdminWakaFields();
        renderAdminKopPreview();
        setVal('admActiveYearInput', teacherProfile.academicYear);

        const kalEl = document.getElementById('admKaldikPreviewList');
        if (kalEl) {
            kalEl.innerHTML = (kaldikEvents || []).slice(0, 6).map(ev => `
                <div class="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                    <span class="font-bold text-slate-800 truncate">${ev.title}</span>
                    <span class="text-[10px] font-mono text-slate-500 shrink-0">${ev.date}</span>
                </div>
            `).join('');
        }
    }

    function saveAdminSchoolProfile(e) {
        e.preventDefault();
        teacherProfile.schoolName = document.getElementById('admSchName').value.trim();
        teacherProfile.principalName = document.getElementById('admSchPrincipal').value.trim();
        teacherProfile.principalNip = document.getElementById('admSchPrincipalNip').value.trim();
        adminData.schoolMeta.npsn = document.getElementById('admSchNpsn').value.trim();
        adminData.schoolMeta.district = document.getElementById('admSchDistrict').value.trim();
        adminData.schoolMeta.kecamatanHeader = document.getElementById('admSchKecamatan')?.value.trim() || 'KECAMATAN CIKALONGWETAN';
        adminData.schoolMeta.address = document.getElementById('admSchAddress').value.trim();
        adminData.schoolMeta.postalCode = document.getElementById('admSchPostalCode')?.value.trim() || '40556';
        adminData.schoolMeta.phone = document.getElementById('admSchPhone')?.value.trim() || '085155252380';
        adminData.schoolMeta.email = document.getElementById('admSchEmail')?.value.trim() || 'sdn.Ciptagumati133.1@gmail.com';
        adminData.schoolMeta.wakaEnabled = Boolean(document.getElementById('admSchWakaEnabled')?.checked);
        adminData.schoolMeta.wakaName = document.getElementById('admSchWaka').value.trim();
        adminData.schoolMeta.wakaNip = document.getElementById('admSchWakaNip').value.trim();
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Memperbarui profil satuan pendidikan & kop surat (${teacherProfile.schoolName}).`);
        saveTeacherState();
        renderAll();
        showToast('Profil sekolah, Kop Surat resmi & pengaturan Kepala Sekolah berhasil diterapkan!');
    }

    function saveAdminAcademicYear() {
        const val = document.getElementById('admActiveYearInput').value.trim();
        if (!val) return;
        teacherProfile.academicYear = val;
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Mengaktifkan Tahun Ajaran: ${val}.`);
        saveTeacherState();
        renderAll();
        showToast(`Tahun Ajaran aktif diubah menjadi ${val}.`);
    }

    function toggleAdmNewGuruClass() {
        const role = document.getElementById('admNewGuruRole').value;
        document.getElementById('admNewGuruClass').classList.toggle('hidden', role !== 'GURU_KELAS');
    }

    function adminAddNewTeacher(e) {
        e.preventDefault();
        const teacherName = document.getElementById('admNewGuruName').value.trim();
        const teacherNip = document.getElementById('admNewGuruNip').value.trim() || '-';
        const empStatus = document.getElementById('admNewGuruStatus').value;
        const role = document.getElementById('admNewGuruRole').value;
        const assignedClass = role === 'GURU_KELAS' ? document.getElementById('admNewGuruClass').value : 'ALL';
        const subject = document.getElementById('admNewGuruSubject').value.trim();
        const username = document.getElementById('admNewGuruUser').value.trim().toLowerCase().replace(/\s+/g, '');
        const extraTask = document.getElementById('admNewGuruExtra').value.trim() || '-';

        if (!username || !teacherName) return;
        if (teacherAccounts.find(a => a.username.toLowerCase() === username)) {
            showToast(`Username "${username}" sudah digunakan. Pilih username lain.`);
            return;
        }
        teacherAccounts.push({
            username,
            password: '123',
            role,
            assignedClass,
            empStatus,
            extraTask,
            teacherRoleLabel: role === 'GURU_KELAS' ? `Guru Kelas ${assignedClass} (Wali Kelas ${assignedClass})` : 'Guru Mapel (Kelas 1–6)',
            shortSubject: subject,
            subjectName: subject,
            teacherName,
            teacherNip
        });
        saveTeacherAccounts();
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Menambahkan akun guru baru: ${teacherName} (@${username}, ${empStatus}).`);
        saveTeacherState();
        e.target.reset();
        toggleAdmNewGuruClass();
        renderAll();
        showToast(`Akun guru "${teacherName}" (@${username}) berhasil ditambahkan dengan password default 123.`);
    }

    function renderAdminMasterGuru() {
        const tbody = document.getElementById('admMasterGuruTableBody');
        if (!tbody) return;
        tbody.innerHTML = teacherAccounts.map((a, idx) => {
            const statusColor = (a.empStatus || 'PNS') === 'PNS' ? 'bg-blue-100 text-blue-800'
                : a.empStatus === 'PPPK' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800';
            const roleLabel = a.role === 'ADMIN' ? 'ADMIN SEKOLAH' : a.role === 'GURU_MAPEL' ? `Guru Mapel (${a.shortSubject})` : `Wali Kelas ${a.assignedClass}`;
            const classCell = a.role === 'GURU_KELAS'
                ? `<select onchange="adminChangeAssignedClass(${idx}, this.value)" class="px-2 py-1 rounded-lg border border-slate-300 text-[11px] font-bold bg-white">
                    ${[1,2,3,4,5,6].map(c => `<option value="${c}" ${String(a.assignedClass) === String(c) ? 'selected' : ''}>Hanya Kls ${c}</option>`).join('')}
                   </select>`
                : '<span class="font-bold text-emerald-700">Kelas 1–6</span>';
            return `
                <tr class="hover:bg-slate-50">
                    <td class="py-2.5 px-3 font-mono font-bold text-slate-900">${a.username}</td>
                    <td class="py-2.5 px-3">
                        <div class="flex items-center gap-2.5">
                            <div class="w-8 h-8 rounded-full bg-slate-200 border border-slate-300 overflow-hidden flex items-center justify-center shrink-0 text-[10px] font-black text-slate-600">
                                ${a.photoUrl ? `<img src="${a.photoUrl}" class="w-full h-full object-cover">` : (a.teacherName || 'G').slice(0, 1).toUpperCase()}
                            </div>
                            <div class="min-w-0">
                                <p class="font-bold text-slate-900">${a.teacherName}</p>
                                <p class="text-[10px] text-slate-500">NIP. ${a.teacherNip || '-'} • ${a.pangkatGol || '-'}</p>
                                ${(a.phoneWa || a.emailBelajarId) ? `<p class="text-[9.5px] text-blue-700">${a.phoneWa || ''} ${a.emailBelajarId ? '• ' + a.emailBelajarId : ''}</p>` : ''}
                            </div>
                        </div>
                    </td>
                    <td class="py-2.5 px-3 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${statusColor}">${a.empStatus || 'PNS'}</span></td>
                    <td class="py-2.5 px-3"><p class="font-bold text-slate-800">${roleLabel}</p><p class="text-[10px] text-slate-500">${a.extraTask || '-'}</p></td>
                    <td class="py-2.5 px-3 text-center">${classCell}</td>
                    <td class="py-2.5 px-3 text-center font-mono text-[11px] text-slate-600">${a.password === '123' ? '123' : '••••••'}</td>
                    <td class="py-2.5 px-3 text-center">
                        <div class="inline-flex flex-wrap items-center justify-center gap-1">
                            <button onclick="adminEditSpecificTeacherProfile(${idx})" class="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold text-[10.5px] cursor-pointer">Edit Profil</button>
                            <button onclick="adminResetPassword(${idx})" class="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[10.5px] cursor-pointer">Reset Pass</button>
                            ${a.username === 'admin' ? '' : `<button onclick="adminDeleteAccount(${idx})" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[10.5px] cursor-pointer">Hapus</button>`}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderAdminMasterKelas() {
        const rombelEl = document.getElementById('admRombelSummaryList');
        if (rombelEl) {
            rombelEl.innerHTML = ['1', '2', '3', '4', '5', '6'].map(cls => {
                const list = studentsByClass[cls] || [];
                const wali = teacherAccounts.find(a => a.role === 'GURU_KELAS' && String(a.assignedClass) === cls);
                const fase = Number(cls) <= 2 ? 'Fase A' : Number(cls) <= 4 ? 'Fase B' : 'Fase C';
                return `
                    <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
                        <div>
                            <p class="font-extrabold text-slate-900">Kelas ${cls} <span class="text-[10px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">${fase}</span></p>
                            <p class="text-[11px] text-slate-500">Wali Kelas: <b>${wali ? wali.teacherName : 'Belum Ditentukan'}</b></p>
                        </div>
                        <div class="text-right">
                            <p class="font-black text-slate-800">${list.length} Siswa</p>
                            <button onclick="setActiveClass('${cls}', 'siswa')" class="text-[10.5px] font-bold text-blue-600 hover:underline cursor-pointer">Lihat Siswa &gt;</button>
                        </div>
                    </div>
                `;
            }).join('');
        }
        const subjInp = document.getElementById('admMasterSubjectsInput');
        if (subjInp) subjInp.value = adminData.schoolMeta?.masterSubjects || defaultAdminData.schoolMeta.masterSubjects;
        loadAdminCpBankToInput();
    }

    function loadAdminCpBankToInput() {
        const sel = document.getElementById('admCpFaseSelect');
        const txt = document.getElementById('admCpBankTextarea');
        if (sel && txt) txt.value = cpDefaultTemplates[sel.value] || '';
    }

    function saveAdminCpBank(e) {
        e.preventDefault();
        const fase = document.getElementById('admCpFaseSelect').value;
        const cpText = document.getElementById('admCpBankTextarea').value.trim();
        const subjects = document.getElementById('admMasterSubjectsInput').value.trim();
        if (cpText) cpDefaultTemplates[fase] = cpText;
        adminData.cpTemplates = { ...cpDefaultTemplates };
        if (subjects) adminData.schoolMeta.masterSubjects = subjects;
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Memperbarui Bank Data CP Resmi (${fase}) & daftar mapel sekolah.`);
        saveTeacherState();
        showToast(`Bank Data CP (${fase}) & Mata Pelajaran berhasil disimpan!`);
    }

    function renderAdminVerifikasiModule() {
        const container = document.getElementById('admVerifikasiTableContainer');
        if (!container) return;
        const filter = document.getElementById('admVerifFilterStatus')?.value || 'ALL';
        const list = (adminData.adminDocumentsQueue || []).filter(d => filter === 'ALL' || d.status === filter);
        if (!list.length) {
            container.innerHTML = `<div class="p-6 text-center text-xs text-slate-500 bg-white">Tidak ada dokumen untuk status filter "${filter}".</div>`;
            return;
        }
        container.innerHTML = `
            <table class="w-full text-xs text-left border-collapse bg-white">
                <thead class="bg-[#0b1536] text-white uppercase text-[10px] font-bold">
                    <tr>
                        <th class="py-2.5 px-3">Judul &amp; Jenis Perangkat</th>
                        <th class="py-2.5 px-3">Guru &amp; Mapel</th>
                        <th class="py-2.5 px-3">Waktu Unggah</th>
                        <th class="py-2.5 px-3 text-center">Status</th>
                        <th class="py-2.5 px-3">Catatan / Pengesahan</th>
                        <th class="py-2.5 px-3 text-center">Aksi</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-200">
                    ${list.map(d => `
                        <tr class="hover:bg-slate-50">
                            <td class="py-2.5 px-3">
                                <span class="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">${getAdminDocTypeLabel(d.docType)}</span>
                                <p class="font-bold text-slate-900 mt-1">${d.title}</p>
                            </td>
                            <td class="py-2.5 px-3"><p class="font-bold text-slate-800">${d.guruName}</p><p class="text-[10.5px] text-slate-500">${d.subject}</p></td>
                            <td class="py-2.5 px-3 text-[11px] text-slate-600">${d.submittedAt}</td>
                            <td class="py-2.5 px-3 text-center">${getStatusBadgeHtml(d.status)}</td>
                            <td class="py-2.5 px-3 text-[11px] text-slate-600 max-w-xs">
                                ${d.note ? `<p class="italic">"${d.note}"</p>` : '<span class="text-slate-400">-</span>'}
                                ${d.verifiedBy ? `<p class="text-[10px] font-bold text-emerald-700 mt-0.5">✓ ${d.verifiedBy}</p>` : ''}
                            </td>
                            <td class="py-2.5 px-3 text-center">
                                <button onclick="openAdminReviewDocModal('${d.id}')" class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] cursor-pointer">Review / Approve</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    function openAdminReviewDocModal(docId) {
        const doc = (adminData.adminDocumentsQueue || []).find(d => d.id === docId);
        if (!doc) return;
        activeAdminReviewDocId = docId;
        document.getElementById('admRevTitle').textContent = doc.title;
        document.getElementById('admRevMeta').textContent = `${doc.guruName} • ${doc.subject} • Diunggah: ${doc.submittedAt}`;
        document.getElementById('admRevStatusBadge').outerHTML = `<span id="admRevStatusBadge">${getStatusBadgeHtml(doc.status)}</span>`;
        document.getElementById('admRevQrStamp').classList.toggle('hidden', doc.status !== 'APPROVED');
        document.getElementById('admRevQrStamp').classList.toggle('flex', doc.status === 'APPROVED');
        document.getElementById('admRevPreviewBox').innerHTML = doc.previewHtml || '<p class="text-slate-500">Pratinjau ringkas tidak tersedia, namun metadata dokumen siap diverifikasi.</p>';
        document.getElementById('admRevNoteInput').value = doc.note || '';
        document.getElementById('adminReviewDocModal').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeAdminReviewDocModal() {
        activeAdminReviewDocId = null;
        document.getElementById('adminReviewDocModal').classList.add('hidden');
    }

    function quickApproveAdminDoc(docId) {
        const doc = (adminData.adminDocumentsQueue || []).find(d => d.id === docId);
        if (!doc) return;
        doc.status = 'APPROVED';
        doc.note = doc.note || 'Memenuhi standar Kurikulum Merdeka & Pembelajaran Mendalam.';
        doc.verifiedBy = `${teacherProfile.principalName} (QR Digital)`;
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Menyetujui (Approve QR) "${doc.title}" milik ${doc.guruName}.`);
        saveTeacherState();
        renderAll();
        showToast(`Dokumen "${doc.title}" disetujui & dibubuhkan pengesahan QR Digital!`);
    }

    function approveAdminDoc() {
        const doc = (adminData.adminDocumentsQueue || []).find(d => d.id === activeAdminReviewDocId);
        if (!doc) return;
        doc.status = 'APPROVED';
        doc.note = document.getElementById('admRevNoteInput').value.trim() || 'Sudah sesuai standar Deep Learning Kurikulum Merdeka.';
        doc.verifiedBy = `${teacherProfile.principalName} (QR Digital)`;
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Menyetujui (Approve QR) "${doc.title}" milik ${doc.guruName}.`);
        saveTeacherState();
        closeAdminReviewDocModal();
        renderAll();
        showToast('Dokumen berhasil disetujui (Approved + QR Digital Kepsek)!');
    }

    function requestRevisionAdminDoc() {
        const doc = (adminData.adminDocumentsQueue || []).find(d => d.id === activeAdminReviewDocId);
        if (!doc) return;
        const note = document.getElementById('admRevNoteInput').value.trim();
        if (!note) {
            showToast('Harap isi catatan revisi agar guru mengetahui bagian yang perlu diperbaiki.');
            return;
        }
        doc.status = 'REVISI';
        doc.note = note;
        const reviewerName = adminData.schoolMeta?.wakaEnabled
            ? (adminData.schoolMeta?.wakaName || 'Waka Kurikulum')
            : `${teacherProfile.principalName || 'Kepala Sekolah'} (Kepsek)`;
        doc.verifiedBy = `${reviewerName} (Perlu Revisi)`;
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Mengembalikan untuk revisi: "${doc.title}" (${doc.guruName}).`);
        saveTeacherState();
        closeAdminReviewDocModal();
        renderAll();
        showToast('Dokumen dikembalikan ke guru dengan catatan revisi.');
    }

    function renderAdminKbmModule() {
        const jEl = document.getElementById('admKbmJurnalList');
        if (jEl) {
            jEl.innerHTML = (jurnalGuru || []).length
                ? jurnalGuru.map(j => `
                    <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1">
                        <div class="flex items-center justify-between">
                            <span class="font-extrabold text-blue-800">${j.kelas} • ${j.jam || j.jp || '-'}</span>
                            <span class="text-[10px] font-bold text-slate-500">${j.date}</span>
                        </div>
                        <p class="font-bold text-slate-900">${j.materi || j.topic || '-'}</p>
                        <p class="text-[11px] text-slate-600">${j.refleksi || j.reflection || '-'}</p>
                    </div>
                `).join('')
                : '<p class="text-slate-500 text-xs">Belum ada jurnal mengajar tercatat.</p>';
        }

        const nEl = document.getElementById('admKbmAttendanceNilaiTable');
        if (nEl) {
            const kktp = Number(teacherProfile.kktp) || 75;
            nEl.innerHTML = `
                <table class="w-full text-xs text-center border-collapse bg-white">
                    <thead class="bg-[#0b1536] text-white uppercase text-[10px] font-bold">
                        <tr>
                            <th class="py-2 px-3 text-left">Rombel</th>
                            <th class="py-2 px-2">Siswa</th>
                            <th class="py-2 px-2">Hadir (%)</th>
                            <th class="py-2 px-2">Rata Nilai</th>
                            <th class="py-2 px-2">Tuntas ≥${kktp}</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-200">
                        ${['1','2','3','4','5','6'].map(c => {
                            const list = studentsByClass[c] || [];
                            const hadir = list.filter(s => s.attendance === 'H').length;
                            const hPct = list.length ? Math.round((hadir / list.length) * 100) : 0;
                            const scores = list.map(s => calcStudentFinalScore(s, c)).filter(v => v !== null);
                            const avg = scores.length ? (scores.reduce((a,b) => a+b, 0) / scores.length).toFixed(1) : '—';
                            const tuntas = scores.filter(sc => sc >= kktp).length;
                            return `
                                <tr class="hover:bg-slate-50">
                                    <td class="py-2 px-3 text-left font-bold text-slate-900">Kelas ${c}</td>
                                    <td class="py-2 px-2 font-semibold">${list.length}</td>
                                    <td class="py-2 px-2 font-bold text-emerald-700">${hPct}%</td>
                                    <td class="py-2 px-2 font-extrabold text-blue-700">${avg}</td>
                                    <td class="py-2 px-2 font-bold text-slate-700">${tuntas}/${list.length}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            `;
        }

        const p5El = document.getElementById('admP5MonitoringGrid');
        if (p5El) {
            p5El.innerHTML = (adminData.p5Projects || []).map(p => `
                <div class="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                    <div class="flex items-center justify-between">
                        <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">${p.fase}</span>
                        <span class="text-[10px] font-bold text-emerald-700">${p.status}</span>
                    </div>
                    <p class="font-extrabold text-slate-900">${p.judul}</p>
                    <p class="text-[11px] text-slate-600">Tema: <b>${p.tema}</b><br>Koordinator: ${p.koordinator}</p>
                    <div class="flex items-center gap-2 pt-1">
                        <div class="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div class="h-full bg-indigo-600 rounded-full" style="width:${p.progress}%"></div>
                        </div>
                        <span class="text-[11px] font-extrabold text-slate-800">${p.progress}%</span>
                    </div>
                </div>
            `).join('');
        }
    }

    function renderAdminSupervisiModule() {
        const teachers = teacherAccounts.filter(a => a.role !== 'ADMIN');
        const sel = document.getElementById('admSupGuruSelect');
        if (sel) {
            sel.innerHTML = teachers.map(t => `<option value="${t.username}">${t.teacherName} (${t.shortSubject})</option>`).join('');
        }
        const dateInp = document.getElementById('admSupDate');
        if (dateInp && !dateInp.value) dateInp.value = new Date().toISOString().split('T')[0];

        const listEl = document.getElementById('admSupervisiList');
        if (listEl) {
            listEl.innerHTML = (adminData.supervisiRecords || []).map(s => {
                const avg = ((Number(s.scoreDoc) + Number(s.scoreKbm)) / 2).toFixed(1);
                const pred = Number(avg) >= 91 ? 'Amat Baik (A)' : Number(avg) >= 76 ? 'Baik (B)' : 'Cukup (C)';
                const badgeCls = Number(avg) >= 91 ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800';
                return `
                    <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <p class="font-extrabold text-slate-900">${s.guruName} <span class="font-semibold text-slate-500">(${s.subject})</span></p>
                                <p class="text-[10.5px] text-slate-500">Tanggal: ${s.date} • Supervisor: ${s.supervisor}</p>
                            </div>
                            <span class="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold ${badgeCls}">Nilai PKG: ${avg} • ${pred}</span>
                        </div>
                        <div class="flex gap-3 text-[11px] font-bold text-slate-700">
                            <span>Telaah Modul: <b class="text-indigo-700">${s.scoreDoc}</b></span>
                            <span>Observasi KBM: <b class="text-emerald-700">${s.scoreKbm}</b></span>
                        </div>
                        <p class="text-[11px] text-slate-600 italic">"${s.note}"</p>
                    </div>
                `;
            }).join('');
        }
    }

    function saveAdminSupervisi(e) {
        e.preventDefault();
        const username = document.getElementById('admSupGuruSelect').value;
        const acc = teacherAccounts.find(a => a.username === username);
        if (!acc) return;
        const date = document.getElementById('admSupDate').value;
        const supervisor = document.getElementById('admSupSupervisor').value.trim() || teacherProfile.principalName;
        const scoreDoc = Number(document.getElementById('admSupScoreDoc').value) || 0;
        const scoreKbm = Number(document.getElementById('admSupScoreKbm').value) || 0;
        const note = document.getElementById('admSupNote').value.trim();

        if (!Array.isArray(adminData.supervisiRecords)) adminData.supervisiRecords = [];
        adminData.supervisiRecords.unshift({
            id: 'sup-' + Date.now(),
            guruUsername: acc.username,
            guruName: acc.teacherName,
            subject: acc.shortSubject,
            date,
            supervisor,
            scoreDoc,
            scoreKbm,
            note
        });
        addAdminActivityLog(supervisor, `Menyimpan hasil supervisi akademik & PKG untuk ${acc.teacherName}.`);
        saveTeacherState();
        document.getElementById('admSupNote').value = '';
        renderAdminAll();
        showToast(`Hasil supervisi akademik untuk ${acc.teacherName} berhasil disimpan!`);
    }

    function renderAdminLaporanModule() {
        const repoEl = document.getElementById('admValidatedRepoList');
        if (repoEl) {
            const approved = (adminData.adminDocumentsQueue || []).filter(d => d.status === 'APPROVED');
            repoEl.innerHTML = approved.length
                ? approved.map(d => `
                    <div class="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 flex items-center justify-between gap-2">
                        <div class="min-w-0">
                            <p class="font-bold text-slate-900 truncate">${d.title}</p>
                            <p class="text-[10.5px] text-slate-600">${d.guruName} • ${d.verifiedBy}</p>
                        </div>
                        <button onclick="openAdminReviewDocModal('${d.id}')" class="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-bold text-[10.5px] shrink-0 cursor-pointer">Lihat</button>
                    </div>
                `).join('')
                : '<p class="text-slate-500">Belum ada perangkat berstatus Disetujui.</p>';
        }
        const sel = document.getElementById('admBundleGuruSelect');
        if (sel) {
            const teachers = teacherAccounts.filter(a => a.role !== 'ADMIN');
            sel.innerHTML = teachers.map(t => `<option value="${t.username}">${t.teacherName} (${t.shortSubject})</option>`).join('');
        }
    }

    async function downloadHtmlAsWordFile(filename, titleText, bodyHtml) {
        const preparedBody = await prepareBodyHtmlForWordA4(bodyHtml);
        const docHtml = buildWordA4DocumentHtml(titleText, preparedBody);
        const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    function downloadProtaPromesTemplateWord() {
        const kaldikRows = (kaldikEvents || []).map(k => `<tr><td>${k.date}</td><td>${k.title}</td><td>${k.category}</td></tr>`).join('');
        const body = `
            ${buildSchoolKopHtml(true)}
            <h3 style="text-align:center;">TEMPLATE PROGRAM TAHUNAN (PROTA), PROMES &amp; MINGGU EFEKTIF</h3>
            <p><b>Tahun Ajaran:</b> ${teacherProfile.academicYear} &nbsp;|&nbsp; <b>Satuan Pendidikan:</b> ${teacherProfile.schoolName}</p>
            <table>
                <thead><tr><th>No</th><th>Semester</th><th>Elemen / Lingkup Materi</th><th>Alokasi JP</th><th>Bulan Pelaksanaan</th></tr></thead>
                <tbody>
                    <tr><td>1</td><td>Ganjil</td><td>Topik Esensial Pembelajaran Mendalam Unit 1</td><td>8 JP</td><td>Juli – Agustus</td></tr>
                    <tr><td>2</td><td>Ganjil</td><td>Topik Esensial Pembelajaran Mendalam Unit 2</td><td>8 JP</td><td>September – Oktober</td></tr>
                    <tr><td>3</td><td>Ganjil</td><td>Projek Penguatan Profil Pelajar Pancasila (P5) &amp; Sumatif</td><td>6 JP</td><td>November – Desember</td></tr>
                </tbody>
            </table>
            <h4>Acuan Kalender Pendidikan Sekolah</h4>
            <table><thead><tr><th>Tanggal</th><th>Agenda</th><th>Kategori</th></tr></thead><tbody>${kaldikRows}</tbody></table>
        `;
        downloadHtmlAsWordFile(`Template_Prota_Promes_${teacherProfile.schoolName.replace(/\s+/g, '_')}.doc`, 'Template Prota & Promes', body);
        showToast('Template Prota, Promes & Minggu Efektif (.doc) berhasil diunduh!');
    }

    function exportAdminComplianceCsv() {
        const teachers = teacherAccounts.filter(a => a.role !== 'ADMIN');
        const rowsData = teachers.map(computeTeacherMatrixRow);
        const aoa = [
            [`REKAP KEPATUHAN ADMINISTRASI GURU — ${teacherProfile.schoolName.toUpperCase()}`],
            [`Tahun Ajaran: ${teacherProfile.academicYear}`, '', `Kepala Sekolah: ${teacherProfile.principalName}`],
            [],
            ['No', 'Username', 'Nama Guru', 'NIP', 'Status', 'Mapel / Penugasan', 'Kaldik/RME', 'CP/TP/ATP', 'Prota/Promes', 'Modul Ajar', 'KKTP/LKPD', 'Asesmen', 'Kelengkapan (%)']
        ];
        rowsData.forEach((r, idx) => {
            const a = r.acc;
            const st = r.statuses;
            aoa.push([
                idx + 1, a.username, a.teacherName, a.teacherNip || '-', a.empStatus || 'PNS',
                a.shortSubject, st.KALDIK_RME, st.CP_TP_ATP, st.PROTA_PROMES,
                st.MODUL_AJAR, st.KKTP_LKPD, st.ASESMEN, `${r.totalPct}%`
            ]);
        });
        exportAoAToExcel(
            `Rekap_Kepatuhan_Administrasi_Guru_${new Date().toISOString().slice(0,10)}.xlsx`,
            'Rekap Administrasi',
            aoa,
            [6, 12, 28, 22, 10, 18, 13, 13, 14, 13, 13, 13, 15]
        );
        showToast('Rekap Kepatuhan Administrasi Guru (.xlsx) berhasil diunduh dengan kolom rapi!');
    }

    function downloadTeacherBundleDoc() {
        const username = document.getElementById('admBundleGuruSelect').value;
        const acc = teacherAccounts.find(a => a.username === username);
        if (!acc) return;
        const row = computeTeacherMatrixRow(acc);
        const docs = (adminData.adminDocumentsQueue || []).filter(d => d.guruUsername === acc.username);
        const sups = (adminData.supervisiRecords || []).filter(s => s.guruUsername === acc.username);
        const body = `
            ${buildSchoolKopHtml(true)}
            <h2 style="text-align:center;">BUNDEL ADMINISTRASI GURU UTUH</h2>
            <table>
                <tr><td><b>Nama Guru</b></td><td>${acc.teacherName}</td></tr>
                <tr><td><b>NIP / Status</b></td><td>${acc.teacherNip || '-'} (${acc.empStatus || 'PNS'})</td></tr>
                <tr><td><b>Mapel / Penugasan</b></td><td>${acc.shortSubject} • ${acc.teacherRoleLabel}</td></tr>
                <tr><td><b>Tugas Tambahan</b></td><td>${acc.extraTask || '-'}</td></tr>
                <tr><td><b>Tahun Ajaran</b></td><td>${teacherProfile.academicYear}</td></tr>
                <tr><td><b>Skor Kelengkapan</b></td><td><b>${row.totalPct}%</b></td></tr>
            </table>
            <h3>1. Status 6 Dokumen Wajib Administrasi</h3>
            <table>
                <thead><tr><th>Kaldik/RME</th><th>CP/TP/ATP</th><th>Prota/Promes</th><th>Modul Ajar</th><th>KKTP/LKPD</th><th>Asesmen</th></tr></thead>
                <tbody><tr><td>${row.statuses.KALDIK_RME}</td><td>${row.statuses.CP_TP_ATP}</td><td>${row.statuses.PROTA_PROMES}</td><td>${row.statuses.MODUL_AJAR}</td><td>${row.statuses.KKTP_LKPD}</td><td>${row.statuses.ASESMEN}</td></tr></tbody>
            </table>
            <h3>2. Daftar Dokumen Terunggah &amp; Status Pengesahan</h3>
            <table>
                <thead><tr><th>Judul Dokumen</th><th>Tanggal</th><th>Status</th><th>Pengesahan / Catatan</th></tr></thead>
                <tbody>${docs.length ? docs.map(d => `<tr><td>${d.title}</td><td>${d.submittedAt}</td><td>${d.status}</td><td>${d.verifiedBy || d.note || '-'}</td></tr>`).join('') : '<tr><td colspan="4">Belum ada dokumen spesifik di antrean.</td></tr>'}</tbody>
            </table>
            <h3>3. Rekap Supervisi Akademik &amp; PKG</h3>
            <table>
                <thead><tr><th>Tanggal</th><th>Supervisor</th><th>Telaah Modul</th><th>Observasi KBM</th><th>Catatan</th></tr></thead>
                <tbody>${sups.length ? sups.map(s => `<tr><td>${s.date}</td><td>${s.supervisor}</td><td>${s.scoreDoc}</td><td>${s.scoreKbm}</td><td>${s.note}</td></tr>`).join('') : '<tr><td colspan="5">Belum ada catatan supervisi.</td></tr>'}</tbody>
            </table>
            <br><br>
            <table style="border:none;">
                <tr>
                    <td style="border:none; text-align:center; width:50%;">Mengetahui,<br>Kepala Sekolah<br><br><br><b><u>${teacherProfile.principalName}</u></b><br>NIP. ${teacherProfile.principalNip}</td>
                    <td style="border:none; text-align:center; width:50%;">Guru yang Bersangkutan,<br><br><br><br><b><u>${acc.teacherName}</u></b><br>NIP. ${acc.teacherNip || '-'}</td>
                </tr>
            </table>
        `;
        downloadHtmlAsWordFile(`Bundel_Administrasi_${acc.username}_${teacherProfile.schoolName.replace(/\s+/g, '_')}.doc`, `Bundel ${acc.teacherName}`, body);
        showToast(`Bundel administrasi utuh milik ${acc.teacherName} (.doc) berhasil diunduh!`);
    }

    function renderAdminSistemModule() {
        const inp = document.getElementById('admBroadcastInput');
        if (inp) inp.value = adminData.broadcastMessage || '';
        const dateEl = document.getElementById('admMeetDate');
        if (dateEl && !dateEl.value) {
            dateEl.value = (typeof getSiGuruLocalTodayInfo === 'function')
                ? getSiGuruLocalTodayInfo().dateStr
                : new Date().toISOString().slice(0, 10);
        }
        renderAdminMeetingSchedulesList();
    }

    function saveAdminBroadcast(e) {
        e.preventDefault();
        const msg = document.getElementById('admBroadcastInput').value.trim();
        adminData.broadcastMessage = msg;
        const bTextEl = document.getElementById('teacherBroadcastText');
        if (bTextEl && msg) bTextEl.textContent = msg;
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Mengirim pengumuman broadcast ke dashboard seluruh guru.`);
        saveTeacherState();
        renderAll();
        showToast('Pengumuman broadcast berhasil ditayangkan ke Dashboard seluruh guru!');
    }

    function resetAdminMeetingScheduleForm() {
        const editEl = document.getElementById('admMeetEditId');
        const titleEl = document.getElementById('admMeetTitle');
        const dateEl = document.getElementById('admMeetDate');
        const timeEl = document.getElementById('admMeetTime');
        const locEl = document.getElementById('admMeetLocation');
        const audEl = document.getElementById('admMeetAudience');
        const noteEl = document.getElementById('admMeetNote');
        const btnSubmit = document.getElementById('btnAdmMeetSubmit');
        const btnCancel = document.getElementById('btnAdmMeetCancelEdit');

        if (editEl) editEl.value = '';
        if (titleEl) titleEl.value = '';
        if (dateEl) {
            dateEl.value = (typeof getSiGuruLocalTodayInfo === 'function')
                ? getSiGuruLocalTodayInfo().dateStr
                : new Date().toISOString().slice(0, 10);
        }
        if (timeEl) timeEl.value = '09.00 WIB';
        if (locEl) locEl.value = 'Ruang Dewan Guru';
        if (audEl) audEl.selectedIndex = 0;
        if (noteEl) noteEl.value = '';
        if (btnSubmit) btnSubmit.textContent = '+ Tayangkan Jadwal Rapat';
        if (btnCancel) btnCancel.classList.add('hidden');
    }

    function saveAdminMeetingSchedule(e) {
        e.preventDefault();
        const editId = String(document.getElementById('admMeetEditId')?.value || '').trim();
        const title = String(document.getElementById('admMeetTitle')?.value || '').trim();
        const date = String(document.getElementById('admMeetDate')?.value || '').trim();
        const time = String(document.getElementById('admMeetTime')?.value || '').trim() || '09.00 WIB';
        const location = String(document.getElementById('admMeetLocation')?.value || '').trim() || 'Ruang Dewan Guru';
        const audience = String(document.getElementById('admMeetAudience')?.value || '').trim() || 'Semua Guru & Tendik';
        const note = String(document.getElementById('admMeetNote')?.value || '').trim();

        if (!title || !date) {
            showToast('Judul rapat dan tanggal wajib diisi.');
            return;
        }
        if (!Array.isArray(adminData.meetingSchedules)) adminData.meetingSchedules = [];

        if (editId) {
            const idx = adminData.meetingSchedules.findIndex(m => m.id === editId);
            if (idx !== -1) {
                adminData.meetingSchedules[idx] = {
                    ...adminData.meetingSchedules[idx],
                    title,
                    date,
                    time,
                    location,
                    audience,
                    note,
                    updatedAt: Date.now()
                };
                addAdminActivityLog(currentUser?.teacherName || 'Admin', `Memperbarui jadwal rapat sekolah: "${title}" (${date}).`);
                showToast('Jadwal rapat berhasil diperbarui!');
            }
        } else {
            adminData.meetingSchedules.unshift({
                id: 'adm-meet-' + Date.now(),
                title,
                date,
                time,
                location,
                audience,
                note,
                createdBy: currentUser?.teacherName || 'Admin Sekolah',
                updatedAt: Date.now()
            });
            addAdminActivityLog(currentUser?.teacherName || 'Admin', `Menayangkan jadwal rapat sekolah: "${title}" (${date}).`);
            showToast('Pemberitahuan jadwal rapat ditayangkan ke Dashboard seluruh guru!');
        }

        saveTeacherState(true);
        resetAdminMeetingScheduleForm();
        renderAll();
    }

    function editAdminMeetingSchedule(id) {
        const list = Array.isArray(adminData.meetingSchedules) ? adminData.meetingSchedules : [];
        const item = list.find(m => m.id === id);
        if (!item) return;
        document.getElementById('admMeetEditId').value = item.id;
        document.getElementById('admMeetTitle').value = item.title || '';
        document.getElementById('admMeetDate').value = item.date || '';
        document.getElementById('admMeetTime').value = item.time || '';
        document.getElementById('admMeetLocation').value = item.location || '';
        const audEl = document.getElementById('admMeetAudience');
        if (audEl && item.audience) {
            const hasOpt = Array.from(audEl.options).some(o => o.value === item.audience);
            if (hasOpt) audEl.value = item.audience;
        }
        document.getElementById('admMeetNote').value = item.note || '';
        const btnSubmit = document.getElementById('btnAdmMeetSubmit');
        const btnCancel = document.getElementById('btnAdmMeetCancelEdit');
        if (btnSubmit) btnSubmit.textContent = 'Simpan Perubahan Jadwal';
        if (btnCancel) btnCancel.classList.remove('hidden');
        document.getElementById('admMeetingScheduleForm')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function deleteAdminMeetingSchedule(id) {
        if (!Array.isArray(adminData.meetingSchedules)) return;
        const idx = adminData.meetingSchedules.findIndex(m => m.id === id);
        if (idx === -1) return;
        const item = adminData.meetingSchedules[idx];
        if (!confirm(`Hapus pemberitahuan jadwal rapat "${item.title}"?`)) return;
        adminData.meetingSchedules.splice(idx, 1);
        addAdminActivityLog(currentUser?.teacherName || 'Admin', `Menghapus jadwal rapat: "${item.title}".`);
        saveTeacherState(true);
        if (document.getElementById('admMeetEditId')?.value === id) {
            resetAdminMeetingScheduleForm();
        }
        renderAll();
        showToast('Jadwal rapat dihapus.');
    }

    function shareAdminMeetingWhatsapp(id) {
        const list = Array.isArray(adminData.meetingSchedules) ? adminData.meetingSchedules : [];
        const m = list.find(item => item.id === id);
        if (!m) return;
        const schoolName = teacherProfile?.schoolName || 'Sekolah';
        const lines = [
            `*PEMBERITAHUAN JADWAL RAPAT — ${schoolName.toUpperCase()}*`,
            '',
            `*Agenda:* ${m.title || '-'}`,
            `*Tanggal:* ${m.date || '-'}`,
            `*Waktu:* ${m.time || '-'}`,
            `*Tempat:* ${m.location || '-'}`,
            `*Peserta:* ${m.audience || 'Semua Guru & Tendik'}`
        ];
        if (m.note) lines.push(`*Catatan:* ${m.note}`);
        lines.push('', 'Mohon kehadiran Bapak/Ibu Guru tepat waktu. Terima kasih.');
        window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
    }

    function renderAdminMeetingSchedulesList() {
        const listEl = document.getElementById('admMeetingScheduleList');
        const badgeEl = document.getElementById('admMeetingScheduleCountBadge');
        if (!listEl) return;

        const all = Array.isArray(adminData.meetingSchedules) ? adminData.meetingSchedules : [];
        if (badgeEl) badgeEl.textContent = `${all.length} Jadwal`;

        if (all.length === 0) {
            listEl.innerHTML = `<div class="p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-[11.5px] text-slate-500 text-center">Belum ada jadwal rapat yang dibuat Admin. Isi formulir di sebelah kiri untuk menayangkan pemberitahuan jadwal rapat ke Dashboard seluruh guru.</div>`;
            return;
        }

        const todayStr = (typeof getSiGuruLocalTodayInfo === 'function')
            ? getSiGuruLocalTodayInfo().dateStr
            : new Date().toISOString().slice(0, 10);

        const upcoming = all
            .filter(m => String(m.date || '') >= todayStr)
            .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.time || '').localeCompare(String(b.time || '')));
        const past = all
            .filter(m => String(m.date || '') < todayStr)
            .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

        const ordered = [...upcoming, ...past];
        const mToday = String(todayStr || '').match(/^(\d{4})-(\d{2})-(\d{2})/);

        listEl.innerHTML = ordered.map(m => {
            const mTarget = String(m.date || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
            let statusTxt = 'Selesai';
            let statusCls = 'bg-slate-100 text-slate-600 border-slate-200';
            if (mTarget && mToday) {
                const tDate = Date.UTC(Number(mTarget[1]), Number(mTarget[2]) - 1, Number(mTarget[3]));
                const nDate = Date.UTC(Number(mToday[1]), Number(mToday[2]) - 1, Number(mToday[3]));
                const diff = Math.round((tDate - nDate) / 86400000);
                if (diff === 0) {
                    statusTxt = 'Hari ini';
                    statusCls = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                } else if (diff === 1) {
                    statusTxt = 'Besok';
                    statusCls = 'bg-blue-50 text-blue-700 border-blue-200';
                } else if (diff > 1) {
                    statusTxt = `H-${diff}`;
                    statusCls = 'bg-blue-50 text-blue-700 border-blue-200';
                }
            }
            const safeId = escapeHtmlSafe(m.id);
            return `
                <div class="p-3.5 rounded-xl border border-slate-200/80 bg-white space-y-2">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="px-2 py-0.5 rounded-md border text-[10px] font-bold ${statusCls}">${statusTxt}</span>
                            <span class="text-[11px] font-bold text-slate-600">${escapeHtmlSafe(m.date || '-')} • ${escapeHtmlSafe(m.time || '-')}</span>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <button type="button" onclick="shareAdminMeetingWhatsapp('${safeId}')" class="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10.5px] font-bold cursor-pointer">WA</button>
                            <button type="button" onclick="editAdminMeetingSchedule('${safeId}')" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-bold cursor-pointer">Edit</button>
                            <button type="button" onclick="deleteAdminMeetingSchedule('${safeId}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10.5px] font-bold cursor-pointer">Hapus</button>
                        </div>
                    </div>
                    <p class="text-xs font-extrabold text-slate-900 leading-snug">${escapeHtmlSafe(m.title || '-')}</p>
                    <p class="text-[11px] text-slate-500">${escapeHtmlSafe(m.location || '-')} • ${escapeHtmlSafe(m.audience || '-')}</p>
                    ${m.note ? `<p class="text-[11px] text-slate-600 bg-slate-50 border border-slate-200/70 rounded-lg px-2.5 py-1.5 leading-relaxed">${escapeHtmlSafe(m.note)}</p>` : ''}
                </div>
            `;
        }).join('');
    }

    function openWhatsappReminderPreview() {
        const teachers = teacherAccounts.filter(a => a.role !== 'ADMIN');
        const incomplete = teachers.map(computeTeacherMatrixRow).filter(r => r.totalPct < 80);
        const listStr = incomplete.length
            ? incomplete.map(r => `- ${r.acc.teacherName} (${r.acc.shortSubject}: ${r.totalPct}%)`).join('\n')
            : 'Semua guru sudah mencapai target kelengkapan >= 80%.';
        const text = `Yth. Bapak/Ibu Guru ${teacherProfile.schoolName},\n\nMohon segera melengkapi dan mengecek status verifikasi Perangkat Ajar Deep Learning Semester ${teacherProfile.academicYear}:\n${listStr}\n\nPesan Admin: ${adminData.broadcastMessage || '-'}\nTerima kasih.`;
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
        showToast('Draft pesan pengingat WhatsApp dibuka!');
    }
