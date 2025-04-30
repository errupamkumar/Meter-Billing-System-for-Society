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
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { CalendarIcon, Save, Building } from 'lucide-react';

// Mock data structure for apartments (replace with API call)
interface Apartment {
  id: string;
  number: string;
  lastReading?: number; // Optional: show last reading for context
}

const mockApartments: Apartment[] = [
  { id: 'apt101', number: 'Apt 101', lastReading: 12050 },
  { id: 'apt102', number: 'Apt 102', lastReading: 8765 },
  { id: 'bldgB205', number: 'Building B, Apt 205', lastReading: 21340 },
  { id: 'c10', number: 'Cottage 10' },
];

const readingSchema = z.object({
  apartmentId: z.string({ required_error: 'Please select an apartment.' }),
  readingValue: z.coerce
    .number()
    .int({ message: 'Reading must be a whole number.' })
    .positive({ message: 'Reading must be a positive number.' }),
  readingDate: z.date({ required_error: 'Please select the reading date.' }),
  notes: z.string().optional(),
}).refine(data => {
    // Optional: Add validation against last reading if available
    const selectedApt = mockApartments.find(apt => apt.id === data.apartmentId);
    if (selectedApt?.lastReading && data.readingValue < selectedApt.lastReading) {
        // This is a simple check; more complex logic might be needed
        // Consider allowing lower readings if meter was replaced, etc.
        // This refine needs access to lastReading, which might require fetching it
        // when the apartment is selected. For simplicity, this example doesn't
        // block submission but you could add a custom error path.
        console.warn("Current reading is lower than the previous one.");
    }
    return true; // Or return false to block submission
}/*, { // If returning false, add path and message
    message: "Reading cannot be lower than the previous reading.",
    path: ["readingValue"],
}*/);


type ReadingFormValues = z.infer<typeof readingSchema>;

// Mock function to save reading (replace with actual API call)
const saveReading = async (values: ReadingFormValues): Promise<boolean> => {
  console.log('Saving reading:', values);
  await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API delay
  // Check if reading is lower than last (simple example)
  const selectedApt = mockApartments.find(apt => apt.id === values.apartmentId);
   if (selectedApt?.lastReading && values.readingValue < selectedApt.lastReading) {
       toast({
         title: "Potential Issue Detected",
         description: `Reading (${values.readingValue}) is lower than the previous reading (${selectedApt.lastReading}). Submitted with a flag.`,
         variant: "default", // Use default or a custom variant for warnings
         duration: 5000,
       });
       // Potentially add a 'flagged' property to the saved data
       // saveReadingToApi({...values, flagged: true});
   }
  // Assume success for now
  return true;
}

export default function StaffEnterReadingPage() {
  const [isLoading, setIsLoading] = useState(false);
  // In a real app, fetch apartments via React Query or useEffect
  const [apartments] = useState<Apartment[]>(mockApartments);

  const form = useForm<ReadingFormValues>({
    resolver: zodResolver(readingSchema),
    defaultValues: {
      apartmentId: undefined,
      readingValue: undefined,
      readingDate: new Date(), // Default to today
      notes: '',
    },
  });

   const selectedApartmentId = form.watch("apartmentId");
   const selectedApartment = apartments.find(apt => apt.id === selectedApartmentId);


  const onSubmit = async (values: ReadingFormValues) => {
    setIsLoading(true);
     // Double-check reading value against last known reading before submission
     if (selectedApartment?.lastReading && values.readingValue < selectedApartment.lastReading) {
       // Could show a confirmation dialog here instead of just a warning toast
       console.warn(`Submitting reading ${values.readingValue} which is lower than last ${selectedApartment.lastReading}`);
     }

    try {
      const success = await saveReading(values);
      if (success) {
        toast({
          title: 'Reading Saved',
          description: `Meter reading for ${selectedApartment?.number} has been recorded.`,
        });
        form.reset(); // Reset form after successful submission
         // Optionally reset date to today
        form.setValue('readingDate', new Date());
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

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Enter Meter Reading</h1>

      <Card className="max-w-2xl mx-auto">
         <CardHeader>
            <CardTitle>New Reading Entry</CardTitle>
            <CardDescription>Select an apartment and enter the current meter reading.</CardDescription>
         </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="apartmentId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Apartment</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select an apartment..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {apartments.map((apt) => (
                          <SelectItem key={apt.id} value={apt.id}>
                             <div className="flex items-center gap-2">
                                <Building className="h-4 w-4 text-muted-foreground" />
                                {apt.number}
                             </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                     {selectedApartment?.lastReading && (
                        <FormDescription>
                          Last recorded reading: {selectedApartment.lastReading.toLocaleString()} kWh
                        </FormDescription>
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
                    <FormLabel>Meter Reading (kWh)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="e.g., 12345" {...field} />
                    </FormControl>
                    <FormDescription>
                      Enter the value displayed on the electric meter.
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
                          >
                            {field.value ? (
                              format(field.value, "PPP")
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
                      The date when the meter reading was taken.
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
                      <Input placeholder="e.g., Meter access issue, estimated reading" {...field} />
                    </FormControl>
                    <FormDescription>
                      Add any relevant notes about this reading.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />


              <Button type="submit" disabled={isLoading || !selectedApartmentId} className="w-full">
                {isLoading ? (
                   <div className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-primary" />
                    <span>Saving...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Save />
                    <span>Save Reading</span>
                   </div>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
