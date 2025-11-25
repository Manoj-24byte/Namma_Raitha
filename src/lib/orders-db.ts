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
    
    // Create an array of unique seller IDs from the items in the cart.
    // This is crucial for allowing sellers to query for their orders.
    const sellerIds = Array.from(new Set(orderData.items.map(item => item.sellerId)));

    const newOrderData = {
        ...orderData,
        sellerIds, // Store the array of seller IDs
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
    // This efficient query works because the security rules now allow it.
    const q = query(ordersCollection, where("sellerIds", "array-contains", sellerId), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
        return [];
    }

    // The query returns all orders the seller is a part of.
    // Now, we create a new list of "orders" where each order only contains the items for THIS seller.
    const sellerSpecificOrders: Order[] = snapshot.docs.map(doc => {
        const fullOrder = { ...doc.data(), orderId: doc.id } as Order;
        const sellerItems = fullOrder.items.filter(item => item.sellerId === sellerId);
        
        // Recalculate the total for just this seller's items in the order
        const sellerTotalAmount = sellerItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

        return {
            ...fullOrder,
            items: sellerItems, // The crucial change: only include the seller's items
            totalAmount: sellerTotalAmount, // Show the subtotal for the seller
        };
    }).filter(order => order.items.length > 0); // Ensure we don't show orders where the seller had no items
    
    return sellerSpecificOrders;
}
