// @ts-nocheck - Keep for now, but aim to resolve type issues later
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
import { Save, FileText, Activity, ArrowLeft, Loader2, PlusCircle, Trash2, Settings, CalendarIcon } from 'lucide-react'; // Added CalendarIcon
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
import { format, parseISO, isValid, startOfDay } from 'date-fns'; // Import startOfDay
import { cn } from '@/lib/utils';
// ComplexLookupDto is already imported, HousingComplex/Building types are not needed here
import type { BillItemConfigDto, CreateBillItemConfigDto, UpdateBillItemConfigDto } from '@/types/dto'; // Import DTOs
import { api } from '@/lib/api'; // Import API client
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { ComplexLookupDto } from '@/types/dto/lookup';

// Enhanced logging
const log = {
  info: (...args: any[]) => console.log('[BillingConfig]', ...args),
  error: (...args: any[]) => console.error('[BillingConfig]', ...args),
  warn: (...args: any[]) => console.warn('[BillingConfig]', ...args),
};

// --- Data Fetching (React Query) ---

const fetchBillItemConfigs = async (): Promise<BillItemConfigDto[]> => {
    log.info("Fetching billing configurations...");
    try {
        const { data } = await api.get<BillItemConfigDto[]>('/billing-config');
        log.info(`Fetched ${data.length} configurations.`);
        // Ensure rates are parsed as numbers for the form
        return data.map(cfg => ({
            ...cfg,
            rate: parseFloat(cfg.rate) // Parse rate string to number
        }));
    } catch (error) {
        log.error("Error fetching billing configurations:", error);
        throw error; // Re-throw error for React Query to handle
    }
};

const fetchComplexesLookup = async (): Promise<ComplexLookupDto[]> => {
    log.info("Fetching complexes lookup...");
    try {
        const { data } = await api.get<ComplexLookupDto[]>('/lookup/complexes');
        log.info(`Fetched ${data.length} complexes.`);
        return data;
    } catch (error) {
        log.error("Error fetching complexes lookup:", error);
        throw error; // Re-throw error
    }
};

// Static data, assuming backend provides these types if dynamic, otherwise define here
const buildingTypes = ['Flats', 'Bungalow', 'Duplex', 'Villa', 'Commercial', 'Other']; // Added more types
const calculationBasisOptions = ['AREA', 'FIXED_AMOUNT', 'USAGE', 'COMPLEX_WEIGHTED_CAPACITY','OTHER']; // Match enum casing from backend
const rateUnitOptions = ['sq.ft.', 'fixed', 'kWh', 'Month', 'Year', 'Unit', 'Other']; // Added more options

// --- Mutations (React Query) ---

const createBillItemConfig = async (configData: CreateBillItemConfigDto): Promise<BillItemConfigDto> => {
    log.info("Attempting to create new billing config:", configData);
    try {
        const { data } = await api.post<BillItemConfigDto>('/billing-config', configData);
        log.info("Config created successfully:", data);
         // Parse rate back to number after creation for consistency
         return { ...data, rate: parseFloat(data.rate) };
    } catch (error) {
        log.error("Error creating billing config:", error);
        throw error; // Re-throw for mutation handler
    }
};

const updateBillItemConfig = async (configData: UpdateBillItemConfigDto): Promise<BillItemConfigDto> => {
    log.info(`Attempting to update billing config ${configData.id}:`, configData);
    if (!configData.id) {
        const error = new Error("Update failed: Config ID is missing.");
        log.error(error.message, configData);
        throw error;
    }
    try {
        const { data } = await api.put<BillItemConfigDto>(`/billing-config/${configData.id}`, configData);
        log.info("Config updated successfully:", data);
        // Parse rate back to number after update
        return { ...data, rate: parseFloat(data.rate) };
    } catch (error) {
        log.error(`Error updating config ${configData.id}:`, error);
        throw error; // Re-throw for mutation handler
    }
};

const deleteBillItemConfig = async (configId: string): Promise<void> => {
    log.info(`Attempting to delete billing config: ${configId}`);
    try {
        await api.delete(`/billing-config/${configId}`);
        log.info(`Config ${configId} deleted successfully.`);
    } catch (error) {
        log.error(`Error deleting config ${configId}:`, error);
        throw error; // Re-throw for mutation handler
    }
};

// --- Zod Schema for Form ---
const billItemConfigFormSchema = z.object({
    id: z.string().optional(), // Optional for new items
    description: z.string().min(3, { message: "Description must be at least 3 characters." }),
    housingComplexId: z.string().nullable().optional(), // Allow null or undefined (represents "All Complexes")
    buildingType: z.string().nullable().optional(), // Allow null or undefined (represents "All Types")
    rate: z.coerce.number().min(0, { message: "Rate cannot be negative." }), // Coerce string input to number, allow 0
    rateUnit: z.string().min(1, { message: "Rate unit is required." }),
    calculationBasis: z.enum(['AREA', 'FIXED_AMOUNT', 'USAGE', 'COMPLEX_WEIGHTED_CAPACITY', 'OTHER'], { required_error: "Calculation basis is required." }), // Use enum based on backend
    isTaxable: z.boolean().default(true),
    validFrom: z.date({ required_error: "Valid From date is required." }),
    validUntil: z.date().nullable().optional(),
    displayOrder: z.coerce.number().int().min(0).default(0),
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
    // refetchOnWindowFocus: false, // Consider disabling if data is relatively static
  });

  const { data: complexes = [], isLoading: isLoadingComplexes, error: complexesError } = useQuery<ComplexLookupDto[]>({
     queryKey: ['complexesLookup'],
     queryFn: fetchComplexesLookup,
     staleTime: Infinity, // Complexes don't change often
   });

  const form = useForm<BillingConfigFormValues>({
    resolver: zodResolver(billingConfigFormSchema),
    // Initialize with empty array, useEffect will populate
    defaultValues: {
        configs: []
    }
  });

  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: "configs",
    keyName: "fieldId" // Use a different key name than 'id' to avoid conflicts
  });

  // Populate form when data loads or changes
  useEffect(() => {
    if (configs && !isLoadingConfigs) { // Check if configs are loaded
      log.info("Populating form with fetched configs:", configs);
      try {
          const formattedConfigs = configs.map(cfg => ({
              ...cfg,
              // Rate is already parsed in fetch function
              rate: cfg.rate,
              displayOrder: cfg.displayOrder ?? 0,
              // Ensure dates are parsed correctly; handle potential invalid date strings
              validFrom: cfg.validFrom && isValid(parseISO(cfg.validFrom)) ? parseISO(cfg.validFrom) : new Date(), // Default to today if invalid
              validUntil: cfg.validUntil && isValid(parseISO(cfg.validUntil)) ? parseISO(cfg.validUntil) : null,
              // Handle null values explicitly for select fields
              housingComplexId: cfg.housingComplexId ?? null,
              buildingType: cfg.buildingType ?? null,
              sacCode: cfg.sacCode ?? null,
          }));
          form.reset({ configs: formattedConfigs }, { keepDefaultValues: false }); // Reset form with new values
          log.info("Form reset successful with formatted configs.");
      } catch(parseError) {
           log.error("Error parsing data for form population:", parseError, configs);
           toast({ title: 'Error Loading Data', description: 'Could not format existing configuration data.', variant: 'destructive' });
      }
    }
  }, [configs, form, isLoadingConfigs]);

  // --- Mutations ---
  const createMutation = useMutation({
    mutationFn: createBillItemConfig,
    onSuccess: (newItem) => {
      toast({ title: 'Configuration Item Created' });
       // Instead of invalidating, directly update the specific item in the form state
       const newIndex = form.getValues('configs').findIndex(c => !c.id); // Find the item without an ID
       if (newIndex !== -1) {
           const formattedNewItem = {
                ...newItem,
                rate: newItem.rate, // Already a number
                displayOrder: newItem.displayOrder ?? 0,
                validFrom: newItem.validFrom && isValid(parseISO(newItem.validFrom)) ? parseISO(newItem.validFrom) : new Date(),
                validUntil: newItem.validUntil && isValid(parseISO(newItem.validUntil)) ? parseISO(newItem.validUntil) : null,
                housingComplexId: newItem.housingComplexId ?? null,
                buildingType: newItem.buildingType ?? null,
                sacCode: newItem.sacCode ?? null,
           }
           update(newIndex, formattedNewItem); // Update the form field with the ID and parsed data
           log.info(`Updated new item at index ${newIndex} with ID ${newItem.id}`);
       } else {
           // Fallback if item not found (shouldn't happen with correct logic)
           queryClient.invalidateQueries({ queryKey: ['billItemConfigs'] });
       }
    },
    onError: (error: any) => {
       log.error("Create mutation failed:", error);
       toast({ title: 'Error Creating Item', description: error.response?.data?.message || error.message, variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
      mutationFn: updateBillItemConfig,
      onSuccess: (updatedItem) => {
          toast({ title: 'Configuration Item Updated' });
          // Optional: Could find and update the specific item in form state if needed,
          // but invalidation + useEffect might be simpler if it works reliably.
          queryClient.invalidateQueries({ queryKey: ['billItemConfigs'] });
      },
      onError: (error: any, variables) => {
          log.error(`Update mutation failed for ID ${variables.id}:`, error);
          toast({ title: 'Error Updating Item', description: error.response?.data?.message || error.message, variant: 'destructive' });
      },
  });

   const deleteMutation = useMutation({
        mutationFn: deleteBillItemConfig,
        onSuccess: (_, configIdToDelete) => {
            toast({ title: 'Configuration Item Deleted' });
            // Invalidation causes refetch and form reset via useEffect
            queryClient.invalidateQueries({ queryKey: ['billItemConfigs'] });
        },
        onError: (error: any, configIdToDelete) => {
            log.error(`Delete mutation failed for ID ${configIdToDelete}:`, error);
            let description = `Could not delete config. ${error.response?.data?.message || error.message}`;
            // Check for specific conflict error from backend
            if (error.response?.status === 409 || (error.response?.status === 500 && error.response?.data?.message?.includes("currently used in existing bills"))) {
                description = "Cannot delete: This configuration is currently used in existing bills.";
            }
            toast({
                title: 'Error Deleting Item',
                description: description,
                variant: 'destructive'
            });
        },
    });

  // Handle adding a new default config item
  const handleAddConfig = () => {
    log.info("Adding new config item to form.");
    append({
        description: '',
        housingComplexId: null, // Explicitly null for "All"
        buildingType: null, // Explicitly null for "All"
        rate: 0,
        rateUnit: 'sq.ft.', // Default value
        calculationBasis: 'AREA', // Default enum value
        isTaxable: true,
        validFrom: startOfDay(new Date()), // Use startOfDay for consistency
        validUntil: null,
        displayOrder: (fields.length + 1) * 10, // Simple ordering logic
        sacCode: null,
    });
  };

  // Handle saving all configurations
  const onSubmit = async (values: BillingConfigFormValues) => {
    log.info("Submitting form values:", values);
    // Group operations: Separate creates and updates
    const creates: CreateBillItemConfigDto[] = [];
    const updates: UpdateBillItemConfigDto[] = [];

    values.configs.forEach(configData => {
        // Prepare data for backend (convert Date to 'yyyy-MM-dd', rate to string)
        try {
            const configPayload = {
                ...configData,
                rate: configData.rate.toString(), // Convert rate back to string for BigDecimal backend
                validFrom: format(configData.validFrom, 'yyyy-MM-dd'), // Format dates
                validUntil: configData.validUntil ? format(configData.validUntil, 'yyyy-MM-dd') : null,
                // Ensure nullable fields are sent as null, not undefined or empty string
                housingComplexId: configData.housingComplexId || null,
                buildingType: configData.buildingType || null,
                sacCode: configData.sacCode || null,
            };

            if (configData.id) {
                updates.push(configPayload as UpdateBillItemConfigDto);
            } else {
                 // Remove the temporary 'id' if it exists from useFieldArray before creating
                 const createPayload = { ...configPayload };
                 delete createPayload.id;
                creates.push(createPayload as CreateBillItemConfigDto); // Cast to correct type
            }
        } catch (formatError) {
             log.error("Error formatting config data before submit:", formatError, configData);
             toast({ title: 'Data Format Error', description: `Invalid data for item: ${configData.description || 'New Item'}. Check dates and rates.`, variant: 'destructive' });
             // Optionally prevent submission entirely if there's a format error
             return; // Stop processing this item or the whole submission
        }
    });

    log.info(`Submitting ${creates.length} creates and ${updates.length} updates.`);

    // Use Promise.allSettled to handle individual successes/failures
    const createPromises = creates.map(data => createMutation.mutateAsync(data));
    const updatePromises = updates.map(data => updateMutation.mutateAsync(data));

    const results = await Promise.allSettled([...createPromises, ...updatePromises]);

    const errors = results.filter(r => r.status === 'rejected');
    if (errors.length > 0) {
        log.error("Errors saving configs:", errors);
        toast({ title: `Error Saving ${errors.length} Configuration(s)`, description: "Some items failed to save. Check console for details.", variant: 'destructive' });
    } else {
        toast({ title: 'All Configurations Saved Successfully' });
    }
    // Invalidation happens within individual mutation onSuccess handlers, but a final one might be good
    // queryClient.invalidateQueries({ queryKey: ['billItemConfigs'] });
  };

   // Handle deleting a configuration item
   const handleDeleteConfig = (index: number) => {
       const configToDelete = form.getValues(`configs.${index}`);
       log.info(`Attempting to delete config at index ${index}:`, configToDelete);
       if (configToDelete.id) {
          // Item exists on backend, trigger delete mutation
           deleteMutation.mutate(configToDelete.id);
       } else {
           // If it's a new item not yet saved, just remove from form state
           remove(index);
           toast({ title: "Unsaved Item Removed" });
           log.info(`Removed unsaved item at index ${index}.`);
       }
   };

  // --- Render Logic ---
   if (isLoadingConfigs || isLoadingComplexes) {
     return (
       <div className="space-y-6">
         <h1 className="text-3xl font-bold">Manage Bill Items</h1>
         <Card>
           <CardHeader>
             <CardTitle>Loading Data...</CardTitle>
           </CardHeader>
           <CardContent>
             <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
             {isLoadingConfigs && <p>Loading configurations...</p>}
             {isLoadingComplexes && <p>Loading complexes...</p>}
           </CardContent>
         </Card>
       </div>
     );
   }

    if (configsError || complexesError) {
        const error = configsError || complexesError;
        return (
            <div className="space-y-6">
                <h1 className="text-3xl font-bold">Manage Bill Items</h1>
                <Card className="border-destructive">
                    <CardHeader><CardTitle className="text-destructive">Error Loading Data</CardTitle></CardHeader>
                    <CardContent>
                        <p>Could not load required data. Please try again later.</p>
                        <p className="text-sm text-muted-foreground mt-2">Error: {(error as Error)?.message}</p>
                    </CardContent>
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
             <Card key={field.fieldId} className="relative border-l-4 border-primary/50"> {/* Use fieldId as key */}
                <CardHeader className="pb-2">
                   {/* Use form.watch() to get live value */}
                   <CardTitle className="text-lg">Item #{index + 1}: {form.watch(`configs.${index}.description`) || "New Item"}</CardTitle>
                   <Button
                     type="button"
                     variant="ghost"
                     size="icon"
                     className="absolute top-2 right-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                     onClick={() => handleDeleteConfig(index)}
                     aria-label="Delete item"
                     // Disable if this specific item (by ID) is being deleted
                     disabled={deleteMutation.isPending && deleteMutation.variables === field.id}
                   >
                      {/* Check pending state and if the ID matches */}
                     {deleteMutation.isPending && deleteMutation.variables === field.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                     ) : (
                        <Trash2 className="h-4 w-4" />
                     )}
                   </Button>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                   {/* Hidden input for the actual config item ID, distinct from fieldId */}
                   <input type="hidden" {...form.register(`configs.${index}.id`)} />

                   <FormField
                        control={form.control}
                        name={`configs.${index}.description`}
                        render={({ field }) => (
                        <FormItem className="col-span-1 md:col-span-2 lg:col-span-3">
                            <FormLabel>Description *</FormLabel>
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
                            {/* Handle null value correctly: value={field.value ?? 'ALL'} */}
                            <Select onValueChange={(value) => field.onChange(value === 'ALL' ? null : value)} value={field.value ?? 'ALL'}>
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
                             {/* Handle null value correctly: value={field.value ?? 'ALL'} */}
                             <Select onValueChange={(value) => field.onChange(value === 'ALL' ? null : value)} value={field.value ?? 'ALL'}>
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
                        render={({ field: { onChange, value, ...restField } }) => (
                        <FormItem>
                            <FormLabel>Rate *</FormLabel>
                             <FormControl>
                                <Input
                                    type="number"
                                    step="0.0001"
                                    placeholder="e.g., 2.1100" // Suggest higher precision
                                    value={value === undefined ? '' : String(value)} // Ensure value is string for input
                                    onChange={onChange} // RHF handles conversion back
                                    {...restField}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name={`configs.${index}.rateUnit`}
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Rate Unit *</FormLabel>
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
                            <FormLabel>Calculation Basis *</FormLabel>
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
                           <FormLabel>Valid From *</FormLabel>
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
                                   {/* Check if value is a valid Date object */}
                                   {field.value && isValid(field.value) ? format(field.value, "PPP") : <span>Pick a date</span>}
                                   <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                 </Button>
                               </FormControl>
                             </PopoverTrigger>
                             <PopoverContent className="w-auto p-0" align="start">
                               {/* Ensure selected is a Date or undefined */}
                               <Calendar mode="single" selected={field.value instanceof Date ? field.value : undefined} onSelect={field.onChange} initialFocus />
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
                                  {/* Check if value is a valid Date object */}
                                  {field.value && isValid(field.value) ? format(field.value, "PPP") : <span>Pick an end date</span>}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                               {/* Ensure selected is a Date or null/undefined */}
                              <Calendar mode="single" selected={field.value instanceof Date ? field.value : undefined} onSelect={(date) => field.onChange(date ?? null)} initialFocus />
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
                        render={({ field: { onChange, value, ...restField } }) => (
                        <FormItem>
                            <FormLabel>Display Order</FormLabel>
                             <FormControl>
                                <Input
                                    type="number"
                                    placeholder="e.g., 10"
                                    value={value === undefined ? '' : String(value)} // Handle potential undefined
                                    onChange={onChange}
                                    {...restField}
                                />
                            </FormControl>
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
                            {/* Ensure value is empty string if null/undefined */}
                            <FormControl><Input placeholder="e.g., 995419" {...field} value={field.value ?? ''}/></FormControl>
                            <FormDescription>Service Accounting Code if specific to this item.</FormDescription>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                </CardContent>
             </Card>
           ))}

            <Button type="button" variant="outline" onClick={handleAddConfig} disabled={createMutation.isPending || updateMutation.isPending}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add New Bill Item Configuration
            </Button>

          <div className="flex gap-2 pt-6 border-t">
             <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending || form.formState.isSubmitting}>
                {(createMutation.isPending || updateMutation.isPending || form.formState.isSubmitting) ? (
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
