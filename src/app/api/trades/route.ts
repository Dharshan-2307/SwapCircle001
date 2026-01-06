
import { NextRequest, NextResponse } from 'next/server';
import * as admin from 'firebase-admin';

// Securely initialize Firebase Admin SDK
// This should only run once per server instance.
if (!admin.apps.length) {
  try {
    // When deployed to App Hosting, GOOGLE_APPLICATION_CREDENTIALS is automatically set
    // and the SDK will initialize without any arguments. For local development,
    // you would set this environment variable to the path of your service account key file.
    admin.initializeApp();
  } catch (error) {
    // If the above fails, it might be because the service account key is directly in an env var.
    try {
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY as string);
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount)
        });
    } catch (e) {
         console.error('Firebase Admin initialization error:', e);
    }
  }
}

const firestore = admin.firestore();

export async function POST(req: NextRequest) {
  try {
    const { 
        proposerId,
        proposerUsername,
        proposerItemId, 
        receiverId, 
        receiverItemId,
        message 
    } = await req.json();

    // Basic validation
    if (!proposerId || !proposerItemId || !receiverId || !receiverItemId) {
      return NextResponse.json({ error: 'Missing required trade information.' }, { status: 400 });
    }
    
    // In a real app, you'd verify the user's token here to ensure they are who they say they are.
    // For now, we trust the proposerId from the client.

    const proposerItemRef = firestore.collection('items').doc(proposerItemId);
    const receiverItemRef = firestore.collection('items').doc(receiverItemId);
    const receiverUserRef = firestore.collection('users').doc(receiverId);

    const [proposerItemSnap, receiverItemSnap, receiverUserSnap] = await Promise.all([
      proposerItemRef.get(),
      receiverItemRef.get(),
      receiverUserRef.get()
    ]);

    if (!proposerItemSnap.exists || !receiverItemSnap.exists()) {
      return NextResponse.json({ error: 'One or both items do not exist.' }, { status: 404 });
    }
    
    if (!receiverUserSnap.exists()) {
        return NextResponse.json({ error: 'Receiving user does not exist.' }, { status: 404 });
    }

    const proposerItem = proposerItemSnap.data()!;
    const receiverItem = receiverItemSnap.data()!;
    const receiverUser = receiverUserSnap.data()!;
    
    const tradeType = receiverItem.tradePreference || 'permanent';

    const tradeDoc = {
      proposerId,
      proposerUsername,
      proposerItemId,
      proposerItemName: proposerItem.name,
      proposerItemImageUrl: proposerItem.imageUrl,
      receiverId,
      receiverUsername: receiverUser.username,
      receiverItemId,
      receiverItemName: receiverItem.name,
      receiverItemImageUrl: receiverItem.imageUrl,
      status: 'pending',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      reviewedByProposer: false,
      reviewedByReceiver: false,
      tradeType: tradeType,
      participants: [proposerId, receiverId],
      ...(tradeType === 'temporary' && { durationDays: receiverItem.loanDurationDays })
    };

    const tradesCollection = firestore.collection('trades');
    const newTradeRef = await tradesCollection.add(tradeDoc);

    if (message && message.trim()) {
        const messagesCollection = firestore.collection('trades').doc(newTradeRef.id).collection('messages');
        await messagesCollection.add({
            tradeId: newTradeRef.id,
            senderId: proposerId,
            text: message.trim(),
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
    }
    
    const notificationsCollection = firestore.collection(`users/${receiverId}/notifications`);
    await notificationsCollection.add({
        userId: receiverId,
        title: 'New Trade Request!',
        description: `${proposerUsername} has proposed a trade with you.`,
        link: `/inbox`,
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });


    return NextResponse.json({ success: true, tradeId: newTradeRef.id }, { status: 201 });

  } catch (error: any) {
    console.error('TRADE API ERROR:', error);
    // Log the full error for debugging on the server
    return NextResponse.json({ error: 'An internal server error occurred.', details: error.message }, { status: 500 });
  }
}
