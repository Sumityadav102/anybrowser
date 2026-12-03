const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

exports.makeAdmin = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
  const callerDoc = await admin.firestore().doc(`admins/${context.auth.uid}`).get();
  if (!callerDoc.exists || callerDoc.data().role !== 'super_admin') {
    throw new functions.https.HttpsError('permission-denied', 'Super admin only');
  }
  await admin.firestore().doc(`admins/${data.uid}`).set({ role: 'admin', createdAt: admin.firestore.FieldValue.serverTimestamp() });
  await admin.auth().setCustomUserClaims(data.uid, { admin: true });
  return { success: true };
});