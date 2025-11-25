
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp, where, getDoc } from 'firebase/firestore';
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

export type OrderStatus = 'Order Placed' | 'Processing' | 'Shipped' | 'Out for Delivery' | 'Delivered';

export interface Order {
    orderId: string;
    userId: string; // The ID of the user who placed the order (the farmer)
    items: OrderItem[];
    totalAmount: number;
    createdAt: any;
    status: OrderStatus;
    sellerIds: string[]; // Denormalized for querying
}

const ordersCollection = collection(firestore, 'orders');

export const createOrder = async (orderData: { userId: string, items: OrderItem[], totalAmount: number }): Promise<Order> => {
    
    // Correctly create a unique list of seller IDs for this order.
    const sellerIds = Array.from(new Set(orderData.items.map(item => item.sellerId)));

    const newOrderData = {
        ...orderData,
        sellerIds, // This field is crucial for the seller query.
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
        createdAt: new Date(), 
    } as Order;
};

export const getUserOrders = async (userId: string): Promise<Order[]> => {
    // Simple, direct query for a farmer's orders.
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
    // Correctly query for all orders that include the seller's ID.
    const q = query(ordersCollection, where("sellerIds", "array-contains", sellerId), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
        return [];
    }

    // Process the orders to return a view specific to the seller.
    const sellerSpecificOrders: Order[] = snapshot.docs.map(doc => {
        const fullOrder = { ...doc.data(), orderId: doc.id } as Order;
        
        // Filter only the items belonging to the current seller.
        const sellerItems = fullOrder.items.filter(item => item.sellerId === sellerId);
        
        // Recalculate the total amount for only the seller's items.
        const sellerTotalAmount = sellerItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

        // Return a modified Order object.
        return {
            ...fullOrder,
            items: sellerItems,
            totalAmount: sellerTotalAmount,
        };
    }).filter(order => order.items.length > 0); // Ensure we don't return orders where the seller has no items.
    
    return sellerSpecificOrders;
}
