

import { collection, addDoc, getDocs, query, serverTimestamp, where, getDoc, doc, updateDoc, Timestamp } from 'firebase/firestore';
import { firestore } from './firebase';

// This type should reflect what's stored in the cart, not the VendorProduct.
export interface OrderItem {
    id: string; // This would be the productId from vendor_inventory
    name: string;
    price: number;
    image: string;
    quantity: number;
    sellerId: string;
    sellerName: string;
}

export type OrderStatus = 'Order Placed' | 'Processing' | 'Shipped' | 'Out for Delivery' | 'Delivered' | 'Cancelled';

export interface Order {
    orderId: string;
    userId: string; // The ID of the user who placed the order (the farmer)
    items: OrderItem[];
    totalAmount: number;
    createdAt: any;
    status: OrderStatus;
    sellerIds: string[]; // Denormalized for querying
    isRated?: boolean;
}

const ordersCollection = collection(firestore, 'orders');

export const createOrder = async (orderData: { userId: string, items: OrderItem[], totalAmount: number }): Promise<Order> => {
    
    // Correctly create a unique list of seller IDs for this order.
    const sellerIds = Array.from(new Set(orderData.items.map(item => item.sellerId)));

    const newOrderData = {
        userId: orderData.userId,
        totalAmount: orderData.totalAmount,
        items: orderData.items.map(item => ({
            id: item.id,
            name: item.name,
            price: item.price,
            image: item.image,
            quantity: item.quantity,
            sellerId: item.sellerId,
            sellerName: item.sellerName, // Ensure sellerName is explicitly included
        })),
        sellerIds, // This field is crucial for the seller query.
        createdAt: serverTimestamp(),
        status: 'Order Placed' as OrderStatus,
        isRated: false,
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
        createdAt: new Date(), 
    } as Order;
};

export const getUserOrders = async (userId: string): Promise<Order[]> => {
    const q = query(ordersCollection, where("userId", "==", userId));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
        return [];
    }

    const orders = snapshot.docs.map(doc => ({
        ...doc.data(),
        orderId: doc.id,
    })) as Order[];
    
    // Sort by date manually to avoid needing a composite index
    orders.sort((a, b) => b.createdAt.toDate().getTime() - a.createdAt.toDate().getTime());
    
    return orders;
};

export const getSellerOrders = async (sellerId: string): Promise<Order[]> => {
    const q = query(ordersCollection, where("sellerIds", "array-contains", sellerId));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
        return [];
    }

    // Process the orders to return a view specific to the seller.
    const sellerSpecificOrders: Order[] = snapshot.docs.map(doc => {
        const fullOrder = { ...doc.data(), orderId: doc.id } as Order;
        
        // Filter items to only include those belonging to the current seller
        const sellerItems = fullOrder.items.filter(item => item.sellerId === sellerId);
        
        // Recalculate the total amount based on only the seller's items
        const sellerTotalAmount = sellerItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

        return {
            ...fullOrder,
            items: sellerItems,
            totalAmount: sellerTotalAmount,
        };
    }).filter(order => order.items.length > 0); // Ensure the order has items for this seller
    
    // Sort by date manually to avoid needing a composite index
    sellerSpecificOrders.sort((a, b) => b.createdAt.toDate().getTime() - a.createdAt.toDate().getTime());

    return sellerSpecificOrders;
};


export const cancelOrder = async (orderId: string, userId: string): Promise<Order> => {
    const orderRef = doc(ordersCollection, orderId);
    const orderSnap = await getDoc(orderRef);

    if (!orderSnap.exists()) {
        throw new Error("Order not found.");
    }

    const orderData = orderSnap.data() as Order;

    if (orderData.userId !== userId) {
        throw new Error("You do not have permission to cancel this order.");
    }
    
    if (orderData.status !== 'Order Placed') {
        throw new Error("This order can no longer be cancelled.");
    }

    const twentyFourHours = 24 * 60 * 60 * 1000;
    const orderTimestamp = (orderData.createdAt as Timestamp).toMillis();

    if (Date.now() - orderTimestamp > twentyFourHours) {
        throw new Error("Orders can only be cancelled within 24 hours of placement.");
    }

    await updateDoc(orderRef, { status: 'Cancelled' });
    
    const updatedDoc = await getDoc(orderRef);
    return { ...updatedDoc.data(), orderId: updatedDoc.id } as Order;
}

export const updateOrderStatus = async (orderId: string, status: OrderStatus): Promise<Order> => {
    const orderRef = doc(ordersCollection, orderId);
    const orderSnap = await getDoc(orderRef);

    if (!orderSnap.exists()) {
        throw new Error("Order not found.");
    }

    await updateDoc(orderRef, { status });
    
    const updatedDoc = await getDoc(orderRef);
    return { ...updatedDoc.data(), orderId: updatedDoc.id } as Order;
}
