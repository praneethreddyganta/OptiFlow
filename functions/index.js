const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

/**
 * Triggered when a registration status changes.
 * If a seat is released (status changes from Confirmed/Reserved to Declined),
 * this functions finds the next highest priority user on the waitlist,
 * promotes them to 'Reserved', and sends a notification.
 */
exports.onRegistrationStatusChanged = functions.firestore
  .document('registrations/{regId}')
  .onUpdate(async (change, context) => {
    const newValue = change.after.data();
    const oldValue = change.before.data();

    // We only care if status changed to 'Declined' or 'NoShow' from an active booking
    const wasActive = oldValue.status === 'Confirmed' || oldValue.status === 'Reserved';
    const isReleased = newValue.status === 'Declined' || newValue.status === 'NoShow';

    if (wasActive && isReleased) {
      const db = admin.firestore();
      const eventRef = newValue.event_ref;

      // 1. Query the next waitlisted user sorted by priority_score descending
      const waitlistQuery = await db.collection('registrations')
        .where('event_ref', '==', eventRef)
        .where('status', '==', 'Waitlisted')
        .orderBy('priority_score', 'desc')
        .limit(1)
        .get();

      if (!waitlistQuery.empty) {
        const nextRegDoc = waitlistQuery.docs[0];

        // 2. Promote user to 'Reserved' & timestamp the promotion
        await nextRegDoc.ref.update({
          status: 'Reserved',
          promoted_at: admin.firestore.FieldValue.serverTimestamp()
        });

        // 3. Dispatch dynamic in-app notification doc
        await db.collection('notifications').add({
          recipient_ref: nextRegDoc.data().user_ref,
          title: "🎉 Seat Secured!",
          message: "A seat has opened up for you! You have 2 hours to confirm your ticket.",
          read_status: false,
          timestamp: admin.firestore.FieldValue.serverTimestamp()
        });
      }
    }
  });

/**
 * Scheduled cron job running check-ins.
 * Looks for unconfirmed reserved tickets older than 2 hours,
 * changes their status to 'Declined', allowing the next user to get promoted.
 */
exports.releaseUnconfirmedSeats = functions.pubsub
  .schedule('every 10 minutes')
  .onRun(async (context) => {
    const db = admin.firestore();
    const now = admin.firestore.Timestamp.now();
    
    // Calculate the threshold time (2 hours ago)
    const thresholdMillis = now.toMillis() - (2 * 60 * 60 * 1000);
    const thresholdTimestamp = admin.firestore.Timestamp.fromMillis(thresholdMillis);

    const expiredQuery = await db.collection('registrations')
      .where('status', '==', 'Reserved')
      .where('promoted_at', '<=', thresholdTimestamp)
      .get();

    if (!expiredQuery.empty) {
      const batch = db.batch();
      expiredQuery.docs.forEach((doc) => {
        batch.update(doc.ref, {
          status: 'Declined'
        });
      });
      await batch.commit();
      console.log(`Successfully expired and released ${expiredQuery.size} unconfirmed seats.`);
    }
    return null;
  });
