
'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { VendorProduct } from '@/lib/types';
import { Loader2, Camera, XIcon } from 'lucide-react';
import { DialogFooter } from './ui/dialog';
import Image from 'next/image';

const productSchema = z.object({
  productName: z.string().min(1, "Product name is required"),
  category: z.enum(['Fertilizers', 'Pesticides', 'Tools', 'Seeds'], { required_error: 'Category is required' }),
  manufacturer: z.string().min(1, "Manufacturer is required"),
  cost: z.coerce.number().min(0, "Cost must be a positive number"),
  mfgDate: z.string().refine(val => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  expiryDate: z.string().refine(val => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  photoUrl: z.string().min(1, "A live photo is required."),
});

type ProductFormData = z.infer<typeof productSchema>;

interface ProductFormProps {
  product?: VendorProduct | null;
  onSubmit: (values: ProductFormData) => Promise<void>;
  onCancel: () => void;
  onOpenCamera: () => void;
}

export function ProductForm({ product, onSubmit, onCancel, onOpenCamera }: ProductFormProps) {
  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      productName: product?.productName || '',
      category: product?.category || 'Fertilizers',
      manufacturer: product?.manufacturer || '',
      cost: product?.cost || 0,
      mfgDate: product?.mfgDate ? new Date(product.mfgDate).toISOString().split('T')[0] : '',
      expiryDate: product?.expiryDate ? new Date(product.expiryDate).toISOString().split('T')[0] : '',
      photoUrl: product?.photoUrl || '',
    },
  });

  const { formState, setValue, watch } = form;
  const photoUrl = watch('photoUrl');

  useEffect(() => {
    const handlePhotoCaptured = (event: Event) => {
        const customEvent = event as CustomEvent<string>;
        setValue('photoUrl', customEvent.detail, { shouldValidate: true });
    };

    document.addEventListener('photo-captured', handlePhotoCaptured);
    return () => {
        document.removeEventListener('photo-captured', handlePhotoCaptured);
    };
  }, [setValue]);


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="productName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Product Name</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g., Nitrogen-Rich Urea" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="Fertilizers">Fertilizers</SelectItem>
                  <SelectItem value="Pesticides">Pesticides</SelectItem>
                  <SelectItem value="Tools">Tools</SelectItem>
                  <SelectItem value="Seeds">Seeds</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
         <FormField
          control={form.control}
          name="manufacturer"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Manufacturer</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g., CropMax Solutions" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
             <FormField
              control={form.control}
              name="cost"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cost (Rs)</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>
        <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="mfgDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Manufacturing Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="expiryDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Expiry Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>
        <FormField
          control={form.control}
          name="photoUrl"
          render={({ field }) => (
             <FormItem>
              <FormLabel>Product Photo</FormLabel>
               <FormControl>
                  <Button type="button" variant="outline" className="w-full" onClick={onOpenCamera}>
                    <Camera className="mr-2 h-4 w-4" />
                    Capture Live Photo
                </Button>
               </FormControl>
              {photoUrl && (
                <div className="relative h-24 w-24 border p-1 rounded-md">
                    <Image src={photoUrl} alt="Product preview" fill className="rounded-md object-cover" />
                     <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={() => setValue('photoUrl', '', { shouldValidate: true })}>
                        <XIcon className="h-4 w-4" />
                    </Button>
                </div>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onCancel} disabled={formState.isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={formState.isSubmitting}>
            {formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {product ? 'Save Changes' : 'Add Product'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

    