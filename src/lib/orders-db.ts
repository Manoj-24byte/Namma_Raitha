
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp, where, getDoc } from 'firebase/firestore';
import { firestore } from './firebase';
import type { CartItem } from '@/components/cart-sheet';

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
    
    // Firestore requires array-contains queries to work on an array of primitive values.
    // To allow sellers to query for their orders, we create a parallel array of just their IDs.
    const sellerIds = Array.from(new Set(orderData.items.map(item => item.sellerId)));

    const newOrderData = {
        ...orderData,
        sellerIds, // Add the new field
        createdAt: serverTimestamp(),
        status: 'Order Placed' as OrderStatus,
    };
    
    const docRef = await addDoc(ordersCollection, newOrderData);
    const createdDoc = await getDoc(docRef);
    const createdData = createdDoc.data();

    if (!createdData) {
        throw new Error("Failed to retrieve created order.");
    }
    
    return {
        orderId: docRef.id,
        ...createdData,
        createdAt: new Date(), // Return a client-side date for immediate use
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
};

export const getSellerOrders = async (sellerId: string): Promise<Order[]> => {
    // This query is now possible due to the denormalized `sellerIds` field and correct security rules.
    const q = query(ordersCollection, where("sellerIds", "array-contains", sellerId), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
        return [];
    }

    // The query returns all orders the seller is a part of. The client will filter to show only the seller's items.
    return snapshot.docs.map(doc => ({
        ...doc.data(),
        orderId: doc.id,
    })) as Order[];
}
