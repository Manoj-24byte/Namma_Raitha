'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ShoppingCart, Plus, Minus } from 'lucide-react';

const fertilizers = [
  {
    name: 'Nitrogen-Rich Urea',
    description: 'Promotes leafy growth, ideal for vegetables and lawns. 46-0-0 NPK ratio.',
    price: 22.50,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'fertilizer bag'
  },
  {
    name: 'Phosphorus Boost (DAP)',
    description: 'Essential for root development and flowering. Diammonium Phosphate.',
    price: 35.00,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'fertilizer pellets'
  },
  {
    name: 'Potassium Sulphate (SOP)',
    description: 'Improves overall plant health, fruit quality, and stress resistance.',
    price: 45.75,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'white powder'
  },
  {
    name: 'Balanced All-Purpose 10-10-10',
    description: 'A versatile fertilizer for gardens, flowers, and trees.',
    price: 19.99,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'garden fertilizer'
  },
  {
    name: 'Organic Compost Blend',
    description: 'Enriches soil with essential organic matter and micronutrients.',
    price: 25.00,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'rich soil'
  },
  {
    name: 'Micronutrient Mix',
    description: 'Contains Iron, Zinc, and Manganese to correct deficiencies.',
    price: 18.50,
    image: 'https://placehold.co/600x400.png',
    dataAiHint: 'gardening tools'
  }
];

type CartItem = {
  name: string;
  quantity: number;
  price: number;
};

export function FertilizerOrderSystem() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const { toast } = useToast();

  const addToCart = (productName: string, price: number) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.name === productName);
      if (existingItem) {
        return prevCart.map(item =>
          item.name === productName ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevCart, { name: productName, quantity: 1, price }];
    });
     toast({
      title: "Added to Cart",
      description: `${productName} has been added to your cart.`,
    });
  };
  
  const updateQuantity = (productName: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      setCart(prevCart => prevCart.filter(item => item.name !== productName));
    } else {
      setCart(prevCart =>
        prevCart.map(item =>
          item.name === productName ? { ...item, quantity: newQuantity } : item
        )
      );
    }
  };

  const getTotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0).toFixed(2);
  };
  
  const handlePlaceOrder = () => {
    if (cart.length === 0) {
         toast({
            variant: "destructive",
            title: "Empty Cart",
            description: "Please add items to your cart before placing an order.",
        });
        return;
    }
    toast({
        title: "Order Placed!",
        description: `Your order for ${cart.length} item(s) has been successfully placed. Total: $${getTotal()}`,
    });
    setCart([]);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2">
            <Card>
                <CardHeader>
                    <CardTitle>Fertilizer Marketplace</CardTitle>
                    <CardDescription>Browse our selection of high-quality fertilizers and place your order.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {fertilizers.map((fertilizer) => (
                        <Card key={fertilizer.name} className="flex flex-col">
                            <CardHeader className="p-0">
                                <div className="relative w-full h-48">
                                    <Image src={fertilizer.image} alt={fertilizer.name} layout="fill" objectFit="cover" className="rounded-t-lg" data-ai-hint={fertilizer.dataAiHint} />
                                </div>
                                <div className="p-4">
                                     <CardTitle className="text-lg">{fertilizer.name}</CardTitle>
                                </div>
                            </CardHeader>
                            <CardContent className="flex-grow p-4 pt-0">
                                <p className="text-sm text-muted-foreground">{fertilizer.description}</p>
                            </CardContent>
                            <CardFooter className="p-4 pt-0 flex justify-between items-center">
                                <p className="text-xl font-bold text-primary">${fertilizer.price.toFixed(2)}</p>
                                <Button onClick={() => addToCart(fertilizer.name, fertilizer.price)}>
                                    <ShoppingCart className="mr-2 h-4 w-4"/>
                                    Add to Cart
                                </Button>
                            </CardFooter>
                        </Card>
                    ))}
                </CardContent>
            </Card>
        </div>
        <div className="lg:col-span-1 sticky top-24">
            <Card>
                <CardHeader>
                    <CardTitle>Your Order</CardTitle>
                    <CardDescription>Review items and place your order.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {cart.length === 0 ? (
                        <p className="text-muted-foreground text-center py-8">Your cart is empty.</p>
                    ) : (
                        <div className="space-y-2">
                            {cart.map(item => (
                                <div key={item.name} className="flex justify-between items-center">
                                    <div>
                                        <p className="font-semibold">{item.name}</p>
                                        <p className="text-sm text-muted-foreground">${item.price.toFixed(2)}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => updateQuantity(item.name, item.quantity - 1)}><Minus className="h-3 w-3"/></Button>
                                        <span>{item.quantity}</span>
                                        <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => updateQuantity(item.name, item.quantity + 1)}><Plus className="h-3 w-3"/></Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
                <CardFooter className="flex flex-col gap-4">
                    <div className="w-full flex justify-between font-bold text-lg">
                        <span>Total</span>
                        <span>${getTotal()}</span>
                    </div>
                    <Button className="w-full" size="lg" style={{backgroundColor: 'var(--accent)', color: 'var(--accent-foreground)'}} onClick={handlePlaceOrder}>
                        Place Order
                    </Button>
                </CardFooter>
            </Card>
        </div>
    </div>
  );
}
