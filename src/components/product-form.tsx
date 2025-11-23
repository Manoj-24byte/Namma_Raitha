
'use client';

import React, { useEffect } from 'react';
import { useForm, useFormContext } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { VendorProduct } from '@/lib/types';
import { Loader2, Camera, XIcon, Upload } from 'lucide-react';
import { DialogFooter } from './ui/dialog';
import Image from 'next/image';
import { Textarea } from './ui/textarea';

const productSchema = z.object({
  productName: z.string().min(1, "Product name is required"),
  description: z.string().min(10, "Please provide a more detailed description."),
  category: z.enum(['Fertilizers', 'Pesticides', 'Tools', 'Seeds'], { required_error: 'Category is required' }),
  manufacturer: z.string().min(1, "Manufacturer is required"),
  cost: z.coerce.number().min(0, "Cost must be a positive number"),
  photoUrls: z.array(z.string()).min(1, "At least one photo is required.").max(5, "You can upload a maximum of 5 photos."),
  mfgDate: z.string().optional(),
  expiryDate: z.string().optional(),
}).superRefine((data, ctx) => {
    if (data.category !== 'Tools') {
        if (!data.mfgDate) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['mfgDate'],
                message: 'Manufacturing date is required for this category.',
            });
        }
        if (!data.expiryDate) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['expiryDate'],
                message: 'Expiry date is required for this category.',
            });
        }
    }
});


export type ProductFormData = z.infer<typeof productSchema>;

interface ProductFormProps {
  product?: VendorProduct | null;
  onSubmit: (values: ProductFormData) => Promise<void>;
  onCancel: () => void;
  onOpenCamera: () => void;
  photoUrls: string[];
  setPhotoUrls: (urls: string[]) => void;
}

export function ProductForm({ product, onSubmit, onCancel, onOpenCamera, photoUrls, setPhotoUrls }: ProductFormProps) {
  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      productName: product?.productName || '',
      description: product?.description || '',
      category: product?.category || 'Fertilizers',
      manufacturer: product?.manufacturer || '',
      cost: product?.cost || 0,
      photoUrls: product?.photoUrls || [],
      mfgDate: product?.mfgDate || '',
      expiryDate: product?.expiryDate || '',
    },
  });

  const { formState, setValue, watch, trigger } = form;
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue('photoUrls', photoUrls);
  }, [photoUrls, setValue]);


  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const remainingSlots = 5 - photoUrls.length;
    
    if (remainingSlots <= 0) {
        // Optionally, show a toast that max limit is reached
        return;
    }
    
    const filesToProcess = Array.from(files).slice(0, remainingSlots);

    filesToProcess.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
            if (typeof e.target?.result === 'string') {
                setPhotoUrls([...photoUrls, e.target.result]);
            }
        };
        reader.readAsDataURL(file);
    });

    // Reset file input
    if(fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  const removePhoto = (index: number) => {
    const newPhotos = photoUrls.filter((_, i) => i !== index);
    setPhotoUrls(newPhotos);
  }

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
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Product Description</FormLabel>
              <FormControl>
                <Textarea {...field} placeholder="Describe the product, its use cases, and benefits..." />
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
          name="photoUrls"
          render={({ field }) => (
             <FormItem>
              <FormLabel>Product Photos (up to 5)</FormLabel>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {photoUrls.map((url, index) => (
                    <div key={index} className="relative aspect-square border p-1 rounded-md">
                        <Image src={url} alt={`Product photo ${index+1}`} fill className="object-cover rounded-md" />
                        <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full z-10" onClick={() => removePhoto(index)}>
                            <XIcon className="h-4 w-4" />
                        </Button>
                    </div>
                ))}
              </div>
               <FormControl>
                  <div className='flex gap-2 pt-2'>
                    <Button type="button" variant="outline" className="w-full" onClick={() => fileInputRef.current?.click()} disabled={photoUrls.length >= 5}>
                        <Upload className="mr-2 h-4 w-4" />
                        Upload
                    </Button>
                    <Input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*" onChange={handleFileChange} />
                    <Button type="button" variant="outline" className="w-full" onClick={onOpenCamera} disabled={photoUrls.length >= 5}>
                        <Camera className="mr-2 h-4 w-4" />
                        Capture Live
                    </Button>
                  </div>
               </FormControl>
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
