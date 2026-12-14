    // =========================================================================
    // 11. SETTINGS & BACKUP HANDLERS
    // =========================================================================
    function openSettingsModal() {
        document.getElementById('setTeacherRole').value = teacherProfile.teacherRole;
        document.getElementById('setSubjectName').value = teacherProfile.shortSubject;
        document.getElementById('setTeacherName').value = teacherProfile.teacherName;
        document.getElementById('setTeacherNip').value = teacherProfile.teacherNip;
        document.getElementById('setSchoolName').value = teacherProfile.schoolName;
        document.getElementById('setPrincipalName').value = teacherProfile.principalName;
        document.getElementById('setPrincipalNip').value = teacherProfile.principalNip;
        document.getElementById('setAcademicYear').value = teacherProfile.academicYear;
        document.getElementById('setGeminiApiKey').value = teacherProfile.geminiApiKey || '';
        document.getElementById('settingsModal').classList.remove('hidden');
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }
    function closeSettingsModal() {
        document.getElementById('settingsModal').classList.add('hidden');
    }
    function saveTeacherSettings(e) {
        e.preventDefault();
        teacherProfile.teacherRole = document.getElementById('setTeacherRole').value;
        teacherProfile.shortSubject = document.getElementById('setSubjectName').value.trim();
        teacherProfile.subjectName = teacherProfile.shortSubject;
        teacherProfile.teacherName = document.getElementById('setTeacherName').value.trim();
        teacherProfile.teacherNip = document.getElementById('setTeacherNip').value.trim();
        teacherProfile.schoolName = document.getElementById('setSchoolName').value.trim();
        teacherProfile.principalName = document.getElementById('setPrincipalName').value.trim();
        teacherProfile.principalNip = document.getElementById('setPrincipalNip').value.trim();
        teacherProfile.academicYear = document.getElementById('setAcademicYear').value.trim();
        const newKey = document.getElementById('setGeminiApiKey').value.trim();
        if (newKey !== getIsolatedGeminiApiKey()) lastAiInteractionId = null;
        saveIsolatedGeminiApiKey(newKey);
        saveTeacherState(true);
        syncGeminiConfigUI();
        closeSettingsModal();
        renderAll();
        showToast('Pengaturan & API Key (Brankas Terisolasi) berhasil disimpan!');
    }
    function exportTeacherBackupJson() {
        // Lapis 4: Pastikan API Key pribadi TIDAK pernah terbawa ke dalam file ekspor Backup JSON!
        const safePayload = buildSanitizedPersistPayload(false);
        safePayload.teacherAccounts = (teacherAccounts || []).map(a => ({ ...a }));
        const jsonStr = JSON.stringify(safePayload, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Backup_SI-GURU_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showToast('Backup JSON Sekolah & Guru (Aman Tanpa API Key) berhasil diunduh!');
    }
    function importTeacherBackupJson(event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            try {
                const parsed = JSON.parse(ev.target.result);
                if (parsed.studentsByClass) {
                    const currentApiKey = getIsolatedGeminiApiKey();
                    applyLoadedParsedState(parsed);
                    normalizeLoadedStudentsSchema();
                    if (currentApiKey) saveIsolatedGeminiApiKey(currentApiKey);
                    if (Array.isArray(parsed.teacherAccounts)) {
                        teacherAccounts = parsed.teacherAccounts;
                        saveTeacherAccounts();
                    }
                    saveTeacherState(true);
                    renderAll(true);
                    closeSettingsModal();
                    showToast('Database Sekolah & Guru berhasil dipulihkan!');
                }
            } catch (err) {
                if (typeof recordRuntimeError === 'function') recordRuntimeError('Import JSON Error', err.message);
                showToast('Gagal membaca file JSON.');
            }
        };
        reader.readAsText(file);
    }
    function resetTeacherDefaultData() {
        if (!confirm('Reset seluruh data ke contoh awal?')) return;
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(BACKUP_GOOD_KEY);
        resetStateToDefaults();
        saveTeacherState(true);
        renderAll(true);
        closeSettingsModal();
        showToast('Data berhasil direset.');
    }
    function showToast(msg) {
        const box = document.getElementById('toastBox');
        document.getElementById('toastMessage').textContent = msg;
        box.classList.remove('hidden');
        setTimeout(() => box.classList.add('hidden'), 3500);
    }
