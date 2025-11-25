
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
        
        const sellerItems = fullOrder.items.filter(item => item.sellerId === sellerId);
        
        const sellerTotalAmount = sellerItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

        return {
            ...fullOrder,
            items: sellerItems,
            totalAmount: sellerTotalAmount,
        };
    }).filter(order => order.items.length > 0);
    
    // Sort by date manually to avoid needing a composite index
    sellerSpecificOrders.sort((a, b) => b.createdAt.toDate().getTime() - a.createdAt.toDate().getTime());

    return sellerSpecificOrders;
}
