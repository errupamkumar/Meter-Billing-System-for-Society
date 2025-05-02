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
import type { HousingComplex, Building } from '@/types/meter'; // Import relevant types
import type { BillItemConfig } from '@/types/billing'; // Import the new config type

// --- Mock Data (Replace with API/React Query) ---
const mockComplexes: HousingComplex[] = [
  { id: 'complexAlpha', name: 'ASHIANA RESIDENCY, GREENS', realEstateCompanyId: 'comp1', address: '...', state: 'Jharkhand', stateCode: '20' },
  { id: 'complexBeta', name: 'Beta Residences', realEstateCompanyId: 'comp1', address: '...' },
];
// Building types could be fetched dynamically or predefined
const buildingTypes = ['Flats', 'Bungalow', 'Duplex', 'Villa'];
const calculationBasisOptions = ['area', 'fixed_amount', 'usage'];
const rateUnitOptions = ['sq.ft.', 'fixed', 'kWh'];

// Mock function to fetch current BillItemConfig (replace with API call)
const fetchBillItemConfigs = async (): Promise<BillItemConfig[]> => {
   console.log('Fetching billing configurations...');
   await new Promise(resolve => setTimeout(resolve, 1000));
   // Return sample data based on schema
   return [
     { id: 'cfg_fm_flats', description: 'Fixed Maintenance', housingComplexId: 'complexAlpha', buildingType: 'Flats', rate: 2.11, rateUnit: 'sq.ft.', calculationBasis: 'area', isTaxable: true, validFrom: '2024-01-01', validUntil: null, displayOrder: 10, sacCode: '995419' },
     { id: 'cfg_cf_flats', description: 'Capital Fund', housingComplexId: 'complexAlpha', buildingType: 'Flats', rate: 0.16, rateUnit: 'sq.ft.', calculationBasis: 'area', isTaxable: true, validFrom: '2024-01-01', validUntil: null, displayOrder: 20, sacCode: '995419' },
     { id: 'cfg_water', description: 'Water Charges', housingComplexId: 'complexAlpha', buildingType: null, rate: 500.00, rateUnit: 'fixed', calculationBasis: 'fixed_amount', isTaxable: false, validFrom: '2024-01-01', validUntil: null, displayOrder: 50, sacCode: null },
     // Add more mock configs as needed
   ];
};

// Mock function to save/update BillItemConfig (replace with API call)
const saveBillItemConfig = async (config: BillItemConfig): Promise<BillItemConfig> => {
    console.log('Saving billing config:', config);
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate API delay
    // In a real API, generate/return ID if new, or confirm update
    return { ...config, id: config.id || `cfg_new_${Date.now()}` };
};

// Mock function to delete BillItemConfig (replace with API call)
const deleteBillItemConfig = async (configId: string): Promise<boolean> => {
    console.log('Deleting billing config:', configId);
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate API delay
    return true; // Assume success
};


// --- Zod Schema for BillItemConfig ---
const billItemConfigSchema = z.object({
    id: z.string().optional(), // Optional for new items
    description: z.string().min(3, { message: "Description must be at least 3 characters." }),
    housingComplexId: z.string().nullable().optional(), // Allow null or undefined
    buildingType: z.string().nullable().optional(),
    rate: z.coerce.number().positive({ message: "Rate must be positive." }),
    rateUnit: z.string().min(1, { message: "Rate unit is required." }),
    calculationBasis: z.string().min(1, { message: "Calculation basis is required." }),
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
  configs: z.array(billItemConfigSchema)
});

type BillingConfigFormValues = z.infer<typeof billingConfigFormSchema>;


export default function AdminBillingConfigPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [configs, setConfigs] = useState<BillItemConfig[]>([]); // State to hold fetched configs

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

  // Fetch configs on mount
  useEffect(() => {
    async function loadConfigs() {
      setIsFetching(true);
      try {
        const fetchedConfigs = await fetchBillItemConfigs();
        // Convert date strings to Date objects for the form
        const formattedConfigs = fetchedConfigs.map(cfg => ({
            ...cfg,
            validFrom: parseISO(cfg.validFrom),
            validUntil: cfg.validUntil ? parseISO(cfg.validUntil) : null,
        }));
        form.reset({ configs: formattedConfigs });
        setConfigs(fetchedConfigs); // Store original fetched data if needed elsewhere
      } catch (error) {
        console.error("Failed to fetch billing configs:", error);
        toast({ title: "Error Loading Configurations", variant: "destructive" });
      } finally {
         setIsFetching(false);
      }
    }
    loadConfigs();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Re-run if form object changes? Might not be needed.

  // Handle adding a new default config item
  const handleAddConfig = () => {
    append({
        description: '',
        housingComplexId: null,
        buildingType: null,
        rate: 0,
        rateUnit: 'sq.ft.',
        calculationBasis: 'area',
        isTaxable: true,
        validFrom: new Date(), // Default to today
        validUntil: null,
        displayOrder: (fields.length + 1) * 10,
        sacCode: null,
    });
  };

  // Handle saving all configurations
  const onSubmit = async (values: BillingConfigFormValues) => {
    setIsLoading(true);
    console.log("Submitting values:", values);
    try {
      const savePromises = values.configs.map(configData => {
         // Convert Date objects back to ISO strings for saving
         const configToSave: BillItemConfig = {
            ...configData,
            validFrom: format(configData.validFrom, 'yyyy-MM-dd'), // Format as YYYY-MM-DD string
            validUntil: configData.validUntil ? format(configData.validUntil, 'yyyy-MM-dd') : null,
         };
         return saveBillItemConfig(configToSave);
      });

      const results = await Promise.all(savePromises);
      toast({ title: 'Billing Configurations Saved' });
      // Optionally refetch or update form state with returned IDs
       // Refresh the form state with potentially updated/new IDs from results
       const refreshedConfigs = results.map(cfg => ({
           ...cfg,
           validFrom: parseISO(cfg.validFrom), // Convert back to Date
           validUntil: cfg.validUntil ? parseISO(cfg.validUntil) : null,
       }));
       form.reset({ configs: refreshedConfigs });

    } catch (error) {
      console.error("Failed to save configs:", error);
      toast({ title: 'Error Saving Configurations', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

   // Handle deleting a configuration item
   const handleDeleteConfig = async (index: number) => {
       const configToDelete = form.getValues(`configs.${index}`);
       if (configToDelete.id) {
           try {
               const success = await deleteBillItemConfig(configToDelete.id);
               if (success) {
                   remove(index);
                   toast({ title: "Configuration Item Deleted" });
               } else {
                   throw new Error("API failed to delete");
               }
           } catch (error) {
               console.error("Failed to delete config:", error);
               toast({ title: "Error Deleting Item", variant: "destructive" });
           }
       } else {
           // If it's a new item not yet saved, just remove from form
           remove(index);
           toast({ title: "Configuration Item Removed" });
       }
   };

  // --- Render Logic ---
  if (isFetching) {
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
                   {/* Delete Button inside the card */}
                   <Button
                     type="button"
                     variant="ghost"
                     size="icon"
                     className="absolute top-2 right-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                     onClick={() => handleDeleteConfig(index)}
                     aria-label="Delete item"
                   >
                     <Trash2 className="h-4 w-4" />
                   </Button>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                   {/* Hidden ID field */}
                   <input type="hidden" {...form.register(`configs.${index}.id`)} />

                   {/* Description */}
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

                   {/* Applicability: Complex */}
                    <FormField
                        control={form.control}
                        name={`configs.${index}.housingComplexId`}
                        render={({ field }) => (
                        <FormItem>
                            <FormLabel>Applicable Complex (Optional)</FormLabel>
                            <Select onValueChange={(value) => field.onChange(value === 'ALL' ? null : value)} value={field.value || 'ALL'}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select Complex..." /></SelectTrigger></FormControl>
                            <SelectContent>
                                <SelectItem value="ALL">All Complexes</SelectItem>
                                {mockComplexes.map(complex => (
                                <SelectItem key={complex.id} value={complex.id}>{complex.name}</SelectItem>
                                ))}
                            </SelectContent>
                            </Select>
                            <FormDescription>Leave as 'All' to apply globally or select a specific complex.</FormDescription>
                            <FormMessage />
                        </FormItem>
                        )}
                    />

                   {/* Applicability: Building Type */}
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

                   {/* Rate */}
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

                   {/* Rate Unit */}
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

                   {/* Calculation Basis */}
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

                   {/* Is Taxable */}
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

                   {/* Valid From */}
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
                                   {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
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

                    {/* Valid Until */}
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
                                  {field.value ? format(field.value, "PPP") : <span>Pick an end date</span>}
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

                    {/* Display Order */}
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

                    {/* SAC Code */}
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

          {/* Add New Config Button */}
            <Button type="button" variant="outline" onClick={handleAddConfig}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add New Bill Item Configuration
            </Button>

          {/* Global Save Button */}
          <div className="flex gap-2 pt-6 border-t">
             <Button type="submit" disabled={isLoading}>
                {isLoading ? (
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
