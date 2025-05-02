// @ts-nocheck
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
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
import { toast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { format, parseISO, isValid } from 'date-fns';
import { CalendarIcon, Save, Zap, Building, MapPin, ArrowLeft, Loader2 } from 'lucide-react';
import type { MeterDto, MeterReadingDto, MeterReadingRequest } from '@/types/dto'; // Import DTO types
import Link from 'next/link';
import { api } from '@/lib/api'; // Import the configured axios instance
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// Updated Zod schema using meterId and BigDecimal/string conversion
const readingSchema = z.object({
  meterId: z.string({ required_error: 'Please select a meter.' }),
  readingValue: z.string() // Input as string
    .min(1, { message: 'Reading value is required.' })
    .refine((val) => /^\d+(\.\d{1,2})?$/.test(val), { message: 'Invalid number format (e.g., 12345 or 12345.67).' })
    .transform((val) => parseFloat(val)) // Transform to number for validation
    .pipe(z.number().positive({ message: 'Reading must be a positive number.' })),
  readingDate: z.date({ required_error: 'Please select the reading date.' }),
  notes: z.string().optional(),
}).refine(data => {
    // Additional cross-field validation if needed (e.g., against last reading)
    // This might be better done on the backend during save
    return true;
});

type ReadingFormValues = z.infer<typeof readingSchema>;

// --- React Query Functions ---

const fetchMeters = async (): Promise<MeterDto[]> => {
    console.log("Fetching meters from API...");
    const { data } = await api.get<MeterDto[]>('/meters');
    console.log(`Fetched ${data.length} meters.`);
    return data;
};

const saveReadingMutation = async (readingData: { meterId: string; data: MeterReadingRequest }): Promise<MeterReadingDto> => {
    const { meterId, data } = readingData;
    console.log(`Saving reading for meter ${meterId}...`);
    const response = await api.post<MeterReadingDto>(`/meters/${meterId}/readings`, data);
    console.log(`Reading saved successfully for meter ${meterId}. Response:`, response.data);
    return response.data;
};

const fetchLatestReading = async (meterId: string | null): Promise<MeterReadingDto | null> => {
    if (!meterId) return null;
     console.log(`Fetching latest reading for meter ${meterId}...`);
    try {
        const { data } = await api.get<MeterReadingDto>(`/meters/${meterId}/readings/latest`);
        console.log(`Latest reading fetched for meter ${meterId}:`, data);
        return data;
    } catch (error: any) {
        if (error.response && error.response.status === 404) {
             console.log(`No latest reading found for meter ${meterId}.`);
            return null; // No reading found is not necessarily an error
        }
        console.error(`Error fetching latest reading for meter ${meterId}:`, error);
        throw error; // Re-throw other errors
    }
}

export default function StaffEnterReadingPage() {
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false); // Use mutation loading state instead

  // Fetch meters using React Query
  const { data: meters = [], isLoading: isMetersLoading, error: metersError } = useQuery<MeterDto[]>({
      queryKey: ['meters'],
      queryFn: fetchMeters,
  });

  const form = useForm<ReadingFormValues>({
    resolver: zodResolver(readingSchema),
    defaultValues: {
      meterId: undefined,
      readingValue: undefined, // Keep as undefined initially
      readingDate: new Date(), // Default to today
      notes: '',
    },
  });

   const selectedMeterId = form.watch("meterId");

    // Fetch latest reading for the selected meter
   const { data: latestReading, isLoading: isLatestReadingLoading } = useQuery<MeterReadingDto | null>({
       queryKey: ['latestReading', selectedMeterId],
       queryFn: () => fetchLatestReading(selectedMeterId || null),
       enabled: !!selectedMeterId, // Only run query when a meter is selected
   });

   const selectedMeter = meters.find(m => m.id === selectedMeterId);

   // --- Mutation for Saving Reading ---
    const mutation = useMutation({
        mutationFn: saveReadingMutation,
        onSuccess: (data, variables) => {
            const meterDesc = meters.find(m => m.id === variables.meterId)?.locationDescription || variables.meterId;
            toast({
                title: 'Reading Saved',
                description: `Meter reading for ${meterDesc} has been recorded.`,
            });
            form.reset({
                meterId: undefined, // Clear meter selection
                readingValue: undefined,
                readingDate: new Date(), // Reset date to today
                notes: '',
            });
            // Invalidate relevant queries to refetch data if needed
            queryClient.invalidateQueries({ queryKey: ['meters'] }); // Refetch meter list (might update lastReading)
            queryClient.invalidateQueries({ queryKey: ['latestReading', variables.meterId] }); // Refetch latest reading for this meter
        },
        onError: (error: any, variables) => {
            console.error("Failed to save reading:", error);
             const meterDesc = meters.find(m => m.id === variables.meterId)?.locationDescription || variables.meterId;
            toast({
                title: 'Error Saving Reading',
                description: `Could not record reading for ${meterDesc}. ${error.response?.data?.message || error.message || 'Please try again.'}`,
                variant: 'destructive',
            });
        },
    });


  const onSubmit = (values: ReadingFormValues) => {
     if (!selectedMeter) {
        toast({ title: "Error", description: "Selected meter details not found.", variant: "destructive" });
        return;
     }
     // Check reading value against last known reading before submission
     const currentReadingValue = typeof values.readingValue === 'string' ? parseFloat(values.readingValue) : values.readingValue;
     const lastReadingValue = latestReading?.readingValue !== undefined && latestReading?.readingValue !== null
                               ? (typeof latestReading.readingValue === 'string' ? parseFloat(latestReading.readingValue) : latestReading.readingValue)
                               : undefined;

     if (lastReadingValue !== undefined && currentReadingValue < lastReadingValue) {
       // Could show a confirmation dialog here instead of just a warning toast
       if (!confirm(`Warning: Current reading (${currentReadingValue}) is lower than the last recorded reading (${lastReadingValue}). Submit anyway?`)) {
           return; // Stop submission if user cancels
       }
       console.warn(`Submitting reading ${currentReadingValue} which is lower than last ${lastReadingValue} for meter ${selectedMeter.id}`);
     }

     const readingRequestData: MeterReadingRequest = {
        readingValue: currentReadingValue,
        // Format date to ISO string suitable for backend (LocalDateTime expects this)
        readingDate: format(values.readingDate, "yyyy-MM-dd'T'HH:mm:ss"),
        notes: values.notes,
     };

     mutation.mutate({ meterId: values.meterId, data: readingRequestData });
  };

  const getIconForMeterType = (type: MeterDto['type']) => {
      switch(type) {
          case 'UNIT': return <Building className="h-4 w-4 text-muted-foreground mr-2" />;
          case 'BUILDING_COMMON': return <Building className="h-4 w-4 text-muted-foreground mr-2" />;
          case 'COMPLEX_COMMON': return <MapPin className="h-4 w-4 text-muted-foreground mr-2" />;
          default: return <Zap className="h-4 w-4 text-muted-foreground mr-2" />;
      }
  }

  // --- Render Logic ---

  if (isMetersLoading) {
      return (
         <div className="space-y-6">
            <h1 className="text-3xl font-bold">Enter Meter Reading</h1>
             <Card> <CardContent><Loader2 className="h-6 w-6 animate-spin"/> Loading meters...</CardContent></Card>
         </div>
      )
  }

  if (metersError) {
       return (
           <div className="space-y-6">
              <h1 className="text-3xl font-bold">Enter Meter Reading</h1>
               <Card className="border-destructive">
                   <CardHeader><CardTitle className="text-destructive">Error Loading Meters</CardTitle></CardHeader>
                   <CardContent><p>Could not load meter list. Please try again later.</p></CardContent>
               </Card>
           </div>
       )
   }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Enter Meter Reading</h1>

      <Card className="max-w-2xl mx-auto">
         <CardHeader>
            <CardTitle>New Reading Entry</CardTitle>
            <CardDescription>Select a meter and enter the current reading.</CardDescription>
         </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="meterId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Meter</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ''}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a meter..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {meters.map((meter) => (
                          <SelectItem key={meter.id} value={meter.id}>
                             <div className="flex items-center gap-2">
                                {getIconForMeterType(meter.type)}
                                <span>{meter.locationDescription} <span className="text-muted-foreground">({meter.id})</span></span>
                             </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                     <FormDescription>
                       {isLatestReadingLoading ? (
                           <span className="text-muted-foreground">Loading last reading...</span>
                       ) : latestReading ? (
                           <>
                                Last recorded: <span className="font-medium">{(typeof latestReading.readingValue === 'string' ? parseFloat(latestReading.readingValue) : latestReading.readingValue)?.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 2})} kWh</span>
                                {' '}on <span className="font-medium">{isValid(parseISO(latestReading.readingDate)) ? format(parseISO(latestReading.readingDate), 'P') : 'N/A'}</span>
                                {latestReading.readingMonth && latestReading.readingYear && ` (Month: ${latestReading.readingMonth}/${latestReading.readingYear})`}
                           </>
                       ) : selectedMeterId ? (
                           <span className="text-muted-foreground">No previous reading recorded for this meter.</span>
                       ) : (
                           <span className="text-muted-foreground">Please select a meter to view its last reading.</span>
                       )}
                     </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="readingValue"
                render={({ field: { onChange, value, ...restField } }) => ( // Handle number to string conversion for input
                  <FormItem>
                    <FormLabel>Current Meter Reading (kWh)</FormLabel>
                    <FormControl>
                      <Input
                         type="number" // Use type="number" for better mobile input
                         step="0.01" // Allow decimals if needed by meter type
                         placeholder="e.g., 12345.67"
                         value={value === undefined ? '' : String(value)} // Bind to potentially undefined value, show empty string
                         onChange={(e) => {
                           // Allow empty string or valid number input
                           const newValue = e.target.value;
                           onChange(newValue); // RHF handles the event and conversion based on schema
                         }}
                         disabled={!selectedMeterId}
                         {...restField}
                       />
                    </FormControl>
                    <FormDescription>
                      Enter the value currently displayed on the electric meter.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

               <FormField
                control={form.control}
                name="readingDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Reading Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                             disabled={!selectedMeterId}
                          >
                            {field.value ? (
                              format(field.value, "PPP") // Format as Jun 15, 2024
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                            date > new Date() || date < new Date("2000-01-01")
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormDescription>
                      The date when the meter reading was taken. Backend will determine month/year.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

               <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Meter access issue, estimated reading" {...field} disabled={!selectedMeterId} />
                    </FormControl>
                    <FormDescription>
                      Add any relevant notes about this reading.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

            <div className="flex gap-2">
              <Button type="submit" disabled={mutation.isPending || !selectedMeterId}>
                {mutation.isPending ? (
                   <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Save />
                    <span>Save Reading</span>
                   </div>
                )}
              </Button>
               <Button variant="outline" asChild>
                    <Link href="/staff/dashboard">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
                    </Link>
                </Button>
            </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
