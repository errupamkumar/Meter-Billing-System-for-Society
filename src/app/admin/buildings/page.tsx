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
import { MoreHorizontal, PlusCircle, Trash2, Edit, Building as BuildingIcon, Home, Loader2 } from "lucide-react";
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
 // Use the more detailed DTO from backend
 import type { BuildingDto as BackendBuildingDto } from '@/types/dto';
 import type { ComplexLookupDto as BackendComplexDto } from '@/types/dto/lookup'; // Use lookup for complexes

// --- Form Schema ---
const buildingFormSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(2, { message: "Building name must be at least 2 characters." }),
    type: z.string().optional(), // Type is optional
    housingComplexId: z.string({ required_error: "Please select a Housing Complex." }).min(1, { message: "Housing Complex is required." }),
});

type BuildingFormValues = z.infer<typeof buildingFormSchema>;

// --- DTOs for Backend Interaction ---
// DTO for creating a new building
interface CreateBuildingDto {
    name: string;
    type?: string | null;
    housingComplexId: string;
}
// DTO for updating an existing building
interface UpdateBuildingDto extends CreateBuildingDto {
    id: string;
}


// --- React Query Functions ---

const fetchBuildings = async (): Promise<BackendBuildingDto[]> => {
    console.log("Fetching buildings...");
    // Use the correct endpoint for all buildings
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
    // Use the correct endpoint for deleting a specific building
    await api.delete(`/buildings/${buildingId}`);
    console.log(`Building ${buildingId} deleted successfully.`);
};

const createBuilding = async (buildingData: BuildingFormValues): Promise<BackendBuildingDto> => {
    console.log("Creating new building:", buildingData);
    const payload: CreateBuildingDto = {
        name: buildingData.name,
        type: buildingData.type || null, // Send null if empty
        housingComplexId: buildingData.housingComplexId!,
    };
    const { data } = await api.post<BackendBuildingDto>('/buildings', payload);
    console.log("Building created:", data);
    return data;
};

const updateBuilding = async (buildingData: BuildingFormValues): Promise<BackendBuildingDto> => {
    console.log(`Updating building ${buildingData.id}:`, buildingData);
    if (!buildingData.id) {
        throw new Error("Cannot update building without an ID.");
    }
    const payload: UpdateBuildingDto = {
        id: buildingData.id,
        name: buildingData.name,
        type: buildingData.type || null, // Send null if empty
        housingComplexId: buildingData.housingComplexId!,
    };
    const { data } = await api.put<BackendBuildingDto>(`/buildings/${buildingData.id}`, payload);
    console.log("Building updated:", data);
    return data;
};


// Available building types for the dropdown
const buildingTypes = ['Flats', 'Bungalow', 'Duplex', 'Villa', 'Commercial', 'Other'];


export default function AdminBuildingsPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState<BackendBuildingDto | null>(null);


   // --- Form ---
   const form = useForm<BuildingFormValues>({
     resolver: zodResolver(buildingFormSchema),
     defaultValues: {
       id: undefined,
       name: '',
       type: '',
       housingComplexId: undefined,
     },
   });

  // --- Data Fetching ---
  const { data: buildings = [], isLoading: isLoadingBuildings, error: buildingsError } = useQuery<BackendBuildingDto[]>({
    queryKey: ['buildings'],
    queryFn: fetchBuildings,
  });

  const { data: complexes = [], isLoading: isLoadingComplexes } = useQuery<BackendComplexDto[]>({
     queryKey: ['complexesLookup'],
     queryFn: fetchComplexes,
     staleTime: Infinity, // Complexes don't change often
   });

   // --- Mutations ---
   const deleteMutation = useMutation({
     mutationFn: deleteBuilding,
     onSuccess: (_, buildingId) => {
       toast({ title: "Building Deleted", description: "The building record has been removed." });
       queryClient.invalidateQueries({ queryKey: ['buildings'] }); // Refetch buildings list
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

   const createMutation = useMutation({
        mutationFn: createBuilding,
        onSuccess: () => {
            toast({ title: 'Building Created Successfully' });
            queryClient.invalidateQueries({ queryKey: ['buildings'] });
            setIsModalOpen(false);
            form.reset();
        },
        onError: (error: any) => {
            console.error("Error creating building:", error);
            toast({
                title: 'Error Creating Building',
                description: error.response?.data?.message || error.message || 'Please check the details and try again.',
                variant: 'destructive',
            });
        },
    });

    const updateMutation = useMutation({
        mutationFn: updateBuilding,
        onSuccess: () => {
            toast({ title: 'Building Updated Successfully' });
            queryClient.invalidateQueries({ queryKey: ['buildings'] });
            setIsModalOpen(false);
            form.reset();
            setEditingBuilding(null);
        },
        onError: (error: any) => {
            console.error("Error updating building:", error);
            toast({
                title: 'Error Updating Building',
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

   // --- Event Handlers ---
   const handleAddBuilding = () => {
       setEditingBuilding(null);
       form.reset({
           id: undefined,
           name: '',
           type: '',
           housingComplexId: undefined,
       });
       setIsModalOpen(true);
   };

   const handleEditBuilding = (building: BackendBuildingDto) => {
       setEditingBuilding(building);
       form.reset({
            id: building.id,
            name: building.name,
            type: building.type ?? '',
            housingComplexId: building.housingComplexId,
       });
       setIsModalOpen(true);
   };

    const onSubmit = (values: BuildingFormValues) => {
      console.log("Form submitted:", values);
       if (editingBuilding && values.id) { // Ensure ID is present for update
           updateMutation.mutate(values);
       } else {
           // Create new building
           createMutation.mutate(values);
       }
   };


   // --- Loading and Error States ---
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
                        {/* Use the denormalized name from BuildingDto */}
                        {bldg.housingComplexName || <span className="text-muted-foreground italic">Unknown Complex</span>}
                     </div>
                  </TableCell>
                   <TableCell>
                      {bldg.type ? <Badge variant="secondary">{bldg.type}</Badge> : <span className="text-muted-foreground">N/A</span>}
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
                              onClick={() => handleEditBuilding(bldg)} // Trigger edit modal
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

                       {/* Delete Confirmation Dialog */}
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
                              disabled={deleteMutation.isPending}
                            >
                             {deleteMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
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
                <TableCell colSpan={4} className="h-24 text-center">
                  No buildings found matching your criteria.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
       {/* TODO: Add Pagination component here if needed */}

       {/* Add/Edit Modal */}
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
                   {/* ID is hidden and only included for updates */}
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
                             <Select onValueChange={(value) => field.onChange(value === 'NONE' ? null : value)} value={field.value || 'NONE'}>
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


                   <DialogFooter>
                      <DialogClose asChild>
                         <Button type="button" variant="outline">Cancel</Button>
                      </DialogClose>
                      <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                         {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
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
