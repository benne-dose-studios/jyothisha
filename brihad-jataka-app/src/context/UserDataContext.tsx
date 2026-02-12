
'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { get, set } from 'idb-keyval';

interface UserData {
    notes: Record<string, string>; // blockId -> note content
    reread: Set<string>; // Set of blockIds
}

interface UserDataContextType extends UserData {
    addNote: (blockId: string, content: string) => Promise<void>;
    removeNote: (blockId: string) => Promise<void>;
    toggleReread: (blockId: string) => Promise<void>;
    isLoading: boolean;
}

const UserDataContext = createContext<UserDataContextType | undefined>(undefined);

export function UserDataProvider({ children }: { children: React.ReactNode }) {
    const [notes, setNotes] = useState<Record<string, string>>({});
    const [reread, setReread] = useState<Set<string>>(new Set());
    const [isLoading, setIsLoading] = useState(true);

    // Load data on mount
    useEffect(() => {
        async function loadData() {
            try {
                const storedNotes = await get('bj-app-notes');
                const storedReread = await get('bj-app-reread');

                if (storedNotes) setNotes(storedNotes);
                if (storedReread) setReread(new Set(storedReread));
            } catch (err) {
                console.error('Failed to load user data', err);
            } finally {
                setIsLoading(false);
            }
        }
        loadData();
    }, []);

    const addNote = async (blockId: string, content: string) => {
        const newNotes = { ...notes, [blockId]: content };
        setNotes(newNotes);
        await set('bj-app-notes', newNotes);
    };

    const removeNote = async (blockId: string) => {
        const newNotes = { ...notes };
        delete newNotes[blockId];
        setNotes(newNotes);
        await set('bj-app-notes', newNotes);
    };

    const toggleReread = async (blockId: string) => {
        const newReread = new Set(reread);
        if (newReread.has(blockId)) {
            newReread.delete(blockId);
        } else {
            newReread.add(blockId);
        }
        setReread(newReread);
        await set('bj-app-reread', Array.from(newReread));
    };

    return (
        <UserDataContext.Provider value={{ notes, reread, addNote, removeNote, toggleReread, isLoading }}>
            {children}
        </UserDataContext.Provider>
    );
}

export function useUserData() {
    const context = useContext(UserDataContext);
    if (context === undefined) {
        throw new Error('useUserData must be used within a UserDataProvider');
    }
    return context;
}
