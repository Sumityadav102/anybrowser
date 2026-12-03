// ANY BROWSER - main.js
// Global utility functions for the public website

// Mobile navigation toggle (if needed in future)
document.addEventListener('DOMContentLoaded', () => {
  console.log('ANY BROWSER | © 2026 SUMIT CREATOR');

  // Set active nav link
  const path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('nav a').forEach(link => {
    const href = link.getAttribute('href');
    if (href && href.includes(path)) {
      link.style.color = '#168bff';
      link.style.fontWeight = '600';
    }
  });

  // Load active announcement if any
  loadAnnouncement();
});

async function loadAnnouncement() {
  try {
    const { db } = await import('./firebase-config.js');
    const { collection, query, where, getDocs, limit } = await import(
      "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js"
    );
    const q = query(collection(db, 'announcements'), where('isActive', '==', true), limit(1));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const a = snap.docs[0].data();
      const banner = document.createElement('div');
      banner.style.cssText = 'background:#168bff;color:#fff;text-align:center;padding:10px;font-size:0.9rem;';
      banner.textContent = a.message;
      document.body.insertBefore(banner, document.body.firstChild);
    }
  } catch (e) {
    // Silent fail — announcement is non-critical
  }
}