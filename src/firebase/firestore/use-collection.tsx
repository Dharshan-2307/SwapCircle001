'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  Query,
  DocumentData,
  QuerySnapshot,
  FirestoreError,
} from 'firebase/firestore';
import { db } from '@/firebase/config';
import { errorEmitter } from '@/firebase/error-emitter';

// ------------------- TYPES -------------------

export type WithId<T> = T & { id: string };

export interface UseCollectionResult<T> {
  data: WithId<T>[] | null;
  isLoading: boolean;
  error: FirestoreError | Error | null;
}

export interface InboxMessage {
  senderId: string;
  content: string;
  timestamp: any;
  participants: string[];
}

// ------------------- useMemoFirebase -------------------

export function useMemoFirebase<T>(factory: () => T, deps: any[]): T {
  return useMemo(() => {
    const result = factory();
    (result as any).__memo = true;
    return result;
  }, deps);
}

// ------------------- useCollection (SECURE) -------------------

export function useCollection<T = any>(
  memoizedQuery: (Query<DocumentData> & { __memo?: boolean }) | null | undefined
): UseCollectionResult<T> {
  const [data, setData] = useState<WithId<T>[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<FirestoreError | Error | null>(null);

  useEffect(() => {
    if (!memoizedQuery) {
      setData(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    if (!('_query' in memoizedQuery)) {
      throw new Error(
        'SECURITY VIOLATION: useCollection only accepts Firestore Query, not CollectionReference'
      );
    }

    setIsLoading(true);
    setError(null);

    const unsubscribe = onSnapshot(
      memoizedQuery,
      (snapshot: QuerySnapshot<DocumentData>) => {
        const results = snapshot.docs.map(doc => ({
          ...(doc.data() as T),
          id: doc.id,
        }));
        setData(results);
        setIsLoading(false);
      },
      (err: FirestoreError) => {
        const path = (memoizedQuery as any)._query.path.canonicalString();
        const contextualError = new Error(
          `Permission denied at ${path}: ${err.message}`
        );
        setError(contextualError);
        setData(null);
        setIsLoading(false);
        errorEmitter.emit('permission-error', contextualError);
      }
    );

    return () => unsubscribe();
  }, [memoizedQuery]);

  if (memoizedQuery && !memoizedQuery.__memo) {
    throw new Error('Firestore query was not memoized. Use useMemoFirebase().');
  }

  return { data, isLoading, error };
}

// ------------------- useInbox -------------------

export function useInbox(currentUserId: string) {
  const inboxQuery = useMemoFirebase(() => {
    return query(
      collection(db, 'inbox'),
      where('participants', 'array-contains', currentUserId),
      orderBy('timestamp', 'desc')
    );
  }, [currentUserId]);

  const { data, isLoading, error } = useCollection<InboxMessage>(inboxQuery);

  return { messages: data, isLoading, error };
}

// ------------------- InboxList Component -------------------

interface InboxListProps {
  currentUserId: string;
}

export default function InboxList({ currentUserId }: InboxListProps) {
  const { messages, isLoading, error } = useInbox(currentUserId);

  if (isLoading) return <p>Loading inbox...</p>;
  if (error) return <p>Error loading inbox: {error.message}</p>;
  if (!messages || messages.length === 0) return <p>No messages found.</p>;

  return (
    <div className="flex flex-col gap-2">
      {messages.map((msg) => (
        <div key={msg.id} className="p-2 border rounded">
          <p>
            <strong>{msg.senderId === currentUserId ? 'You' : msg.senderId}:</strong>{' '}
            {msg.content}
          </p>
          <small>{new Date(msg.timestamp?.toMillis()).toLocaleString()}</small>
        </div>
      ))}
    </div>
  );
}
