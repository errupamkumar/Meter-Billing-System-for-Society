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
import { useState, useEffect } from 'react'; // Import useEffect
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { CalendarIcon, Save, Zap, Building, MapPin, ArrowLeft, Loader2 } from 'lucide-react';
import type { Meter, MeterReading } from '@/types/meter'; // Import new types
import Link from 'next/link';

// Mock data reflecting the new Meter structure (replace with API call)
const mockMeters: Meter[] = [
  { id: 'SN1001A', type: 'unit', ownerId: 'unit101', locationDescription: 'Apt 101 (Block A)', lastReading: 12050, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-15T10:00:00Z' },
  { id: 'SN1002B', type: 'unit', ownerId: 'unit102', locationDescription: 'Apt 102 (Block A)', lastReading: 8765, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-14T11:30:00Z' },
  { id: 'SN2005C', type: 'unit', ownerId: 'unitB205', locationDescription: 'Apt 205 (Block B)', lastReading: 21340, buildingId: 'bldgB', complexId: 'complexAlpha', lastReadingDate: '2024-07-16T09:15:00Z' },
  { id: 'SN_STAIR_A', type: 'building_common', ownerId: 'bldgA', locationDescription: 'Block A - Staircase', lastReading: 55012, buildingId: 'bldgA', complexId: 'complexAlpha', lastReadingDate: '2024-07-20T08:00:00Z' },
  { id: 'SN_LIFT_B', type: 'building_common', ownerId: 'bldgB', locationDescription: 'Block B - Lift', lastReading: 112345, buildingId: 'bldgB', complexId: 'complexAlpha', lastReadingDate: '2024-07-20T08:05:00Z' },
  { id: 'SN_STREET_N', type: 'complex_common', ownerId: 'complexAlpha', locationDescription: 'Complex Alpha - North Street Lights', lastReading: 98765, complexId: 'complexAlpha', lastReadingDate: '2024-07-21T07:00:00Z' },
  { id: 'SN_PARK', type: 'complex_common', ownerId: 'complexAlpha', locationDescription: 'Complex Alpha - Central Park', lastReading: 34567, complexId: 'complexAlpha', lastReadingDate: '2024-07-21T07:05:00Z' },
  { id: 'SN_UNUSED', type: 'unit', ownerId: 'unit103', locationDescription: 'Apt 103 (Block A) - Vacant', buildingId: 'bldgA', complexId: 'complexAlpha'}, // Example with no reading
];

// Updated Zod schema using meterId
const readingSchema = z.object({
  meterId: z.string({ required_error: 'Please select a meter.' }),
  readingValue: z.coerce
    .number()
    .int({ message: 'Reading must be a whole number.' })
    .positive({ message: 'Reading must be a positive number.' }),
  readingDate: z.date({ required_error: 'Please select the reading date.' }),
  notes: z.string().optional(),
}).refine(data => {
    // Optional: Add validation against last reading if available
    const selectedMeter = mockMeters.find(m => m.id === data.meterId);
    if (selectedMeter?.lastReading && data.readingValue < selectedMeter.lastReading) {
        console.warn("Current reading is lower than the previous one.");
        // Return false here if you want to strictly prevent lower readings without override/flagging
    }
    return true;
});


type ReadingFormValues = z.infer<typeof readingSchema>;

// Mock function to save reading (replace with actual API call)
// Note: In a real app, this would likely return the saved MeterReading object or its ID
const saveReading = async (values: ReadingFormValues): Promise<boolean> => {
  console.log('Saving reading for meter:', values.meterId, values);
  const selectedMeter = mockMeters.find(m => m.id === values.meterId);
  const flagged = selectedMeter?.lastReading !== undefined && values.readingValue < selectedMeter.lastReading;

  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  const savedReading: MeterReading = {
     id: `reading_${Date.now()}`, // Mock ID generation
     meterId: values.meterId,
     readingValue: values.readingValue,
     readingDate: values.readingDate.toISOString(),
     enteredBy: 'Current Staff User', // Replace with actual user
     notes: values.notes,
     flagged: flagged,
  };

   console.log("Mock saved reading:", savedReading);

  if (flagged) {
       toast({
         title: "Potential Issue Detected",
         description: `Reading (${values.readingValue}) is lower than the previous reading (${selectedMeter?.lastReading}). Submitted with a flag.`,
         variant: "default", // Use default or a custom variant for warnings
         duration: 5000,
       });
   }
  // Assume success for now
  return true;
}

export default function StaffEnterReadingPage() {
  const [isLoading, setIsLoading] = useState(false);
  // In a real app, fetch meters via React Query or useEffect
  const [meters] = useState<Meter[]>(mockMeters);

  const form = useForm<ReadingFormValues>({
    resolver: zodResolver(readingSchema),
    defaultValues: {
      meterId: undefined,
      readingValue: undefined,
      readingDate: undefined, // Clear default date to ensure user selects it
      notes: '',
    },
  });

   const selectedMeterId = form.watch("meterId");
   const selectedMeter = meters.find(m => m.id === selectedMeterId);

   // Set readingDate to today when a meter is selected and date is not already set
   useEffect(() => {
      if (selectedMeterId && !form.getValues('readingDate')) {
        form.setValue('readingDate', new Date());
      }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedMeterId]);


  const onSubmit = async (values: ReadingFormValues) => {
    setIsLoading(true);
     // Double-check reading value against last known reading before submission
     if (selectedMeter?.lastReading !== undefined && values.readingValue < selectedMeter.lastReading) {
       // Could show a confirmation dialog here instead of just a warning toast
       console.warn(`Submitting reading ${values.readingValue} which is lower than last ${selectedMeter.lastReading} for meter ${selectedMeter.id}`);
     }

    try {
      const success = await saveReading(values);
      if (success) {
        toast({
          title: 'Reading Saved',
          description: `Meter reading for ${selectedMeter?.locationDescription} (${selectedMeter?.id}) has been recorded.`,
        });
        form.reset(); // Reset form after successful submission
         // Optionally reset date to today and keep meter selected? Or clear meter too?
        // form.setValue('readingDate', new Date()); // Removed, handled by useEffect or cleared by reset
        form.setValue('meterId', undefined); // Uncomment to clear meter selection after save
      } else {
        throw new Error("Failed to save reading");
      }
    } catch (error) {
       console.error("Failed to save reading:", error);
      toast({
        title: 'Error Saving Reading',
        description: 'Could not record the reading. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getIconForMeterType = (type: Meter['type']) => {
      switch(type) {
          case 'unit': return <Building className="h-4 w-4 text-muted-foreground mr-2" />;
          case 'building_common': return <Building className="h-4 w-4 text-muted-foreground mr-2" />; // Could use a different icon?
          case 'complex_common': return <MapPin className="h-4 w-4 text-muted-foreground mr-2" />;
          default: return <Zap className="h-4 w-4 text-muted-foreground mr-2" />;
      }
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
                    <Select onValueChange={field.onChange} value={field.value || ''}> {/* Ensure value is controlled */}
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
                     {selectedMeter ? ( // Check if selectedMeter object exists
                        selectedMeter.lastReading !== undefined && selectedMeter.lastReadingDate ? (
                           <FormDescription>
                                Last recorded: <span className="font-medium">{selectedMeter.lastReading.toLocaleString()} kWh</span> on <span className="font-medium">{format(new Date(selectedMeter.lastReadingDate), 'P')}</span>
                           </FormDescription>
                        ) : selectedMeter.lastReading !== undefined ? (
                            <FormDescription>
                                Last recorded: <span className="font-medium">{selectedMeter.lastReading.toLocaleString()} kWh</span> (Date unknown)
                            </FormDescription>
                        ) : (
                            <FormDescription>No previous reading recorded for this meter.</FormDescription>
                        )
                      ) : field.value ? ( // Handle case where meter is selected but object not found (shouldn't happen with mock)
                         <FormDescription className="text-destructive">Error: Could not find details for selected meter.</FormDescription>
                      ) : (
                         <FormDescription>Please select a meter to view its last reading.</FormDescription>
                      )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="readingValue"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Meter Reading (kWh)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 12345" {...field} disabled={!selectedMeterId} />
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
                      The date when the meter reading was taken. Defaults to today.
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
              <Button type="submit" disabled={isLoading || !selectedMeterId}>
                {isLoading ? (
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
