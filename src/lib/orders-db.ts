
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
    
    const newOrderData = {
        ...orderData,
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
    // Firestore doesn't support array-contains for a field within an array of objects.
    // We must fetch all orders and filter on the server side.
    // This is not efficient for very large datasets, but is the standard workaround.
    // For a production app, a denormalized data structure would be better (e.g., a subcollection for sellers on each order).
    const q = query(ordersCollection, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
        return [];
    }
    
    const allOrders = snapshot.docs.map(doc => ({ ...doc.data(), orderId: doc.id })) as Order[];

    const sellerOrders = allOrders
        .map(order => {
            const sellerItems = order.items.filter(item => item.sellerId === sellerId);
            if (sellerItems.length > 0) {
                // Return the full order, but we will filter on the client
                return order;
            }
            return null;
        })
        .filter(Boolean) as Order[];

    return sellerOrders;
}
