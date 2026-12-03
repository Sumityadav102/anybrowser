import { auth, db, storage } from '../js/firebase-config.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { doc, getDoc, collection, getDocs, addDoc, updateDoc, query, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";

// Auth guard
onAuthStateChanged(auth, async (user) => {
  if (!user) return window.location.href = './login.html';
  const adminDoc = await getDoc(doc(db, 'admins', user.uid));
  if (!adminDoc.exists()) return window.location.href = './login.html';
  loadStats();
  loadVersions();
});

window.logout = () => signOut(auth).then(() => window.location.href = './login.html');

async function loadStats() {
  const dlSnap = await getDocs(collection(db, 'download_records'));
  const verSnap = await getDocs(collection(db, 'app_versions'));
  const msgSnap = await getDocs(collection(db, 'contact_messages'));
  document.getElementById('stat-downloads').textContent = dlSnap.size;
  document.getElementById('stat-versions').textContent = verSnap.size;
  document.getElementById('stat-messages').textContent = msgSnap.size;
}

async function loadVersions() {
  const snap = await getDocs(collection(db, 'app_versions'));
  document.getElementById('versions-table').innerHTML = snap.docs.map(d => {
    const v = d.data();
    return `<tr><td>${v.versionNumber}</td><td>${v.versionName}</td>
      <td>${v.downloadCount || 0}</td>
      <td>${v.isLatest ? '✅ Latest' : 'Published'}</td></tr>`;
  }).join('');
}

window.uploadAPK = async () => {
  const file = document.getElementById('apkFile').files[0];
  const msg = document.getElementById('upload-msg');
  if (!file) { msg.textContent = 'Please select an APK file.'; return; }
  if (file.size > 100 * 1024 * 1024) { msg.textContent = 'File too large (max 100MB).'; return; }
  msg.textContent = 'Uploading...';

  try {
    const storageRef = ref(storage, `apks/${document.getElementById('verNum').value}.apk`);
    await uploadBytes(storageRef, file, { contentType: 'application/vnd.android.package-archive' });
    const url = await getDownloadURL(storageRef);

    // Unset previous latest
    const prevLatest = await getDocs(query(collection(db, 'app_versions'), where('isLatest', '==', true)));
    for (const d of prevLatest.docs) await updateDoc(d.ref, { isLatest: false });

    await addDoc(collection(db, 'app_versions'), {
      versionNumber: document.getElementById('verNum').value,
      versionName: document.getElementById('verName').value,
      whatsNew: document.getElementById('verNotes').value,
      minAndroidVersion: document.getElementById('verMinAndroid').value,
      fileSize: file.size,
      apkStoragePath: storageRef.fullPath,
      downloadUrl: url,
      isPublished: true,
      isLatest: true,
      downloadCount: 0,
      releaseDate: serverTimestamp(),
      createdAt: serverTimestamp()
    });
    msg.textContent = '✅ Published successfully!';
    loadStats(); loadVersions();
  } catch (e) {
    msg.textContent = '❌ Error: ' + e.message;
  }
};