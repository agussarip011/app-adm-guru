    // =========================================================================
    // 11. MODUL PROFIL GURU LENGKAP (5 BAGIAN), LOGO BRAND SEKOLAH & SYNC ADMIN
    // =========================================================================
    let brandModalTempLogoUrl = '';
    let brandModalTempLeftLogoUrl = '';
    let pgSigIsDrawing = false;
    let pgSigHasStroke = false;

    function readProfileImageDataUrl(file, maxWidth = 480, preservePng = false) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = function(ev) {
                const rawUrl = ev.target?.result;
                if (!rawUrl) { reject(new Error('Gagal membaca file gambar')); return; }
                const isPng = preservePng || file.type === 'image/png';
                if (file.size <= 350 * 1024 && !maxWidth) {
                    resolve(rawUrl);
                    return;
                }
                const img = new Image();
                img.onload = function() {
                    let w = img.width;
                    let h = img.height;
                    if (maxWidth && w > maxWidth) {
                        h = Math.round((h * maxWidth) / w);
                        w = maxWidth;
                    }
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    if (!isPng) {
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(0, 0, w, h);
                    }
                    ctx.drawImage(img, 0, 0, w, h);
                    resolve(canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', isPng ? undefined : 0.88));
                };
                img.onerror = () => resolve(rawUrl);
                img.src = rawUrl;
            };
            reader.onerror = () => reject(new Error('FileReader gagal'));
            reader.readAsDataURL(file);
        });
    }

    function openBrandSchoolModal() {
        const modal = document.getElementById('brandSchoolModal');
        if (!modal) return;
        const { line1Pemkab, line2School, line3Kec, line4Addr, postal, phone, email, npsn, meta } = getNormalizedKopFields();
        const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
        setVal('brandKopPemkabInput', line1Pemkab);
        setVal('brandSchNameInput', line2School);
        setVal('brandKopKecamatanInput', line3Kec);
        setVal('brandSchSubInput', meta.brandSubtitle || 'DASHBOARD');
        setVal('brandKopAddressInput', line4Addr);
        setVal('brandKopPostalInput', postal);
        setVal('brandKopPhoneInput', phone);
        setVal('brandKopEmailInput', email);
        setVal('brandKopNpsnInput', npsn);

        brandModalTempLogoUrl = meta.logoRight || '';
        brandModalTempLeftLogoUrl = meta.logoLeft || '';
        renderBrandLogoPreview();
        modal.classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function closeBrandSchoolModal() {
        const modal = document.getElementById('brandSchoolModal');
        if (modal) modal.classList.add('hidden');
    }

    function renderBrandLogoPreview() {
        const rightBox = document.getElementById('brandLogoPreviewBox');
        if (rightBox) {
            rightBox.innerHTML = brandModalTempLogoUrl
                ? `<img src="${brandModalTempLogoUrl}" alt="Logo Kanan" class="w-full h-full object-contain">`
                : 'Logo Kanan';
        }
        const leftBox = document.getElementById('brandLeftLogoPreviewBox');
        if (leftBox) {
            leftBox.innerHTML = brandModalTempLeftLogoUrl
                ? `<img src="${brandModalTempLeftLogoUrl}" alt="Logo Kiri" class="w-full h-full object-contain">`
                : 'Logo Kiri';
        }
    }

    async function handleBrandLogoUpload(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        try {
            const rawUrl = await readProfileImageDataUrl(file, 260, true);
            brandModalTempLogoUrl = await createWordExactSizedImageDataUrl(rawUrl, 148, 164);
            renderBrandLogoPreview();
            showToast('Logo kanan (Sekolah) berhasil dimuat. Klik "Simpan Kop Surat & Terapkan".');
        } catch (err) {
            showToast('Gagal memuat file logo sekolah.');
        } finally {
            event.target.value = '';
        }
    }

    async function handleBrandLeftLogoUpload(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        try {
            const rawUrl = await readProfileImageDataUrl(file, 260, true);
            brandModalTempLeftLogoUrl = await createWordExactSizedImageDataUrl(rawUrl, 148, 164);
            renderBrandLogoPreview();
            showToast('Logo kiri (Pemda/Kabupaten) berhasil dimuat. Klik "Simpan Kop Surat & Terapkan".');
        } catch (err) {
            showToast('Gagal memuat file logo kiri.');
        } finally {
            event.target.value = '';
        }
    }

    function clearBrandLogo() {
        brandModalTempLogoUrl = '';
        renderBrandLogoPreview();
        showToast('Logo kanan dihapus dari pratinjau.');
    }

    function clearBrandLeftLogo() {
        brandModalTempLeftLogoUrl = '';
        renderBrandLogoPreview();
        showToast('Logo kiri dihapus dari pratinjau.');
    }

    function saveBrandSchoolModal(e) {
        e.preventDefault();
        const nameVal = document.getElementById('brandSchNameInput').value.trim();
        const subVal = document.getElementById('brandSchSubInput').value.trim() || 'DASHBOARD';
        if (!nameVal) return;

        teacherProfile.schoolName = nameVal;
        if (!adminData.schoolMeta) adminData.schoolMeta = { ...defaultAdminData.schoolMeta };
        adminData.schoolMeta.brandSubtitle = subVal;
        adminData.schoolMeta.district = document.getElementById('brandKopPemkabInput')?.value.trim() || 'PEMERINTAH KABUPATEN BANDUNG BARAT';
        adminData.schoolMeta.kecamatanHeader = document.getElementById('brandKopKecamatanInput')?.value.trim() || 'KECAMATAN CIKALONGWETAN';
        adminData.schoolMeta.address = document.getElementById('brandKopAddressInput')?.value.trim() || adminData.schoolMeta.address;
        adminData.schoolMeta.postalCode = document.getElementById('brandKopPostalInput')?.value.trim() || '40556';
        adminData.schoolMeta.phone = document.getElementById('brandKopPhoneInput')?.value.trim() || '085155252380';
        adminData.schoolMeta.email = document.getElementById('brandKopEmailInput')?.value.trim() || 'sdn.Ciptagumati133.1@gmail.com';
        adminData.schoolMeta.npsn = document.getElementById('brandKopNpsnInput')?.value.trim() || adminData.schoolMeta.npsn;
        adminData.schoolMeta.logoRight = brandModalTempLogoUrl || '';
        adminData.schoolMeta.logoLeft = brandModalTempLeftLogoUrl || '';

        addAdminActivityLog(currentUser?.teacherName || 'Admin / Guru', `Memperbarui Kop Surat resmi & logo sekolah "${nameVal}".`);
        saveTeacherState();
        closeBrandSchoolModal();
        renderAll();
        showToast(`Kop Surat resmi & logo "${nameVal}" tersimpan ke Sidebar, PDF, & Word A4!`);
    }

    function getTargetProfileAccount() {
        if (currentUser && currentUser.role !== 'ADMIN') {
            return teacherAccounts.find(a => a.username === currentUser.username) || currentUser;
        }
        if (editingProfileUsername) {
            const found = teacherAccounts.find(a => a.username === editingProfileUsername);
            if (found) return found;
        }
        if (currentUser) {
            const cur = teacherAccounts.find(a => a.username === currentUser.username);
            if (cur) return cur;
        }
        return teacherAccounts[0] || null;
    }

    function openCurrentUserProfileTab() {
        if (currentUser && currentUser.username) {
            editingProfileUsername = currentUser.username;
        } else if (teacherAccounts.length > 0) {
            editingProfileUsername = teacherAccounts[0].username;
        }
        switchTab('profil-guru');
        renderProfilGuruModule();
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function adminEditSpecificTeacherProfile(idx) {
        const acc = teacherAccounts[idx];
        if (!acc) return;
        editingProfileUsername = acc.username;
        switchTab('profil-guru');
        renderProfilGuruModule();
        if (typeof lucide !== 'undefined') lucide.createIcons();
        showToast(`Mode Admin: Membuka & memperbaiki Profil Guru ${acc.teacherName}.`);
    }

    function adminSwitchEditingTeacherProfile(username) {
        if (!username) return;
        editingProfileUsername = username;
        renderProfilGuruModule();
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function setImgAndPlaceholder(imgId, placeholderId, dataUrl) {
        const img = document.getElementById(imgId);
        const ph = document.getElementById(placeholderId);
        if (img && ph) {
            if (dataUrl) {
                img.src = dataUrl;
                img.classList.remove('hidden');
                ph.classList.add('hidden');
            } else {
                img.src = '';
                img.classList.add('hidden');
                ph.classList.remove('hidden');
            }
        } else if (img) {
            img.src = dataUrl || '';
            img.classList.toggle('hidden', !dataUrl);
        }
    }

    function updatePgHeaderAndSidebarPreview(acc) {
        if (!acc) return;
        setImgAndPlaceholder('pgHeaderAvatarImg', 'pgHeaderAvatarIcon', acc.photoUrl || '');
        setImgAndPlaceholder('pgPhotoPreview', 'pgPhotoPlaceholder', acc.photoUrl || '');
        setImgAndPlaceholder('pgSigPreview', 'pgSigPlaceholder', acc.signatureUrl || '');
        setImgAndPlaceholder('pgPrinSigPreview', 'pgPrinSigPlaceholder', adminData.schoolMeta?.principalSignatureUrl || '');

        const hName = document.getElementById('pgHeaderName');
        const hBadge = document.getElementById('pgHeaderStatusBadge');
        const hSub = document.getElementById('pgHeaderSub');
        if (hName) hName.textContent = acc.teacherName || '-';
        if (hBadge) hBadge.textContent = acc.empStatus || 'PNS';
        if (hSub) hSub.textContent = `NIP. ${acc.teacherNip || '-'} • ${acc.shortSubject || '-'} • ${acc.faseKelas || acc.teacherRoleLabel || '-'}`;

        applyTeacherProfileUI();
    }

    function renderProfilGuruModule() {
        const acc = getTargetProfileAccount();
        if (!acc) return;

        const isAdmin = currentUser && currentUser.role === 'ADMIN';
        const banner = document.getElementById('pgAdminEditBanner');
        if (banner) {
            banner.classList.toggle('hidden', !isAdmin);
            if (isAdmin) {
                const sel = document.getElementById('pgAdminSelectTeacher');
                if (sel) {
                    sel.innerHTML = teacherAccounts.map(a => {
                        const roleLbl = a.role === 'ADMIN' ? 'Admin / Kepsek' : a.shortSubject;
                        return `<option value="${a.username}" ${a.username === acc.username ? 'selected' : ''}>${a.teacherName} (${roleLbl})</option>`;
                    }).join('');
                }
                const desc = document.getElementById('pgAdminBannerDesc');
                if (desc) {
                    desc.textContent = `Anda sedang memeriksa / memperbaiki profil: ${acc.teacherName} (${acc.role === 'ADMIN' ? 'Admin / Kepala Sekolah' : acc.shortSubject}).`;
                }
            }
        }

        updatePgHeaderAndSidebarPreview(acc);

        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (!el) return;
            const strVal = val ?? '';
            if (el.tagName === 'SELECT' && strVal && !Array.from(el.options).some(o => o.value === strVal)) {
                const opt = document.createElement('option');
                opt.value = strVal;
                opt.textContent = strVal;
                el.appendChild(opt);
            }
            el.value = strVal;
        };

        // Bagian 1: Identitas Pribadi & Kepegawaian
        setVal('pgName', acc.teacherName || '');
        setVal('pgNip', acc.teacherNip || '-');
        setVal('pgEmpStatus', acc.empStatus || 'PNS');
        setVal('pgPangkatGol', acc.pangkatGol || '-');
        setVal('pgJabatan', acc.jabatanFungsional || (acc.role === 'GURU_KELAS' ? 'Guru Kelas' : acc.role === 'ADMIN' ? 'Kepala Sekolah' : 'Guru Mata Pelajaran'));
        setVal('pgBirthPlace', acc.birthPlace || '');
        setVal('pgBirthDate', acc.birthDate || '');
        const targetGender = acc.gender === 'P' ? 'P' : 'L';
        document.querySelectorAll('input[name="pgGenderRadio"]').forEach(r => {
            r.checked = (r.value === targetGender);
        });
        setVal('pgEducation', acc.education || '');

        // Bagian 2: Penugasan & Akademik
        setVal('pgSubject', acc.shortSubject || '');
        setVal('pgFaseKelas', acc.faseKelas || acc.teacherRoleLabel || '');
        setVal('pgAcademicYear', teacherProfile.academicYear || '2026/2027 • Semester Ganjil');
        setVal('pgWorkloadJp', acc.workloadJp !== undefined && acc.workloadJp !== null ? acc.workloadJp : 24);
        setVal('pgExtraTask', acc.extraTask || '');

        // Bagian 3: Satuan Pendidikan & Pejabat Pengesah
        setVal('pgSchoolName', teacherProfile.schoolName || '');
        setVal('pgNpsn', adminData.schoolMeta?.npsn || '');
        setVal('pgSchoolAddress', adminData.schoolMeta?.address || '');
        setVal('pgPrincipalName', teacherProfile.principalName || '');
        setVal('pgPrincipalNip', teacherProfile.principalNip || '-');
        setVal('pgSignCity', adminData.schoolMeta?.signCity || 'Cikalongwetan');

        // Bagian 5: Kontak & Integrasi
        setVal('pgPhoneWa', acc.phoneWa || '');
        setVal('pgEmailBelajar', acc.emailBelajarId || '');

        initSignaturePadCanvas();
    }

    async function handlePgImageUpload(kind, event) {
        const file = event.target.files?.[0];
        if (!file) return;
        const acc = getTargetProfileAccount();
        if (!acc) return;
        try {
            const isTransparentKind = (kind === 'sig' || kind === 'prinSig');
            const maxW = kind === 'photo' ? 480 : 520;
            const dataUrl = await readProfileImageDataUrl(file, maxW, isTransparentKind);

            if (kind === 'photo') {
                acc.photoUrl = dataUrl;
                if (currentUser && currentUser.username === acc.username) {
                    currentUser.photoUrl = dataUrl;
                    teacherProfile.photoUrl = dataUrl;
                }
                saveTeacherAccounts();
                saveTeacherState();
                showToast(`Foto profil ${acc.teacherName} berhasil diperbarui!`);
            } else if (kind === 'sig') {
                acc.signatureUrl = dataUrl;
                if (currentUser && currentUser.username === acc.username) {
                    currentUser.signatureUrl = dataUrl;
                    teacherProfile.signatureUrl = dataUrl;
                }
                saveTeacherAccounts();
                saveTeacherState();
                showToast('Scan TTD digital guru berhasil disimpan & siap dipakai di dokumen!');
            } else if (kind === 'prinSig') {
                if (!adminData.schoolMeta) adminData.schoolMeta = { ...defaultAdminData.schoolMeta };
                adminData.schoolMeta.principalSignatureUrl = dataUrl;
                saveTeacherState();
                showToast('Scan TTD / stempel Kepala Sekolah berhasil disimpan!');
            }

            updatePgHeaderAndSidebarPreview(acc);
            if (typeof renderAdminMasterGuru === 'function') renderAdminMasterGuru();
        } catch (err) {
            showToast('Gagal memproses file gambar.');
        } finally {
            event.target.value = '';
        }
    }

    function clearPgDigitalAsset(kind) {
        const acc = getTargetProfileAccount();
        if (!acc) return;
        if (kind === 'photo') {
            acc.photoUrl = '';
            if (currentUser && currentUser.username === acc.username) {
                currentUser.photoUrl = '';
                teacherProfile.photoUrl = '';
            }
            saveTeacherAccounts();
            saveTeacherState();
            showToast('Foto profil dihapus.');
        } else if (kind === 'sig') {
            acc.signatureUrl = '';
            if (currentUser && currentUser.username === acc.username) {
                currentUser.signatureUrl = '';
                teacherProfile.signatureUrl = '';
            }
            saveTeacherAccounts();
            saveTeacherState();
            showToast('Tanda tangan digital guru dihapus.');
        } else if (kind === 'prinSig') {
            if (!adminData.schoolMeta) adminData.schoolMeta = { ...defaultAdminData.schoolMeta };
            adminData.schoolMeta.principalSignatureUrl = '';
            saveTeacherState();
            showToast('Tanda tangan / stempel Kepala Sekolah dihapus.');
        }
        updatePgHeaderAndSidebarPreview(acc);
        if (typeof renderAdminMasterGuru === 'function') renderAdminMasterGuru();
    }

    function getPgCanvasPoint(canvas, evt) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / (rect.width || canvas.width);
        const scaleY = canvas.height / (rect.height || canvas.height);
        return {
            x: (evt.clientX - rect.left) * scaleX,
            y: (evt.clientY - rect.top) * scaleY
        };
    }

    function initSignaturePadCanvas() {
        const canvas = document.getElementById('pgSigCanvas');
        if (!canvas || pgSigPadInitialized) return;
        pgSigPadInitialized = true;
        const ctx = canvas.getContext('2d');

        canvas.addEventListener('pointerdown', (e) => {
            if (canvas.setPointerCapture) {
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
            }
            pgSigIsDrawing = true;
            const pt = getPgCanvasPoint(canvas, e);
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y);
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = '#0f172a';
        });

        canvas.addEventListener('pointermove', (e) => {
            if (!pgSigIsDrawing) return;
            const pt = getPgCanvasPoint(canvas, e);
            ctx.lineTo(pt.x, pt.y);
            ctx.stroke();
            pgSigHasStroke = true;
        });

        const stopDraw = () => { pgSigIsDrawing = false; };
        canvas.addEventListener('pointerup', stopDraw);
        canvas.addEventListener('pointercancel', stopDraw);
    }

    function clearSignaturePadCanvas() {
        const canvas = document.getElementById('pgSigCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        pgSigIsDrawing = false;
        pgSigHasStroke = false;
    }

    function applyCanvasSignatureToProfile() {
        const canvas = document.getElementById('pgSigCanvas');
        if (!canvas || !pgSigHasStroke) {
            showToast('Silakan goreskan tanda tangan di kotak terlebih dahulu.');
            return;
        }
        const acc = getTargetProfileAccount();
        if (!acc) return;
        const dataUrl = canvas.toDataURL('image/png');
        acc.signatureUrl = dataUrl;
        if (currentUser && currentUser.username === acc.username) {
            currentUser.signatureUrl = dataUrl;
            teacherProfile.signatureUrl = dataUrl;
        }
        saveTeacherAccounts();
        saveTeacherState();
        updatePgHeaderAndSidebarPreview(acc);
        showToast('Goresan tanda tangan disimpan & siap masuk ke lembar pengesahan!');
    }

    function saveProfilGuruComplete(e) {
        e.preventDefault();
        const acc = getTargetProfileAccount();
        if (!acc) return;

        const oldName = acc.teacherName;
        const nameVal = document.getElementById('pgName').value.trim();
        if (!nameVal) return;

        // Simpan Bagian 1, 2, 5 ke objek akun guru (users_guru / teacherAccounts)
        acc.teacherName = nameVal;
        acc.teacherNip = document.getElementById('pgNip').value.trim() || '-';
        acc.empStatus = document.getElementById('pgEmpStatus').value || 'PNS';
        acc.pangkatGol = document.getElementById('pgPangkatGol').value || '-';
        acc.jabatanFungsional = document.getElementById('pgJabatan').value || 'Guru Mata Pelajaran';
        acc.birthPlace = document.getElementById('pgBirthPlace').value.trim();
        acc.birthDate = document.getElementById('pgBirthDate').value;
        const gChecked = document.querySelector('input[name="pgGenderRadio"]:checked');
        acc.gender = gChecked ? gChecked.value : 'L';
        acc.education = document.getElementById('pgEducation').value.trim();

        acc.shortSubject = document.getElementById('pgSubject').value.trim() || acc.shortSubject;
        acc.faseKelas = document.getElementById('pgFaseKelas').value.trim();
        acc.workloadJp = Number(document.getElementById('pgWorkloadJp').value) || 0;
        acc.extraTask = document.getElementById('pgExtraTask').value.trim();
        acc.phoneWa = document.getElementById('pgPhoneWa').value.trim();
        acc.emailBelajarId = document.getElementById('pgEmailBelajar').value.trim();

        // Simpan Bagian 3 (profil_sekolah) & Tahun Pelajaran aktif
        const acadVal = document.getElementById('pgAcademicYear').value.trim();
        if (acadVal) teacherProfile.academicYear = acadVal;
        teacherProfile.schoolName = document.getElementById('pgSchoolName').value.trim() || teacherProfile.schoolName;
        teacherProfile.principalName = document.getElementById('pgPrincipalName').value.trim() || teacherProfile.principalName;
        teacherProfile.principalNip = document.getElementById('pgPrincipalNip').value.trim() || '-';
        if (!adminData.schoolMeta) adminData.schoolMeta = { ...defaultAdminData.schoolMeta };
        adminData.schoolMeta.npsn = document.getElementById('pgNpsn').value.trim() || adminData.schoolMeta.npsn;
        adminData.schoolMeta.address = document.getElementById('pgSchoolAddress').value.trim();
        adminData.schoolMeta.signCity = document.getElementById('pgSignCity').value.trim() || 'Cikalongwetan';

        // Jika mengedit profil akun yang sedang login, sinkronkan langsung ke active teacherProfile & currentUser
        if (currentUser && currentUser.username === acc.username) {
            Object.assign(currentUser, acc);
            teacherProfile.teacherName = acc.teacherName;
            teacherProfile.teacherNip = acc.teacherNip;
            teacherProfile.empStatus = acc.empStatus;
            teacherProfile.shortSubject = acc.shortSubject;
            teacherProfile.extraTask = acc.extraTask;
            teacherProfile.photoUrl = acc.photoUrl || '';
            teacherProfile.signatureUrl = acc.signatureUrl || '';
            teacherProfile.pangkatGol = acc.pangkatGol;
            teacherProfile.jabatanFungsional = acc.jabatanFungsional;
            teacherProfile.birthPlace = acc.birthPlace;
            teacherProfile.birthDate = acc.birthDate;
            teacherProfile.gender = acc.gender;
            teacherProfile.education = acc.education;
            teacherProfile.faseKelas = acc.faseKelas;
            teacherProfile.workloadJp = acc.workloadJp;
            teacherProfile.phoneWa = acc.phoneWa;
            teacherProfile.emailBelajarId = acc.emailBelajarId;
        }

        // Sinkronkan nama/mapel terbaru di antrean dokumen & supervisi Admin
        if (Array.isArray(adminData.adminDocumentsQueue)) {
            adminData.adminDocumentsQueue.forEach(d => {
                if (d.guruUsername === acc.username) {
                    d.guruName = acc.teacherName;
                    d.subject = acc.shortSubject;
                }
            });
        }
        if (Array.isArray(adminData.supervisiRecords)) {
            adminData.supervisiRecords.forEach(s => {
                if (s.guruUsername === acc.username) {
                    s.guruName = acc.teacherName;
                    s.subject = acc.shortSubject;
                }
            });
        }

        const actorLabel = (currentUser && currentUser.role === 'ADMIN' && currentUser.username !== acc.username)
            ? `Admin (${currentUser.teacherName})`
            : acc.teacherName;
        addAdminActivityLog(actorLabel, `Memperbarui Profil Guru "${oldName !== acc.teacherName ? `${oldName} → ${acc.teacherName}` : acc.teacherName}" & sinkronisasi data sekolah.`);

        saveTeacherAccounts();
        saveTeacherState();
        renderAll();
        showToast(`Profil "${acc.teacherName}" tersimpan & tersinkron ke seluruh perangkat ajar dan Admin!`);
    }

    const _origSwitchTabForProfil = switchTab;
    switchTab = function(tabName, opts = {}) {
        _origSwitchTabForProfil(tabName, opts);
        if (tabName === 'profil-guru') {
            renderProfilGuruModule();
            if (typeof lucide !== 'undefined') lucide.createIcons();
        } else if (tabName === 'klaper') {
            renderKlaperModule();
            if (typeof lucide !== 'undefined') lucide.createIcons();
        } else if (tabName === 'buku-induk') {
            if (typeof renderBukuIndukModule === 'function') renderBukuIndukModule();
            if (typeof lucide !== 'undefined') lucide.createIcons();
        } else if (tabName === 'aichat' || tabName === 'kurikulum') {
            if (typeof syncGeminiConfigUI === 'function') syncGeminiConfigUI();
        }
    };
