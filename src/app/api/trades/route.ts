
import { NextRequest, NextResponse } from 'next/server';
import { getFirestore, doc, getDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { initializeApp, getApp, getApps } from 'firebase/app';
import { firebaseConfig } from '@/firebase/config';
import { getAuth } from 'firebase/auth';

// Initialize Firebase securely for the server-side environment
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const firestore = getFirestore(app);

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
    
    const proposerItemRef = doc(firestore, 'items', proposerItemId);
    const receiverItemRef = doc(firestore, 'items', receiverItemId);
    const receiverUserRef = doc(firestore, 'users', receiverId);


    const [proposerItemSnap, receiverItemSnap, receiverUserSnap] = await Promise.all([
      getDoc(proposerItemRef),
      getDoc(receiverItemRef),
      getDoc(receiverUserRef)
    ]);

    if (!proposerItemSnap.exists() || !receiverItemSnap.exists()) {
      return NextResponse.json({ error: 'One or both items do not exist.' }, { status: 404 });
    }
    
    if (!receiverUserSnap.exists()) {
        return NextResponse.json({ error: 'Receiving user does not exist.' }, { status: 404 });
    }

    const proposerItem = proposerItemSnap.data();
    const receiverItem = receiverItemSnap.data();
    const receiverUser = receiverUserSnap.data();
    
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
      status: 'invited',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      reviewedByProposer: false,
      reviewedByReceiver: false,
      proposerAccepted: false,
      receiverAccepted: false,
      tradeType: tradeType,
      participants: [proposerId, receiverId],
      ...(tradeType === 'temporary' && { durationDays: receiverItem.loanDurationDays })
    };

    const tradesCollection = collection(firestore, 'trades');
    const newTradeRef = await addDoc(tradesCollection, tradeDoc);

    if (message && message.trim()) {
        const messagesCollection = collection(firestore, 'trades', newTradeRef.id, 'messages');
        await addDoc(messagesCollection, {
            tradeId: newTradeRef.id,
            senderId: proposerId,
            text: message.trim(),
            createdAt: serverTimestamp(),
        });
    }

    return NextResponse.json({ success: true, tradeId: newTradeRef.id }, { status: 201 });

  } catch (error: any) {
    console.error('TRADE API ERROR:', error);
    return NextResponse.json({ error: 'An internal error occurred: ' + error.message }, { status: 500 });
  }
}
