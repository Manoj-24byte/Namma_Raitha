
'use server';

import { collection, addDoc, getDocs, query, where, orderBy, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { firestore } from './firebase';

export interface Notification {
    id: string;
    userId: string; // The user to be notified
    message: string;
    link: string;
    isRead: boolean;
    timestamp: any;
    fromUserName: string;
}

const notificationsCollection = collection(firestore, 'notifications');

export const createNotification = async (notificationData: Omit<Notification, 'id' | 'isRead' | 'timestamp'>): Promise<void> => {
    try {
        await addDoc(notificationsCollection, {
            ...notificationData,
            isRead: false,
            timestamp: serverTimestamp(),
        });
    } catch (error) {
        console.error("Error creating notification:", error);
        // Depending on requirements, you might want to throw the error
    }
};

export const getNotificationsForUser = async (userId: string): Promise<Notification[]> => {
    try {
        // Removed orderBy from the query to avoid needing a composite index.
        const q = query(notificationsCollection, where('userId', '==', userId));
        const snapshot = await getDocs(q);
        
        const notifications = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                timestamp: data.timestamp?.toDate ? data.timestamp.toDate().toISOString() : new Date().toISOString(),
            } as Notification;
        });

        // Sort the notifications manually in code.
        notifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

        return notifications;
    } catch (error) {
        console.error("Error fetching notifications:", error);
        return [];
    }
};

export const markNotificationsAsRead = async (userId: string): Promise<void> => {
    try {
        const q = query(notificationsCollection, where('userId', '==', userId), where('isRead', '==', false));
        const snapshot = await getDocs(q);

        if (snapshot.empty) return;

        const batch = writeBatch(firestore);
        snapshot.docs.forEach(doc => {
            batch.update(doc.ref, { isRead: true });
        });
        await batch.commit();
    } catch (error) {
        console.error("Error marking notifications as read:", error);
    }
};
