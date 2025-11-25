
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp, where } from 'firebase/firestore';
import { firestore } from './firebase';
import type { CartItem } from '@/components/cart-sheet';
import { v4 as uuidv4 } from 'uuid';


export type OrderStatus = 'Order Placed' | 'Processing' | 'Shipped' | 'Out for Delivery' | 'Delivered';

export interface OrderStatusUpdate {
    status: OrderStatus;
    timestamp: any;
    notes?: string;
}

export interface Order {
    orderId: string;
    userId: string;
    items: CartItem[];
    totalAmount: number;
    createdAt: any;
    statusHistory: OrderStatusUpdate[];
}

const ordersCollection = collection(firestore, 'orders');

export const createOrder = async (orderData: { userId: string, items: CartItem[], totalAmount: number }): Promise<Order> => {
    
    const initialStatus: OrderStatusUpdate = {
        status: 'Order Placed',
        timestamp: new Date() // Use client-side timestamp for initial creation in an array
    };
    
    const newOrderData = {
        ...orderData,
        createdAt: serverTimestamp(), // This is okay as it's not in an array
        statusHistory: [initialStatus]
    }
    
    // We are using `addDoc` so Firestore generates the ID.
    const docRef = await addDoc(ordersCollection, newOrderData);
    
    // Since we need to return the full order object including the ID,
    // we return a constructed object. The `orderId` is the document ID.
    return {
        ...newOrderData,
        orderId: docRef.id,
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
