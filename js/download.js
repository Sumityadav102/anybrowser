import { db } from './firebase-config.js';
import { collection, query, where, getDocs, doc, updateDoc, increment, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getDownloadURL, ref } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";
import { storage } from './firebase-config.js';

const latestEl = document.getElementById('latest-release');
const historyEl = document.getElementById('version-history');

async function loadLatest() {
  try {
    const q = query(collection(db, 'app_versions'),
                    where('isPublished', '==', true),
                    where('isLatest', '==', true));
    const snap = await getDocs(q);
    if (snap.empty) {
      latestEl.innerHTML = '<p style="color:#a0a0a0;">No release published yet.</p>';
      return;
    }
    const d = snap.docs[0];
    const v = d.data();
    latestEl.innerHTML = `
      <h2 style="color:#168bff;">Version ${v.versionNumber} — ${v.versionName}</h2>
      <p style="color:#a0a0a0;margin:12px 0;">Released: ${new Date(v.releaseDate.seconds*1000).toLocaleDateString()}</p>
      <p style="margin:16px 0;">${v.whatsNew}</p>
      <p style="color:#a0a0a0;font-size:0.9rem;">Min Android: ${v.minAndroidVersion} · Size: ${(v.fileSize/1048576).toFixed(1)} MB</p>
      <button id="download-btn" class="btn" style="margin-top:20px;">⬇ Download APK</button>
    `;
    document.getElementById('download-btn').onclick = () => downloadAPK(d.id, v.apkStoragePath);
  } catch (e) {
    latestEl.innerHTML = `<p style="color:#ff5555;">Error: ${e.message}</p>`;
  }
}

async function downloadAPK(versionId, storagePath) {
  try {
    const url = await getDownloadURL(ref(storage, storagePath));
    // Record download
    await addDoc(collection(db, 'download_records'), {
      versionId, downloadedAt: serverTimestamp(),
      userAgent: navigator.userAgent
    });
    await updateDoc(doc(db, 'app_versions', versionId), { downloadCount: increment(1) });
    window.open(url, '_blank');
  } catch (e) {
    alert('Download failed: ' + e.message);
  }
}

async function loadHistory() {
  const q = query(collection(db, 'app_versions'), where('isPublished', '==', true));
  const snap = await getDocs(q);
  if (snap.empty) { historyEl.innerHTML = '<p style="color:#a0a0a0;">No versions yet.</p>'; return; }
  historyEl.innerHTML = snap.docs.map(d => {
    const v = d.data();
    return `<div class="card">
      <h3>v${v.versionNumber}</h3>
      <p style="color:#a0a0a0;font-size:0.85rem;">${v.versionName}</p>
      <p style="margin-top:8px;">${v.whatsNew?.slice(0,80)}...</p>
    </div>`;
  }).join('');
}

loadLatest();
loadHistory();