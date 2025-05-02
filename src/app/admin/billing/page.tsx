// @ts-nocheck
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { Save, FileText, Activity, ArrowLeft, Loader2, PlusCircle, Trash2, Settings } from 'lucide-react';
import Link from 'next/link';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { format, parseISO, isValid } from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarIcon } from 'lucide-react';
import type { HousingComplex, Building } from '@/types/meter'; // Keep for potential dropdown data shape if needed
import type { BillItemConfigDto, CreateBillItemConfigDto, UpdateBillItemConfigDto } from '@/types/dto'; // Import DTOs
import { api } from '@/lib/api'; // Import API client
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { ComplexLookupDto } from '@/types/dto/lookup';

// --- Data Fetching (React Query) ---

const fetchBillItemConfigs = async (): Promise<BillItemConfigDto[]> => {
    log.info("Fetching billing configurations...");
    const { data } = await api.get<BillItemConfigDto[]>('/billing-config');
    log.info(`Fetched ${data.length} configurations.`);
    return data;
};

const fetchComplexesLookup = async (): Promise<ComplexLookupDto[]> => {
    log.info("Fetching complexes lookup...");
    const { data } = await api.get<ComplexLookupDto[]>('/lookup/complexes');
     log.info(`Fetched ${data.length} complexes.`);
    return data;
};

// Assuming backend provides these, otherwise define here
const buildingTypes = ['Flats', 'Bungalow', 'Duplex', 'Villa'];
const calculationBasisOptions = ['AREA', 'FIXED_AMOUNT', 'USAGE', 'OTHER']; // Match enum casing from backend
const rateUnitOptions = ['sq.ft.', 'fixed', 'kWh', 'other']; // Ensure alignment with backend

// --- Mutations (React Query) ---

const createBillItemConfig = async (configData: CreateBillItemConfigDto): Promise<BillItemConfigDto> => {
    log.info("Creating new billing config:", configData);
    const { data } = await api.post<BillItemConfigDto>('/billing-config', configData);
     log.info("Config created:", data);
    return data;
};

const updateBillItemConfig = async (configData: UpdateBillItemConfigDto): Promise<BillItemConfigDto> => {
    log.info(`Updating billing config ${configData.id}:`, configData);
    const { data } = await api.put<BillItemConfigDto>(`/billing-config/${configData.id}`, configData);
    log.info("Config updated:", data);
    return data;
};

const deleteBillItemConfig = async (configId: string): Promise<void> => {
    log.info(`Deleting billing config: ${configId}`);
    await api.delete(`/billing-config/${configId}`);
    log.info(`Config ${configId} deleted.`);
};

// --- Zod Schema for Form ---
const billItemConfigFormSchema = z.object({
    id: z.string().optional(), // Optional for new items
    description: z.string().min(3, { message: "Description must be at least 3 characters." }),
    housingComplexId: z.string().nullable().optional(), // Allow null or undefined
    buildingType: z.string().nullable().optional(),
    rate: z.coerce.number().positive({ message: "Rate must be positive." }), // Coerce string input to number
    rateUnit: z.string().min(1, { message: "Rate unit is required." }),
    calculationBasis: z.enum(['AREA', 'FIXED_AMOUNT', 'USAGE', 'OTHER']), // Use enum based on backend
    isTaxable: z.boolean().default(true),
    validFrom: z.date({ required_error: "Valid From date is required." }),
    validUntil: z.date().nullable().optional(),
    displayOrder: z.coerce.number().int().default(0),
    sacCode: z.string().nullable().optional(),
}).refine(data => !data.validUntil || data.validUntil >= data.validFrom, {
    message: "Valid Until date cannot be before Valid From date.",
    path: ["validUntil"],
});

// Schema for the overall form managing multiple configs
const billingConfigFormSchema = z.object({
  configs: z.array(billItemConfigFormSchema)
});

type BillingConfigFormValues = z.infer<typeof billingConfigFormSchema>;


export default function AdminBillingConfigPage() {
  const queryClient = useQueryClient();

  // Fetch data using React Query
  const { data: configs = [], isLoading: isLoadingConfigs, error: configsError } = useQuery<BillItemConfigDto[]>({
    queryKey: ['billItemConfigs'],
    queryFn: fetchBillItemConfigs,
  });

  const { data: complexes = [], isLoading: isLoadingComplexes } = useQuery<ComplexLookupDto[]>({
     queryKey: ['complexesLookup'],
     queryFn: fetchComplexesLookup,
     staleTime: Infinity, // Complexes don't change often
   });

  const form = useForm<BillingConfigFormValues>({
    resolver: zodResolver(billingConfigFormSchema),
    defaultValues: {
        configs: []
    }
  });

  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: "configs",
  });

  // Populate form when data loads
  useEffect(() => {
    if (configs) {
      const formattedConfigs = configs.map(cfg => ({
          ...cfg,
          rate: parseFloat(cfg.rate ?? '0'), // Ensure rate is number for form
          displayOrder: cfg.displayOrder ?? 0,
          validFrom: parseISO(cfg.validFrom), // Convert date strings to Date objects
          validUntil: cfg.validUntil ? parseISO(cfg.validUntil) : null,
      }));
      form.reset({ configs: formattedConfigs });
    }
  }, [configs, form]);

  // --- Mutations ---
  const createMutation = useMutation({
    mutationFn: createBillItemConfig,
    onSuccess: () => {
      toast({ title: 'Configuration Item Created' });
      queryClient.invalidateQueries({ queryKey: ['billItemConfigs'] });
    },
    onError: (error: any) => {
       toast({ title: 'Error Creating Item', description: error.response?.data?.message || error.message, variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
      mutationFn: updateBillItemConfig,
      onSuccess: () => {
          toast({ title: 'Configuration Item Updated' });
          queryClient.invalidateQueries({ queryKey: ['billItemConfigs'] });
      },
      onError: (error: any) => {
          toast({ title: 'Error Updating Item', description: error.response?.data?.message || error.message, variant: 'destructive' });
      },
  });

  const deleteMutation = useMutation({
      mutationFn: deleteBillItemConfig,
      onSuccess: (_, configIdToDelete) => { // Receive deleted ID if needed
          toast({ title: 'Configuration Item Deleted' });
          // Optimistic update could be done here, but invalidation is safer
          queryClient.invalidateQueries({ queryKey: ['billItemConfigs'] });
      },
      onError: (error: any, configIdToDelete) => {
          toast({ title: 'Error Deleting Item', description: `Could not delete config ${configIdToDelete}. ${error.response?.data?.message || error.message}`, variant: 'destructive' });
      },
  });

  // Handle adding a new default config item
  const handleAddConfig = () => {
    append({
        description: '',
        housingComplexId: null,
        buildingType: null,
        rate: 0,
        rateUnit: 'sq.ft.',
        calculationBasis: 'AREA', // Default to enum value
        isTaxable: true,
        validFrom: new Date(),
        validUntil: null,
        displayOrder: (fields.length + 1) * 10,
        sacCode: null,
    });
  };

  // Handle saving all configurations
  const onSubmit = async (values: BillingConfigFormValues) => {
    log.info("Submitting values:", values);
    // Use Promise.allSettled to handle individual successes/failures
    const results = await Promise.allSettled(
       values.configs.map(configData => {
           // Convert Date objects back to ISO strings (YYYY-MM-DD) for saving
           const configToSave: CreateBillItemConfigDto | UpdateBillItemConfigDto = {
               ...configData,
               rate: configData.rate.toString(), // Convert rate back to string for BigDecimal backend
               validFrom: format(configData.validFrom, 'yyyy-MM-dd'),
               validUntil: configData.validUntil ? format(configData.validUntil, 'yyyy-MM-dd') : null,
           };

           if (configData.id) {
               // Update existing config
               return updateMutation.mutateAsync(configToSave as UpdateBillItemConfigDto);
           } else {
               // Create new config
               return createMutation.mutateAsync(configToSave as CreateBillItemConfigDto);
           }
       })
    );

    // Process results (check for rejections)
     const errors = results.filter(r => r.status === 'rejected');
     if (errors.length > 0) {
         console.error("Errors saving configs:", errors);
         toast({ title: `Error Saving ${errors.length} Configuration(s)`, description: "Some items failed to save. Check console for details.", variant: 'destructive' });
     } else {
         toast({ title: 'All Configurations Saved Successfully' });
     }
     // Invalidation happens within individual mutation onSuccess handlers
  };

   // Handle deleting a configuration item
   const handleDeleteConfig = async (index: number) => {
       const configToDelete = form.getValues(`configs.${index}`);
       if (configToDelete.id) {
          // Optimistically remove from UI? Or wait for success? Waiting is safer.
          // remove(index); // Remove from form immediately
          deleteMutation.mutate(configToDelete.id, {
             // Optional: onSuccess/onError specific to this call
          });
       } else {
           // If it's a new item not yet saved, just remove from form
           remove(index);
           toast({ title: "Unsaved Item Removed" });
       }
   };

  // --- Render Logic ---
  if (isLoadingConfigs || isLoadingComplexes) { // Check loading state for both queries
     return (
       <div className="space-y-6">
         <h1 className="text-3xl font-bold">Billing Configuration</h1>
         <Card>
           <CardHeader>
             <CardTitle>Loading Configurations...</CardTitle>
           </CardHeader>
           <CardContent>
             <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
           </CardContent>
         </Card>
       </div>
     );
   }

    if (configsError) {
        return (
            <div className="space-y-6">
                <h1 className="text-3xl font-bold">Billing Configuration</h1>
                <Card className="border-destructive">
                    <CardHeader><CardTitle className="text-destructive">Error Loading Configurations</CardTitle></CardHeader>
                    <CardContent><p>Could not load configurations. Please try again later.</p></CardContent>
                </Card>
            </div>
        );
    }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
         <h1 className="text-3xl font-bold">Manage Bill Items</h1>
          <Button variant="outline" asChild>
                <Link href="/admin/dashboard">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
                </Link>
          </Button>
      </div>
        <CardDescription>Define chargeable items, their rates, applicability, and validity periods.</CardDescription>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">

           {fields.map((field, index) => (
             <Card key={field.id} className="relative border-l-4 border-primary/50">
                <CardHeader className="pb-2">
                   <CardTitle className="text-lg">Item #{index + 1}: {form.watch(`configs.${index}.description`) || "New Item"}</CardTitle>
                   <Button
                     type="button"
                     variant="ghost"
                     size="icon"
                     className="absolute top-2 right-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                     onClick={() => handleDeleteConfig(index)}
                     aria-label="Delete item"
                     disabled={deleteMutation.isPending && deleteMutation.variables === field.id} // Disable while deleting this specific item
                   >
                     {deleteMutation.isPending && deleteMutation.variables === field.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                     ) : (
                        <Trash2 className="h-4 w-4" />
                     )}
                   </Button>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                   <input type="hidden" {...form.register(`configs.${index}.id`)} />

                   <FormField
                        control={form.control}
                        name={`configs.${index}.description`}
                        render={({ field }) => (
                        <FormItem className="col-span-1 md:col-span-2 lg:col-span-3">
                            <FormLabel>Description</FormLabel>
                            <FormControl><Input placeholder="e.g., Fixed Maintenance, Capital Fund" {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name={`configs.${index}.housingComplexId`}
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Applicable Complex (Optional)</FormLabel>
                            <Select onValueChange={(value) => field.onChange(value === 'ALL' ? null : value)} value={field.value || 'ALL'}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select Complex..." /></SelectTrigger></FormControl>
                            <SelectContent>
                                <SelectItem value="ALL">All Complexes (Global)</SelectItem>
                                {complexes.map(complex => (
                                <SelectItem key={complex.id} value={complex.id}>{complex.name}</SelectItem>
                                ))}
                            </SelectContent>
                            </Select>
                            <FormDescription>Leave as 'All' to apply globally or select a specific complex.</FormDescription>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name={`configs.${index}.buildingType`}
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Applicable Building Type (Optional)</FormLabel>
                             <Select onValueChange={(value) => field.onChange(value === 'ALL' ? null : value)} value={field.value || 'ALL'}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select Building Type..." /></SelectTrigger></FormControl>
                            <SelectContent>
                                 <SelectItem value="ALL">All Building Types</SelectItem>
                                {buildingTypes.map(type => (
                                <SelectItem key={type} value={type}>{type}</SelectItem>
                                ))}
                            </SelectContent>
                            </Select>
                            <FormDescription>Apply only to specific building types within the selected complex (or globally).</FormDescription>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name={`configs.${index}.rate`}
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Rate</FormLabel>
                            <FormControl><Input type="number" step="0.0001" placeholder="e.g., 2.11" {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name={`configs.${index}.rateUnit`}
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Rate Unit</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select Unit..." /></SelectTrigger></FormControl>
                            <SelectContent>
                                {rateUnitOptions.map(unit => (<SelectItem key={unit} value={unit}>{unit}</SelectItem>))}
                            </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name={`configs.${index}.calculationBasis`}
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Calculation Basis</FormLabel>
                             <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select Basis..." /></SelectTrigger></FormControl>
                            <SelectContent>
                                {calculationBasisOptions.map(basis => (<SelectItem key={basis} value={basis}>{basis}</SelectItem>))}
                            </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name={`configs.${index}.isTaxable`}
                        render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 mt-6">
                            <div className="space-y-0.5">
                            <FormLabel>Is Taxable?</FormLabel>
                            <FormDescription>Does GST apply to this item?</FormDescription>
                            </div>
                            <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        </FormItem>
                        )}
                    />

                     <FormField
                       control={form.control}
                       name={`configs.${index}.validFrom`}
                       render={({ field }) => (
                         <FormItem className="flex flex-col">
                           <FormLabel>Valid From</FormLabel>
                           <Popover>
                             <PopoverTrigger asChild>
                               <FormControl>
                                 <Button
                                   variant={"outline"}
                                   className={cn(
                                     "pl-3 text-left font-normal",
                                     !field.value && "text-muted-foreground"
                                   )}
                                 >
                                   {field.value && isValid(field.value) ? format(field.value, "PPP") : <span>Pick a date</span>}
                                   <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                 </Button>
                               </FormControl>
                             </PopoverTrigger>
                             <PopoverContent className="w-auto p-0" align="start">
                               <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                             </PopoverContent>
                           </Popover>
                           <FormDescription>Date this configuration becomes effective.</FormDescription>
                           <FormMessage />
                         </FormItem>
                       )}
                     />

                    <FormField
                      control={form.control}
                      name={`configs.${index}.validUntil`}
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Valid Until (Optional)</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value && isValid(field.value) ? format(field.value, "PPP") : <span>Pick an end date</span>}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                            </PopoverContent>
                          </Popover>
                          <FormDescription>Date this configuration expires (leave blank if active indefinitely).</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                        control={form.control}
                        name={`configs.${index}.displayOrder`}
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Display Order</FormLabel>
                            <FormControl><Input type="number" placeholder="e.g., 10" {...field} /></FormControl>
                             <FormDescription>Lower numbers appear first on the bill.</FormDescription>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name={`configs.${index}.sacCode`}
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>SAC Code (Optional)</FormLabel>
                            <FormControl><Input placeholder="e.g., 995419" {...field} onChange={e => field.onChange(e.target.value || null)} value={field.value ?? ''}/></FormControl>
                            <FormDescription>Service Accounting Code if specific to this item.</FormDescription>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                </CardContent>
             </Card>
           ))}

            <Button type="button" variant="outline" onClick={handleAddConfig}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add New Bill Item Configuration
            </Button>

          <div className="flex gap-2 pt-6 border-t">
             <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {(createMutation.isPending || updateMutation.isPending) ? (
                    <div className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Saving...</div>
                ) : (
                    <div className="flex items-center gap-2"><Save /> Save All Configurations</div>
                )}
             </Button>
          </div>

        </form>
      </Form>
    </div>
  );
}
