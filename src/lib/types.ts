export type Item = {
  id: string;
  name: string;
  condition: string;
  imageUrl: string;
  imageHint: string;
  category: string;
  description: string;
  ownerId: string;
  ownerUsername: string;
  createdAt: any; // Firestore Timestamp
  location?: string;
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
  createdAt?: any; // Firestore Timestamp
};
