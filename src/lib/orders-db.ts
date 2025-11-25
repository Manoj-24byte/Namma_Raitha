
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp, where, getDoc } from 'firebase/firestore';
import { firestore } from './firebase';
import type { CartItem } from '@/components/cart-sheet';
import { v4 as uuidv4 } from 'uuid';


export type OrderStatus = 'Order Placed' | 'Processing' | 'Shipped' | 'Out for Delivery' | 'Delivered';

export interface Order {
    orderId: string;
    userId: string;
    items: CartItem[];
    totalAmount: number;
    createdAt: any;
    status: OrderStatus;
}

const ordersCollection = collection(firestore, 'orders');

export const createOrder = async (orderData: { userId: string, items: CartItem[], totalAmount: number }): Promise<Order> => {
    
    const newOrderData = {
        ...orderData,
        createdAt: serverTimestamp(),
        status: 'Order Placed' as OrderStatus,
    }
    
    const docRef = await addDoc(ordersCollection, newOrderData);

    const createdDoc = await getDoc(docRef);
    const createdData = createdDoc.data();

    if (!createdData) {
        throw new Error("Failed to retrieve created order.");
    }
    
    // Return a complete Order object, matching what the client expects
    return {
        orderId: docRef.id,
        userId: createdData.userId,
        items: createdData.items,
        totalAmount: createdData.totalAmount,
        status: createdData.status,
        // The server timestamp isn't available on the client immediately,
        // so we use a client-side date for the optimistic response.
        createdAt: new Date(), 
    } as Order;
};


export const getUserOrders = async (userId: string): Promise<Order[]> => {
    const q = query(ordersCollection, where("userId", "==", userId), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
        return [];
    }

    return snapshot.docs.map(doc => ({
        ...doc.data(),
        orderId: doc.id,
    })) as Order[];
}
