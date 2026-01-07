
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

admin.initializeApp();
const db = admin.firestore();

export const onTradeCreated = functions.firestore
  .document("trades/{tradeId}")
  .onCreate(async (snap, context) => {
    const trade = snap.data();

    // Basic validation
    if (!trade) {
      functions.logger.error("No data associated with the event");
      return;
    }

    const { participants, proposerId, proposerUsername, receiverItemName } = trade;

    if (!participants || !Array.isArray(participants) || !proposerId) {
      functions.logger.error("Trade document is missing required fields.", { trade });
      return;
    }

    // Find the receiver (the user who is NOT the proposer)
    const receiverId = participants.find((uid: string) => uid !== proposerId);

    if (!receiverId) {
      functions.logger.error("Could not determine the receiver from participants.", { participants, proposerId });
      return;
    }

    // Define the notification payload
    const notificationPayload = {
      userId: receiverId,
      title: "New Trade Request",
      description: `${proposerUsername} wants to trade for your ${receiverItemName}!`,
      link: `/inbox`,
      read: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    try {
      // Add the new notification to the receiver's subcollection
      await db
        .collection("users")
        .doc(receiverId)
        .collection("notifications")
        .add(notificationPayload);

      functions.logger.log(`Notification sent successfully to user: ${receiverId}`);
    } catch (error) {
      functions.logger.error(
        `Error sending notification to user: ${receiverId}`,
        error
      );
    }
  });
