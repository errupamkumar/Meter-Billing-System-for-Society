// @ts-nocheck
'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
   Select,
   SelectContent,
   SelectItem,
   SelectTrigger,
   SelectValue,
 } from "@/components/ui/select";
import { MoreHorizontal, PlusCircle, Trash2, Edit, Zap, Building, Home, MapPin, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
 import {
   AlertDialog,
   AlertDialogAction,
   AlertDialogCancel,
   AlertDialogContent,
   AlertDialogDescription,
   AlertDialogFooter,
   AlertDialogHeader,
   AlertDialogTitle,
   AlertDialogTrigger,
 } from "@/components/ui/alert-dialog";
  import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
   DialogTrigger,
   DialogClose
 } from "@/components/ui/dialog";
  import {
   Form,
   FormControl,
   FormField,
   FormItem,
   FormLabel,
   FormMessage,
 } from "@/components/ui/form";
 import { useForm } from "react-hook-form";
 import { zodResolver } from "@hookform/resolvers/zod";
 import * as z from "zod";
 import { toast } from '@/hooks/use-toast';
 import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
 import type { MeterDto } from '@/types/dto';
 import type { UnitLookupDto, BuildingLookupDto, ComplexLookupDto } from '@/types/dto/lookup'; // Import lookup DTOs
 import { format, parseISO, isValid } from 'date-fns';

// --- Form Schema ---
const meterFormSchema = z.object({
    id: z.string().min(1, { message: "Meter ID (Serial Number) is required." }), // Meter ID is now the serial number
    type: z.enum(['UNIT', 'BUILDING_COMMON', 'COMPLEX_COMMON'], { required_error: "Meter type is required." }),
    utilityType: z.enum(['ELECTRICITY', 'WATER', 'GAS', 'BTU', 'OTHER']).optional(),
    locationDescription: z.string().min(3, { message: "Location description must be at least 3 characters." }),
    // Conditional owner fields - one of these must be present based on 'type'
    unitId: z.string().optional(),
    buildingIdForMeter: z.string().optional(), // Renamed to avoid conflict with meter.buildingId from DTO
    complexIdForMeter: z.string().optional(), // Renamed to avoid conflict
}).refine(data => {
    if (data.type === 'UNIT' && !data.unitId) return false;
    if (data.type === 'BUILDING_COMMON' && !data.buildingIdForMeter) return false;
    if (data.type === 'COMPLEX_COMMON' && !data.complexIdForMeter) return false;
    return true;
}, {
    message: "Please select the appropriate owner (Unit, Building, or Complex) based on the meter type.",
    // Path can be made more specific if needed, e.g., by checking data.type
    path: ["unitId"], // General path, specific error can be handled in UI
});

type MeterFormValues = z.infer<typeof meterFormSchema>;

// DTO for Create (matches backend CreateMeterRequestDto)
interface CreateMeterRequestDto {
    id: string; // Serial number
    type: 'UNIT' | 'BUILDING_COMMON' | 'COMPLEX_COMMON';
    utilityType?: 'ELECTRICITY' | 'WATER' | 'GAS' | 'BTU' | 'OTHER';
    locationDescription: string;
    unitId?: string;
    buildingId?: string;
    complexId?: string;
}
// DTO for Update (matches backend UpdateMeterRequestDto)
interface UpdateMeterRequestDto {
    // id is path variable
    type: 'UNIT' | 'BUILDING_COMMON' | 'COMPLEX_COMMON';
    utilityType?: 'ELECTRICITY' | 'WATER' | 'GAS' | 'BTU' | 'OTHER';
    locationDescription: string;
    unitId?: string;
    buildingId?: string;
    complexId?: string;
}


// --- React Query Functions ---

const fetchMeters = async (): Promise<MeterDto[]> => {
    console.log("Fetching meters...");
    const { data } = await api.get<MeterDto[]>('/meters');
    console.log(`Fetched ${data.length} meters.`);
    return data;
};

const fetchUnitsLookup = async (): Promise<UnitLookupDto[]> => {
    const { data } = await api.get<UnitLookupDto[]>('/lookup/units');
    return data;
};
const fetchBuildingsLookup = async (): Promise<BuildingLookupDto[]> => {
    const { data } = await api.get<BuildingLookupDto[]>('/lookup/buildings');
    return data;
};
const fetchComplexesLookup = async (): Promise<ComplexLookupDto[]> => {
    const { data } = await api.get<ComplexLookupDto[]>('/lookup/complexes');
    return data;
};

const deleteMeter = async (meterId: string): Promise<void> => {
    console.log(`Deleting meter ${meterId} via API...`);
    await api.delete(`/meters/${meterId}`);
    console.log(`Meter ${meterId} deleted successfully.`);
};

const createMeter = async (meterData: CreateMeterRequestDto): Promise<MeterDto> => {
    const { data } = await api.post<MeterDto>('/meters', meterData);
    return data;
};

const updateMeter = async (payload: {id: string, data: UpdateMeterRequestDto}): Promise<MeterDto> => {
    const {id, data} = payload;
    const response = await api.put<MeterDto>(`/meters/${id}`, data);
    return response.data;
};


export default function AdminMetersPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMeter, setEditingMeter] = useState<MeterDto | null>(null);

  const form = useForm<MeterFormValues>({
    resolver: zodResolver(meterFormSchema),
    defaultValues: {
        id: '',
        type: undefined,
        utilityType: 'ELECTRICITY',
        locationDescription: '',
        unitId: undefined,
        buildingIdForMeter: undefined,
        complexIdForMeter: undefined,
    },
  });

  // --- Data Fetching ---
  const { data: meters = [], isLoading, error } = useQuery<MeterDto[]>({
    queryKey: ['meters'],
    queryFn: fetchMeters,
  });

  const { data: unitsLookup = [], isLoading: isLoadingUnits } = useQuery<UnitLookupDto[]>({ queryKey: ['unitsLookupMeterForm'], queryFn: fetchUnitsLookup });
  const { data: buildingsLookup = [], isLoading: isLoadingBuildings } = useQuery<BuildingLookupDto[]>({ queryKey: ['buildingsLookupMeterForm'], queryFn: fetchBuildingsLookup });
  const { data: complexesLookup = [], isLoading: isLoadingComplexes } = useQuery<ComplexLookupDto[]>({ queryKey: ['complexesLookupMeterForm'], queryFn: fetchComplexesLookup });


   const deleteMutation = useMutation({
     mutationFn: deleteMeter,
     onSuccess: (_, meterId) => {
       toast({ title: "Meter Deleted", description: "The meter record has been removed." });
       queryClient.invalidateQueries({ queryKey: ['meters'] });
     },
     onError: (error: any, meterId) => {
       console.error(`Error deleting meter ${meterId}:`, error);
       toast({ title: 'Error Deleting Meter', description: error.response?.data?.message || error.message || 'Could not remove the meter.', variant: 'destructive' });
     },
   });

   const createMutation = useMutation({
        mutationFn: createMeter,
        onSuccess: () => {
            toast({ title: 'Meter Created Successfully' });
            queryClient.invalidateQueries({ queryKey: ['meters'] });
            setIsModalOpen(false);
            form.reset();
        },
        onError: (error: any) => {
            toast({ title: 'Error Creating Meter', description: error.response?.data?.message || error.message, variant: 'destructive' });
        },
   });

    const updateMutation = useMutation({
        mutationFn: updateMeter,
        onSuccess: () => {
            toast({ title: 'Meter Updated Successfully' });
            queryClient.invalidateQueries({ queryKey: ['meters'] });
            setIsModalOpen(false);
            form.reset();
            setEditingMeter(null);
        },
        onError: (error: any) => {
            toast({ title: 'Error Updating Meter', description: error.response?.data?.message || error.message, variant: 'destructive' });
        },
    });

  const filteredMeters = meters.filter(meter =>
     meter.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
     meter.locationDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
     (meter.ownerId && meter.ownerId.toLowerCase().includes(searchTerm.toLowerCase())) ||
     (meter.unitNumber && meter.unitNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
     (meter.buildingName && meter.buildingName.toLowerCase().includes(searchTerm.toLowerCase())) ||
     (meter.complexName && meter.complexName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

   const getIconForMeterType = (type: MeterDto['type']) => { /* ... */ };
   const getBadgeForMeterType = (type: MeterDto['type']) => { /* ... */ };
   const formatDateSafe = (dateString: string | undefined | null) => { /* ... */ };


    const handleAddMeter = () => {
        setEditingMeter(null);
        form.reset({
            id: '',
            type: undefined,
            utilityType: 'ELECTRICITY',
            locationDescription: '',
            unitId: undefined,
            buildingIdForMeter: undefined,
            complexIdForMeter: undefined,
        });
        setIsModalOpen(true);
    };

    const handleEditMeter = (meter: MeterDto) => {
        setEditingMeter(meter);
        form.reset({
            id: meter.id, // Meter ID (serial)
            type: meter.type,
            utilityType: meter.utilityType ?? 'ELECTRICITY',
            locationDescription: meter.locationDescription,
            // Set correct ownerId based on meter type for the form
            unitId: meter.type === 'UNIT' ? meter.ownerId : undefined,
            buildingIdForMeter: meter.type === 'BUILDING_COMMON' ? meter.ownerId : undefined,
            complexIdForMeter: meter.type === 'COMPLEX_COMMON' ? meter.ownerId : undefined,
        });
        setIsModalOpen(true);
    };

   const onSubmit = (values: MeterFormValues) => {
       const commonPayload = {
            type: values.type,
            utilityType: values.utilityType,
            locationDescription: values.locationDescription,
            unitId: values.type === 'UNIT' ? values.unitId : undefined,
            buildingId: values.type === 'BUILDING_COMMON' ? values.buildingIdForMeter : undefined,
            complexId: values.type === 'COMPLEX_COMMON' ? values.complexIdForMeter : undefined,
       };

       if (editingMeter) {
            // Update existing meter
            const updatePayload: UpdateMeterRequestDto = commonPayload;
            updateMutation.mutate({id: editingMeter.id, data: updatePayload });
       } else {
            // Create new meter
            const createPayload: CreateMeterRequestDto = {
                id: values.id, // This is the serial number
                ...commonPayload,
            };
            createMutation.mutate(createPayload);
       }
   };

   const selectedMeterType = form.watch("type");


   if (isLoading) { /* ... loading UI ... */ }
   if (error) { /* ... error UI ... */ }

   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Zap /> Manage Meters</h1>
         <div className="flex gap-2">
           <Button onClick={handleAddMeter}>
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Meter
           </Button>
         </div>
      </div>

       <Input
          placeholder="Search by Meter ID, Location, Owner..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-md"
        />

       <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Meter ID (Serial)</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Owner / Location</TableHead>
               <TableHead>Last Reading</TableHead>
               <TableHead>Last Reading Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredMeters.length > 0 ? (
              filteredMeters.map((meter) => (
                <TableRow key={meter.id}>
                  <TableCell className="font-medium font-mono">{meter.id}</TableCell>
                  <TableCell>{getBadgeForMeterType(meter.type)}</TableCell>
                   <TableCell>
                      <div className="flex items-center gap-2 text-sm">
                         {getIconForMeterType(meter.type)}
                         <div>
                            {meter.locationDescription}
                            <div className="text-xs text-muted-foreground">
                                Owner: {meter.unitNumber ? `Unit ${meter.unitNumber}` : meter.buildingName ? `Bldg: ${meter.buildingName}` : meter.complexName ? `Cmplx: ${meter.complexName}`: meter.ownerId || 'N/A'}
                            </div>
                         </div>
                      </div>
                   </TableCell>
                   <TableCell>{meter.lastReading !== undefined && meter.lastReading !== null ? parseFloat(meter.lastReading.toString()).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 }) : 'N/A'}</TableCell>
                   <TableCell>{formatDateSafe(meter.lastReadingDate)}</TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                       <DropdownMenu>
                         <DropdownMenuTrigger asChild>
                           <Button variant="ghost" className="h-8 w-8 p-0" disabled={deleteMutation.isPending && deleteMutation.variables === meter.id}>
                             <span className="sr-only">Open menu</span>
                             <MoreHorizontal className="h-4 w-4" />
                           </Button>
                         </DropdownMenuTrigger>
                         <DropdownMenuContent align="end">
                           <DropdownMenuLabel>Actions</DropdownMenuLabel>
                           <DropdownMenuItem onClick={() => handleEditMeter(meter)}>
                             <Edit className="mr-2 h-4 w-4" /> Edit Details
                           </DropdownMenuItem>
                           <DropdownMenuSeparator />
                           <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10">
                                <Trash2 className="mr-2 h-4 w-4" /> Delete Meter
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                         </DropdownMenuContent>
                       </DropdownMenu>
                       <AlertDialogContent>
                         <AlertDialogHeader>
                           <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                           <AlertDialogDescription>
                             This action cannot be undone. This will permanently delete the meter record
                             with ID <span className="font-semibold font-mono">{meter.id}</span> ({meter.locationDescription}). Associated readings will also be affected.
                           </AlertDialogDescription>
                         </AlertDialogHeader>
                         <AlertDialogFooter>
                           <AlertDialogCancel>Cancel</AlertDialogCancel>
                           <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => deleteMutation.mutate(meter.id)}
                              disabled={deleteMutation.isPending && deleteMutation.variables === meter.id}
                            >
                             {deleteMutation.isPending && deleteMutation.variables === meter.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                             Delete Meter
                           </AlertDialogAction>
                         </AlertDialogFooter>
                       </AlertDialogContent>
                     </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            ) : ( <TableRow><TableCell colSpan={6} className="h-24 text-center">No meters found.</TableCell></TableRow> )}
          </TableBody>
        </Table>
      </div>
      
       {/* Add/Edit Modal */}
       <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="sm:max-w-lg">
             <DialogHeader>
                <DialogTitle>{editingMeter ? 'Edit Meter' : 'Add New Meter'}</DialogTitle>
                <DialogDescription>
                   {editingMeter ? 'Update the details for this meter.' : 'Enter the details for the new meter.'}
                </DialogDescription>
             </DialogHeader>
             <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                   <FormField
                      control={form.control}
                      name="id"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Meter ID (Serial Number)</FormLabel>
                            <FormControl>
                               <Input placeholder="e.g., SN123456" {...field} disabled={!!editingMeter} />
                            </FormControl>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                    <FormField
                      control={form.control}
                      name="locationDescription"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Location Description</FormLabel>
                            <FormControl>
                               <Input placeholder="e.g., Unit 101 Main, Bldg A Staircase" {...field} />
                            </FormControl>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Meter Type</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ''}>
                               <FormControl>
                                  <SelectTrigger><SelectValue placeholder="Select meter type..." /></SelectTrigger>
                               </FormControl>
                               <SelectContent>
                                  <SelectItem value="UNIT">Unit Specific</SelectItem>
                                  <SelectItem value="BUILDING_COMMON">Building Common Area</SelectItem>
                                  <SelectItem value="COMPLEX_COMMON">Complex Common Area</SelectItem>
                               </SelectContent>
                            </Select>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                    <FormField
                      control={form.control}
                      name="utilityType"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Utility</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || 'ELECTRICITY'}>
                               <FormControl>
                                  <SelectTrigger><SelectValue placeholder="Select utility..." /></SelectTrigger>
                               </FormControl>
                               <SelectContent>
                                  <SelectItem value="ELECTRICITY">Electricity</SelectItem>
                                  <SelectItem value="WATER">Water</SelectItem>
                                  <SelectItem value="GAS">Gas</SelectItem>
                                  <SelectItem value="BTU">BTU (Heating/Cooling)</SelectItem>
                                  <SelectItem value="OTHER">Other</SelectItem>
                               </SelectContent>
                            </Select>
                            <FormMessage />
                         </FormItem>
                      )}
                   />

                   {/* Conditional Owner Selection */}
                   {selectedMeterType === 'UNIT' && (
                        <FormField
                            control={form.control}
                            name="unitId"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Associated Unit</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value || ''} disabled={isLoadingUnits}>
                                    <FormControl><SelectTrigger><SelectValue placeholder={isLoadingUnits ? "Loading units..." : "Select unit..."} /></SelectTrigger></FormControl>
                                    <SelectContent>
                                    {unitsLookup.map(u => <SelectItem key={u.id} value={u.id}>{u.number} {u.residentName ? `(${u.residentName})` : ''}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                   )}
                    {selectedMeterType === 'BUILDING_COMMON' && (
                        <FormField
                            control={form.control}
                            name="buildingIdForMeter"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Associated Building</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value || ''} disabled={isLoadingBuildings}>
                                    <FormControl><SelectTrigger><SelectValue placeholder={isLoadingBuildings ? "Loading buildings..." : "Select building..."} /></SelectTrigger></FormControl>
                                    <SelectContent>
                                    {buildingsLookup.map(b => <SelectItem key={b.id} value={b.id}>{b.name} {b.type ? `(${b.type})` : ''}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                   )}
                   {selectedMeterType === 'COMPLEX_COMMON' && (
                        <FormField
                            control={form.control}
                            name="complexIdForMeter"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Associated Complex</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value || ''} disabled={isLoadingComplexes}>
                                    <FormControl><SelectTrigger><SelectValue placeholder={isLoadingComplexes ? "Loading complexes..." : "Select complex..."} /></SelectTrigger></FormControl>
                                    <SelectContent>
                                    {complexesLookup.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                   )}

                   <DialogFooter>
                      <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                      <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                         {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                         {editingMeter ? 'Save Changes' : 'Create Meter'}
                      </Button>
                   </DialogFooter>
                </form>
             </Form>
          </DialogContent>
       </Dialog>
    </div>
  );
}
