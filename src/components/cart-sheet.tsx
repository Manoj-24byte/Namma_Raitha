
'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter } from '@/components/ui/sheet';
import { useToast } from '@/hooks/use-toast';
import { Separator } from './ui/separator';
import { ScrollArea } from './ui/scroll-area';
import { Loader2, Plus, Minus, Trash2 } from 'lucide-react';
import { useLanguage } from '@/context/language-context';


export type CartItem = {
    id: string;
    name: string;
    price: number;
    image: string;
    quantity: number;
};

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, 'quantity'>) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  setOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartSheet');
    }
    return context;
};

const formatCurrency = (amount: number) => {
    return `Rs ${new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;
}

export function CartSheet({ children }: { children: React.ReactNode }) {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [open, setOpen] = useState(false);
    const [isProcessingPayment, setIsProcessingPayment] = useState(false);
    const { toast } = useToast();
    const { getUiText } = useLanguage();
    const T = getUiText();

    const addToCart = (newItem: Omit<CartItem, 'quantity'>) => {
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.id === newItem.id);
            if (existingItem) {
                return prevCart.map(item =>
                    item.id === newItem.id ? { ...item, quantity: item.quantity + 1 } : item
                );
            }
            return [...prevCart, { ...newItem, quantity: 1 }];
        });
    };

    const removeFromCart = (id: string) => {
        setCart(prevCart => prevCart.filter(item => item.id !== id));
    };

    const updateQuantity = (id: string, quantity: number) => {
        if (quantity <= 0) {
            removeFromCart(id);
        } else {
            setCart(prevCart =>
                prevCart.map(item => (item.id === id ? { ...item, quantity } : item))
            );
        }
    };
    
    const clearCart = () => {
        setCart([]);
    }

    const total = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const itemCount = cart.reduce((total, item) => total + item.quantity, 0);

    const handleConfirmPayment = () => {
        setIsProcessingPayment(true);
        setTimeout(() => {
            setIsProcessingPayment(false);
            setOpen(false);
            toast({
                title: T.cart.orderPlaced,
                description: T.cart.orderPlacedDesc(itemCount, formatCurrency(total)),
            });
            clearCart();
        }, 2000);
    }
    

    const contextValue = {
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        setOpen,
    };

    return (
        <CartContext.Provider value={contextValue}>
            <Sheet open={open} onOpenChange={setOpen}>
                {children}
                <SheetContent className="flex flex-col">
                    <SheetHeader>
                        <SheetTitle>{T.cart.title} ({itemCount})</SheetTitle>
                    </SheetHeader>
                    {cart.length > 0 ? (
                        <>
                        <ScrollArea className="flex-1 -mx-6">
                            <div className="px-6 space-y-4">
                            {cart.map(item => (
                                <div key={item.id} className="flex items-center gap-4">
                                    <Image src={item.image} alt={item.name} width={64} height={64} className="rounded-md object-cover" />
                                    <div className="flex-1">
                                        <p className="font-semibold">{item.name}</p>
                                        <p className="text-sm text-muted-foreground">{formatCurrency(item.price)}</p>
                                        <div className="flex items-center gap-2 mt-2">
                                            <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => updateQuantity(item.id, item.quantity - 1)}><Minus className="h-3 w-3"/></Button>
                                            <span>{item.quantity}</span>
                                            <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => updateQuantity(item.id, item.quantity + 1)}><Plus className="h-3 w-3"/></Button>
                                        </div>
                                    </div>
                                    <Button variant="ghost" size="icon" className="text-destructive" onClick={() => removeFromCart(item.id)}><Trash2 className="h-4 w-4"/></Button>
                                </div>
                            ))}
                            </div>
                        </ScrollArea>
                        <SheetFooter className="mt-auto border-t pt-6">
                            <div className="w-full space-y-4">
                                <div className="flex justify-between font-bold text-lg">
                                    <span>{T.cart.total}</span>
                                    <span>{formatCurrency(total)}</span>
                                </div>
                                <Button className="w-full" size="lg" style={{backgroundColor: 'var(--accent)', color: 'var(--accent-foreground)'}} onClick={handleConfirmPayment} disabled={isProcessingPayment}>
                                    {isProcessingPayment ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : T.cart.checkout}
                                </Button>
                            </div>
                        </SheetFooter>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center">
                            <p className="text-lg font-semibold">{T.cart.emptyTitle}</p>
                            <p className="text-muted-foreground">{T.cart.emptyDesc}</p>
                        </div>
                    )}
                </SheetContent>
            </Sheet>
        </CartContext.Provider>
    );
}
