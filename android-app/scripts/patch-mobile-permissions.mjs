import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_DIR = path.resolve(__dirname, '..');

function patchAndroidManifest() {
    const manifestPath = path.join(APP_DIR, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
    if (!fs.existsSync(manifestPath)) {
        console.log('[Patch Android] Dilewati (folder android-app/android/ belum dibuat).');
        return;
    }

    let xml = fs.readFileSync(manifestPath, 'utf8');
    const requiredEntries = [
        '<uses-permission android:name="android.permission.INTERNET" />',
        '<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />',
        '<uses-permission android:name="android.permission.CAMERA" />',
        '<uses-feature android:name="android.hardware.camera" android:required="false" />'
    ];

    const missing = requiredEntries.filter((entry) => !xml.includes(entry));
    if (missing.length > 0) {
        const anchor = '<application';
        if (xml.includes(anchor)) {
            xml = xml.replace(anchor, missing.join('\n    ') + '\n\n    ' + anchor);
            fs.writeFileSync(manifestPath, xml, 'utf8');
            console.log('[Patch Android] Ditambahkan izin kamera & internet di AndroidManifest.xml');
        }
    } else {
        console.log('[Patch Android] Izin kamera & internet sudah lengkap.');
    }
}

function patchIosInfoPlist() {
    const plistPath = path.join(APP_DIR, 'ios', 'App', 'App', 'Info.plist');
    if (!fs.existsSync(plistPath)) {
        console.log('[Patch iOS] Dilewati (folder android-app/ios/ belum dibuat).');
        return;
    }

    let plist = fs.readFileSync(plistPath, 'utf8');
    const additions = [];
    if (!plist.includes('NSCameraUsageDescription')) {
        additions.push(
            '\t<key>NSCameraUsageDescription</key>',
            '\t<string>SI-GURU AI memerlukan akses kamera untuk memindai QR Code absensi siswa.</string>'
        );
    }
    if (!plist.includes('NSPhotoLibraryAddUsageDescription')) {
        additions.push(
            '\t<key>NSPhotoLibraryAddUsageDescription</key>',
            '\t<string>SI-GURU AI memerlukan izin untuk menyimpan kartu QR siswa ke galeri.</string>'
        );
    }

    if (additions.length > 0 && plist.includes('</dict>')) {
        const lastDictIdx = plist.lastIndexOf('</dict>');
        plist = plist.slice(0, lastDictIdx) + additions.join('\n') + '\n' + plist.slice(lastDictIdx);
        fs.writeFileSync(plistPath, plist, 'utf8');
        console.log('[Patch iOS] Ditambahkan deskripsi izin kamera & galeri di Info.plist');
    } else {
        console.log('[Patch iOS] Info.plist sudah lengkap.');
    }
}

patchAndroidManifest();
patchIosInfoPlist();
