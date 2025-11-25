'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2 } from 'lucide-react';

export const farmerRegisterSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  aadhaarNumber: z.string().length(12, "Aadhaar must be 12 digits."),
  phoneNumber: z.string().min(10, "A valid phone number is required.").refine(val => val.length > 0 && /^\d{10}$/.test(val), { message: "Phone number must be 10 digits." }),
  address: z.string().min(3, "Address is required."),
  city: z.string().min(2, "City is required."),
  state: z.string().min(2, "State is required."),
  pincode: z.string().length(6, "Pincode must be 6 digits."),
  landSizeAcres: z.coerce.number().min(0.1, "Land size must be positive."),
});

export type FarmerRegisterData = z.infer<typeof farmerRegisterSchema>;

interface FarmerRegisterFormProps {
    onSubmit: (data: FarmerRegisterData) => void;
    isSubmitting: boolean;
    T: any;
}

export const FarmerRegisterForm = ({ onSubmit, isSubmitting, T }: FarmerRegisterFormProps) => {
  const form = useForm<FarmerRegisterData>({
    resolver: zodResolver(farmerRegisterSchema),
    defaultValues: {
      name: '',
      aadhaarNumber: '',
      phoneNumber: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      landSizeAcres: '' as any,
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{T.fullName}</FormLabel>
              <FormControl>
                <Input {...field} placeholder="" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="aadhaarNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{T.aadhaar}</FormLabel>
              <FormControl>
                <Input
                  type="text"
                  inputMode="numeric"
                  maxLength={12}
                  {...field}
                  placeholder=""
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="phoneNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{T.phone}</FormLabel>
              <FormControl>
                <Input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  {...field}
                  placeholder=""
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{T.address}</FormLabel>
              <FormControl>
                <Input {...field} placeholder="" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="city"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{T.city}</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="state"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{T.state}</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="pincode"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{T.pincode}</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    {...field}
                    placeholder=""
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="landSizeAcres"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{T.landSize}</FormLabel>
                <FormControl>
                  <Input type="number" step="0.1" {...field} placeholder="" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : T.register}
        </Button>
      </form>
    </Form>
  );
};
