




export type Item = {
  id: string;
  name: string;
  condition: string;
  imageUrl: string;
  thumbnailUrl?: string;
  imageHint: string;
  category: string;
  description: string;
  ownerId: string;
  ownerUsername: string;
  createdAt: any; // Firestore Timestamp
  status: 'available' | 'traded' | 'on-loan';
  location: string;
  landmark: string;
  tradePreference: 'permanent' | 'temporary';
  loanDurationDays?: number;
};

export type UserProfile = {
  id: string;
  email: string;
  username: string;
  bio?: string;
  location?: string;
  profilePictureUrl?: string;
  swapHistory?: string[];
  rating?: number;
  reviewCount?: number;
  createdAt?: any; // Firestore Timestamp
  phoneNumber?: string;
  termsAccepted?: boolean;
  termsAcceptedAt?: any; // Firestore Timestamp
  savedItems?: string[];
  blockedUsers?: string[];
};

export type Trade = {
  id: string;
  proposerId: string;
  proposerUsername: string;
  proposerItemId: string;
  proposerItemName: string;
  proposerItemImageUrl: string;
  receiverId: string;
  receiverUsername: string;
  receiverItemId: string;
  receiverItemName: string;
  receiverItemImageUrl: string;
  status: 'invited' | 'pending-confirmation' | 'active' | 'rejected' | 'completed' | 'on-loan' | 'return-pending' | 'cancelled';
  createdAt: any; // Firestore Timestamp
  updatedAt: any; // Firestore Timestamp
  proposerItem: Item;
  receiverItem: Item;
  message?: string;
  reviewedByProposer: boolean;
  reviewedByReceiver: boolean;
  tradeType: 'permanent' | 'temporary';
  durationDays?: number;
  proposerAccepted: boolean;
  receiverAccepted: boolean;
  proposerAgreedReturn?: boolean;
  receiverAgreedReturn?: boolean;
  proposerAgreedStart?: boolean;
  receiverAgreedStart?: boolean;
  participants: string[];
};

export type TradeHistory = {
    id?: string;
    tradeId: string;
    proposerId: string;
    proposerUsername: string;
    proposerItemId: string;
    proposerItemName: string;
    proposerItemImageUrl: string;
    proposerItem: Item;
    receiverId: string;
    receiverUsername: string;
    receiverItemName: string;
    receiverItemImageUrl: string;
    receiverItem: Item;
    status: 'completed' | 'rejected' | 'cancelled';
    createdAt: any; // Firestore Timestamp
    updatedAt: any; // Firestore Timestamp
    movedAt: any; // Firestore Timestamp;
    participants: string[];
}

export type Message = {
    id?: string;
    tradeId: string;
    senderId: string;
    text: string;
    createdAt: any; // Firestore Timestamp
}


export type Review = {
    id?: string;
    fromUserId: string;
    fromUsername: string;
    toUserId: string;
    tradeId: string;
    rating: number;
    comment: string;
    createdAt: any; // Firestore Timestamp
}

export type Report = {
    id?: string;
    reporterId: string;
    reportedId: string;
    tradeId: string;
    reason: 'spam' | 'harassment' | 'fraud' | 'inappropriate-item' | 'other';
    comment?: string;
    createdAt: any; // Firestore Timestamp
    status: 'pending' | 'resolved';
}

export type HeroSlide = {
    id: string;
    title: string;
    description: string;
    bgImage: string;
    primaryBtn: string;
    secondaryBtn?: string;
    primaryBtnLink: string;
    secondaryBtnLink?: string;
    order: number;
}

export type Notification = {
    id: string;
    userId: string;
    title: string;
    description: string;
    link: string;
    read: boolean;
    createdAt: any; // Firestore Timestamp
}
    

    

    
