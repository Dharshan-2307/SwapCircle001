
import { NextRequest, NextResponse } from 'next/server';
import { getFirestore, doc, getDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { initializeApp, getApp, getApps } from 'firebase/app';
import { firebaseConfig } from '@/firebase/config';

// Initialize Firebase securely for the server-side environment
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const firestore = getFirestore(app);

export async function POST(req: NextRequest) {
  try {
    // The user's identity is not available in this insecure context.
    // The security rules MUST handle authorization.
    const { 
        proposerItemId, 
        receiverId, 
        receiverItemId,
        message 
    } = await req.json();

    // The proposer ID MUST be derived from an authenticated session on the server,
    // but for now, we'll proceed assuming the rules will catch unauthorized requests.
    // This is a major security risk and needs to be addressed with proper auth handling.
    // For now, we will add a placeholder proposerId to satisfy the structure.
    const proposerId = "placeholder-proposer-id"; // THIS IS INSECURE
    const proposerUsername = "placeholder-username"; // THIS IS INSECURE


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

    const proposerItem = { id: proposerItemSnap.id, ...proposerItemSnap.data() };
    const receiverItem = { id: receiverItemSnap.id, ...receiverItemSnap.data() };
    const receiverUser = receiverUserSnap.data();
    
    const tradeType = receiverItem.tradePreference || 'permanent';

    const tradeDoc = {
      proposerId,
      proposerUsername,
      proposerItemId,
      proposerItemName: proposerItem.name,
      proposerItemImageUrl: proposerItem.imageUrl,
      proposerItem: proposerItem,
      receiverId,
      receiverUsername: receiverUser.username,
      receiverItemId,
      receiverItemName: receiverItem.name,
      receiverItemImageUrl: receiverItem.imageUrl,
      receiverItem,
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

