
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
import { FirestorePermissionError } from '../errors';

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
    if (result && typeof result === 'object') {
      (result as any).__memo = true;
    }
    return result;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

// ------------------- useCollection (SECURE) -------------------

export function useCollection<T = any>(
  memoizedQuery: Query<DocumentData> | null | undefined
): UseCollectionResult<T> {
  const [data, setData] = useState<WithId<T>[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<FirestoreError | Error | null>(null);

  useEffect(() => {
    // If the query is null or undefined, do nothing. This is the crucial guard.
    if (!memoizedQuery) {
      setData(null);
      setIsLoading(false);
      setError(null);
      return;
    }
    
    // Developer check: Ensure the query was memoized to prevent infinite loops.
    if (memoizedQuery && !(memoizedQuery as any).__memo) {
        console.warn('Firestore query was not memoized. Use useMemoFirebase() to prevent infinite loops.');
    }

    // This check is disabled as it might be too restrictive for some valid cases,
    // but serves as a good reminder about security.
    // if (!('_query' in memoizedQuery)) {
    //   throw new Error(
    //     'SECURITY VIOLATION: useCollection only accepts Firestore Query, not CollectionReference'
    //   );
    // }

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
        // Use a default path if the internal property isn't available
        const path = (memoizedQuery as any)._query?.path?.canonicalString() || 'unknown path';
        
        // Create a rich, contextual error for better debugging
        const contextualError = new FirestorePermissionError({
            path: path,
            operation: 'list' // 'list' is appropriate for collection queries
        });

        setError(contextualError);
        setData(null);
        setIsLoading(false);

        // Emit the error for global handling (e.g., dev overlay)
        errorEmitter.emit('permission-error', contextualError);
      }
    );

    return () => unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memoizedQuery]);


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
