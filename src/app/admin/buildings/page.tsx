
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
import { MoreHorizontal, PlusCircle, Trash2, Edit, Building as BuildingIcon, Home, Loader2, Zap } from "lucide-react";
 import {
   AlertDialog,
   AlertDialogAction,
   AlertDialogCancel,
   AlertDialogContent,
   AlertDialogDescription,
   AlertDialogFooter,
   AlertDialogHeader,
   AlertDialogTitle,
   AlertDialogTrigger
 } from "@/components/ui/alert-dialog";
 import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
   DialogClose
 } from "@/components/ui/dialog";
 import {
   Select,
   SelectContent,
   SelectItem,
   SelectTrigger,
   SelectValue,
 } from "@/components/ui/select";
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
 import { Badge } from '@/components/ui/badge';
 import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
 import type { BuildingDto as BackendBuildingDto } from '@/types/dto';
 import type { ComplexLookupDto as BackendComplexDto } from '@/types/dto/lookup';

// --- Form Schema ---
const buildingFormSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(2, { message: "Building name must be at least 2 characters." }),
    type: z.string().optional().nullable(), // Allow type to be null for 'None' option
    housingComplexId: z.string({ required_error: "Please select a Housing Complex." }).min(1, { message: "Housing Complex is required." }),
    meterCapacityWatts: z.coerce.number().int().positive({ message: "Meter capacity must be a positive integer." }).optional().nullable(),
});

type BuildingFormValues = z.infer<typeof buildingFormSchema>;

// --- DTOs for Backend Interaction ---
interface CreateBuildingDto {
    name: string;
    type?: string | null;
    housingComplexId: string;
    meterCapacityWatts?: number | null;
}
interface UpdateBuildingDto extends CreateBuildingDto {
    id: string;
}


// --- React Query Functions ---

const fetchBuildings = async (): Promise<BackendBuildingDto[]> => {
    console.log("Fetching buildings...");
    const { data } = await api.get<BackendBuildingDto[]>('/buildings');
    console.log(`Fetched ${data.length} buildings.`);
    return data;
};

const fetchComplexes = async (): Promise<BackendComplexDto[]> => {
    console.log("Fetching complexes lookup...");
    const { data } = await api.get<BackendComplexDto[]>('/lookup/complexes');
    console.log(`Fetched ${data.length} complexes.`);
    return data;
};

const deleteBuilding = async (buildingId: string): Promise<void> => {
    console.log(`Deleting building ${buildingId} via API...`);
    await api.delete(`/buildings/${buildingId}`);
    console.log(`Building ${buildingId} deleted successfully.`);
};

const createBuilding = async (buildingData: CreateBuildingDto): Promise<BackendBuildingDto> => {
    console.log("Creating new building:", buildingData);
    const { data } = await api.post<BackendBuildingDto>('/buildings', buildingData);
    console.log("Building created:", data);
    return data;
};

const updateBuilding = async (buildingData: UpdateBuildingDto): Promise<BackendBuildingDto> => {
    console.log(`Updating building ${buildingData.id}:`, buildingData);
    if (!buildingData.id) {
        throw new Error("Cannot update building without an ID.");
    }
    const { data } = await api.put<BackendBuildingDto>(`/buildings/${buildingData.id}`, buildingData);
    console.log("Building updated:", data);
    return data;
};


const buildingTypes = ['Flats', 'Bungalow', 'Duplex', 'Villa', 'Commercial', 'Other'];


export default function AdminBuildingsPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState<BackendBuildingDto | null>(null);


   const form = useForm<BuildingFormValues>({
     resolver: zodResolver(buildingFormSchema),
     defaultValues: {
       id: undefined,
       name: '',
       type: null,
       housingComplexId: undefined,
       meterCapacityWatts: null,
     },
   });

  const { data: buildings = [], isLoading: isLoadingBuildings, error: buildingsError } = useQuery<BackendBuildingDto[]>({
    queryKey: ['buildings'],
    queryFn: fetchBuildings,
  });

  const { data: complexes = [], isLoading: isLoadingComplexes } = useQuery<BackendComplexDto[]>({
     queryKey: ['complexesLookup'],
     queryFn: fetchComplexes,
     staleTime: Infinity,
   });

   const deleteMutation = useMutation({
     mutationFn: deleteBuilding,
     onSuccess: (_, buildingId) => {
       toast({ title: "Building Deleted", description: "The building record has been removed." });
       queryClient.invalidateQueries({ queryKey: ['buildings'] });
     },
     onError: (error: any, buildingId) => {
       console.error(`Error deleting building ${buildingId}:`, error);
       toast({
         title: 'Error Deleting Building',
         description: error.response?.data?.message || error.message || 'Could not remove the building.',
         variant: 'destructive',
       });
     },
   });

   const createOrUpdateMutation = useMutation({
        mutationFn: (data: BuildingFormValues) => {
            const payload: CreateBuildingDto | UpdateBuildingDto = {
                name: data.name,
                type: data.type || null,
                housingComplexId: data.housingComplexId!,
                meterCapacityWatts: data.meterCapacityWatts || null,
            };
            if (data.id) {
                (payload as UpdateBuildingDto).id = data.id;
                return updateBuilding(payload as UpdateBuildingDto);
            }
            return createBuilding(payload as CreateBuildingDto);
        },
        onSuccess: () => {
            const action = editingBuilding ? 'Updated' : 'Created';
            toast({ title: `Building ${action} Successfully` });
            queryClient.invalidateQueries({ queryKey: ['buildings'] });
            setIsModalOpen(false);
            form.reset();
            setEditingBuilding(null);
        },
        onError: (error: any) => {
            const action = editingBuilding ? 'Updating' : 'Creating';
            console.error(`Error ${action.toLowerCase()} building:`, error);
            toast({
                title: `Error ${action} Building`,
                description: error.response?.data?.message || error.message || 'Please check the details and try again.',
                variant: 'destructive',
            });
        },
    });


  const filteredBuildings = buildings.filter(bldg =>
     bldg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
     (bldg.housingComplexName && bldg.housingComplexName.toLowerCase().includes(searchTerm.toLowerCase())) ||
     (bldg.type && bldg.type.toLowerCase().includes(searchTerm.toLowerCase()))
  );

   const handleAddBuilding = () => {
       setEditingBuilding(null);
       form.reset({
           id: undefined,
           name: '',
           type: null,
           housingComplexId: undefined,
           meterCapacityWatts: null,
       });
       setIsModalOpen(true);
   };

   const handleEditBuilding = (building: BackendBuildingDto) => {
       setEditingBuilding(building);
       form.reset({
            id: building.id,
            name: building.name,
            type: building.type ?? null,
            housingComplexId: building.housingComplexId,
            meterCapacityWatts: building.meterCapacityWatts ?? null,
       });
       setIsModalOpen(true);
   };

    const onSubmit = (values: BuildingFormValues) => {
      console.log("Form submitted:", values);
      createOrUpdateMutation.mutate(values);
   };


   if (isLoadingBuildings || isLoadingComplexes) {
      return (
        <div className="space-y-6">
          <h1 className="text-3xl font-bold flex items-center gap-2"><BuildingIcon /> Manage Buildings</h1>
          <Card>
            <CardHeader>
              <CardTitle>Loading Data...</CardTitle>
            </CardHeader>
            <CardContent>
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </CardContent>
          </Card>
        </div>
      );
    }

    if (buildingsError) {
         return (
             <div className="space-y-6">
                 <h1 className="text-3xl font-bold flex items-center gap-2"><BuildingIcon /> Manage Buildings</h1>
                 <Card className="border-destructive">
                     <CardHeader><CardTitle className="text-destructive">Error Loading Buildings</CardTitle></CardHeader>
                     <CardContent><p>Could not load building data. Please try again later. Error: {(buildingsError as Error).message}</p></CardContent>
                 </Card>
             </div>
         );
     }

   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><BuildingIcon /> Manage Buildings</h1>
         <div className="flex gap-2">
           <Button onClick={handleAddBuilding}>
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Building
           </Button>
         </div>
      </div>

       <Input
          placeholder="Search by name, complex, or type..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm"
        />

       <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Building Name</TableHead>
              <TableHead>Housing Complex</TableHead>
              <TableHead>Building Type</TableHead>
              <TableHead>Meter Capacity (Watts)</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredBuildings.length > 0 ? (
              filteredBuildings.map((bldg) => (
                <TableRow key={bldg.id}>
                  <TableCell className="font-medium">{bldg.name}</TableCell>
                  <TableCell>
                     <div className="flex items-center gap-2">
                        <Home className="h-4 w-4 text-muted-foreground"/>
                        {bldg.housingComplexName || <span className="text-muted-foreground italic">Unknown Complex</span>}
                     </div>
                  </TableCell>
                   <TableCell>
                      {bldg.type ? <Badge variant="secondary">{bldg.type}</Badge> : <span className="text-muted-foreground">N/A</span>}
                   </TableCell>
                   <TableCell>
                     {bldg.meterCapacityWatts ? (
                        <span className="flex items-center gap-1">
                            <Zap className="h-3 w-3 text-amber-500"/>
                            {bldg.meterCapacityWatts.toLocaleString()} W
                        </span>
                     ) : (
                        <span className="text-muted-foreground">N/A</span>
                     )}
                   </TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                       <DropdownMenu>
                         <DropdownMenuTrigger asChild>
                           <Button variant="ghost" className="h-8 w-8 p-0" disabled={deleteMutation.isPending && deleteMutation.variables === bldg.id}>
                             <span className="sr-only">Open menu</span>
                             <MoreHorizontal className="h-4 w-4" />
                           </Button>
                         </DropdownMenuTrigger>
                         <DropdownMenuContent align="end">
                           <DropdownMenuLabel>Actions</DropdownMenuLabel>
                           <DropdownMenuItem
                              onClick={() => handleEditBuilding(bldg)}
                           >
                             <Edit className="mr-2 h-4 w-4" />
                             Edit Details
                           </DropdownMenuItem>
                           <DropdownMenuSeparator />
                           <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Building
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                         </DropdownMenuContent>
                       </DropdownMenu>

                       <AlertDialogContent>
                         <AlertDialogHeader>
                           <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                           <AlertDialogDescription>
                             This action cannot be undone. This will permanently delete the building record
                             for <span className="font-semibold">{bldg.name}</span> in complex {bldg.housingComplexName || bldg.housingComplexId}. Associated units and meters will also be affected or orphaned.
                           </AlertDialogDescription>
                         </AlertDialogHeader>
                         <AlertDialogFooter>
                           <AlertDialogCancel>Cancel</AlertDialogCancel>
                           <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => deleteMutation.mutate(bldg.id)}
                              disabled={deleteMutation.isPending && deleteMutation.variables === bldg.id}
                            >
                             {deleteMutation.isPending && deleteMutation.variables === bldg.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                             Delete Building
                           </AlertDialogAction>
                         </AlertDialogFooter>
                       </AlertDialogContent>
                     </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  No buildings found matching your criteria.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

       <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="sm:max-w-[425px]">
             <DialogHeader>
                <DialogTitle>{editingBuilding ? 'Edit Building' : 'Add New Building'}</DialogTitle>
                <DialogDescription>
                   {editingBuilding ? 'Update the details for this building.' : 'Enter the details for the new building.'}
                </DialogDescription>
             </DialogHeader>
             <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                   <input type="hidden" {...form.register("id")} />

                   <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Building Name</FormLabel>
                            <FormControl>
                               <Input placeholder="e.g., Tower A, Block C" {...field} />
                            </FormControl>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                   <FormField
                      control={form.control}
                      name="housingComplexId"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Housing Complex</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ''} disabled={isLoadingComplexes}>
                               <FormControl>
                                  <SelectTrigger>
                                     <SelectValue placeholder={isLoadingComplexes ? "Loading complexes..." : "Select a complex..."} />
                                  </SelectTrigger>
                               </FormControl>
                               <SelectContent>
                                  {complexes.map((complex) => (
                                     <SelectItem key={complex.id} value={complex.id}>
                                        {complex.name}
                                     </SelectItem>
                                  ))}
                               </SelectContent>
                            </Select>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                   <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                            <FormLabel>Building Type (Optional)</FormLabel>
                             <Select onValueChange={(value) => field.onChange(value === 'NONE' ? null : value)} value={field.value ?? 'NONE'}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select Building Type..." /></SelectTrigger></FormControl>
                            <SelectContent>
                                 <SelectItem value="NONE">None</SelectItem>
                                {buildingTypes.map(type => (
                                <SelectItem key={type} value={type}>{type}</SelectItem>
                                ))}
                            </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                      )}
                   />
                   <FormField
                      control={form.control}
                      name="meterCapacityWatts"
                      render={({ field: {value, onChange, ...restField} }) => ( // Destructure value from field for proper handling
                         <FormItem>
                            <FormLabel>Meter Capacity (Watts - Optional)</FormLabel>
                            <FormControl>
                               <Input 
                                type="number" 
                                placeholder="e.g., 750, 1000, 2000" 
                                value={value === null || value === undefined ? '' : String(value)} // Handle null/undefined for input
                                onChange={e => {
                                    const numVal = e.target.value === '' ? null : parseInt(e.target.value, 10);
                                    onChange(numVal);
                                }}
                                {...restField}
                               />
                            </FormControl>
                            <FormMessage />
                         </FormItem>
                      )}
                   />


                   <DialogFooter>
                      <DialogClose asChild>
                         <Button type="button" variant="outline">Cancel</Button>
                      </DialogClose>
                      <Button type="submit" disabled={createOrUpdateMutation.isPending}>
                         {createOrUpdateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                         {editingBuilding ? 'Save Changes' : 'Create Building'}
                      </Button>
                   </DialogFooter>
                </form>
             </Form>
          </DialogContent>
       </Dialog>
    </div>
  );
}

