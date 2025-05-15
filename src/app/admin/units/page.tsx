// @ts-nocheck
'use client';

import { useState, useEffect, useMemo } from 'react';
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
import { MoreHorizontal, PlusCircle, Trash2, Edit, Home, Building as BuildingIcon, Users, Loader2, Search } from "lucide-react"; // Added Search icon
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
   FormDescription, // Added missing import
 } from "@/components/ui/form";
 import { Separator } from "@/components/ui/separator";
 import { useForm } from "react-hook-form";
 import { zodResolver } from "@hookform/resolvers/zod";
 import * as z from "zod";
 import { toast } from '@/hooks/use-toast';
 import { Badge } from '@/components/ui/badge';
 import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
 // Use the more detailed DTO from backend
 import type { UnitDto, CreateUnitDto, UpdateUnitDto, ResidentInfoDto } from '@/types/dto';
 import type { BuildingLookupDto } from '@/types/dto/lookup';
 import type { UserDto } from '@/types/dto'; // Import UserDto


// --- Form Schema ---
const unitFormSchema = z.object({
    id: z.string().optional(),
    number: z.string().min(1, { message: "Unit number is required." }),
    buildingId: z.string({ required_error: "Please select a Building." }).min(1, { message: "Building is required." }),
    areaSqFt: z.string().refine(val => /^\d+(\.\d{1,2})?$/.test(val) && parseFloat(val) > 0, { message: "Area must be a positive number (e.g., 1200 or 1200.50)."}),
});

type UnitFormValues = z.infer<typeof unitFormSchema>;

// Schema for managing residents
const manageResidentsFormSchema = z.object({
    userId: z.string().min(1, { message: "Please select a resident." }),
    relationshipType: z.enum(['OWNER', 'TENANT', 'FAMILY_MEMBER', 'RESIDENT'], { required_error: "Relationship type is required."})
});
type ManageResidentsFormValues = z.infer<typeof manageResidentsFormSchema>;


// --- React Query Functions ---

const fetchUnits = async (): Promise<UnitDto[]> => {
    console.log("Fetching units...");
    const { data } = await api.get<UnitDto[]>('/units');
    console.log(`Fetched ${data.length} units.`);
    return data;
};

const fetchBuildingsLookup = async (): Promise<BuildingLookupDto[]> => {
    console.log("Fetching buildings lookup...");
    const { data } = await api.get<BuildingLookupDto[]>('/lookup/buildings');
    console.log(`Fetched ${data.length} buildings.`);
    return data;
};

const fetchUsersForLookup = async (): Promise<UserDto[]> => {
    console.log("Fetching users for lookup...");
    // Assuming /api/users returns all users. Filter by role if needed on backend or frontend.
    const { data } = await api.get<UserDto[]>('/users');
    console.log(`Fetched ${data.length} users for lookup.`);
    return data.filter(user => user.role === 'RESIDENT'); // Example: Filter for residents only
};


const deleteUnit = async (unitId: string): Promise<void> => {
    console.log(`Deleting unit ${unitId} via API...`);
    await api.delete(`/units/${unitId}`);
    console.log(`Unit ${unitId} deleted successfully.`);
};

const createUnit = async (unitData: CreateUnitDto): Promise<UnitDto> => {
    console.log("Creating new unit:", unitData);
    const { data } = await api.post<UnitDto>('/units', unitData);
    console.log("Unit created:", data);
    return data;
};

const updateUnit = async (unitData: UpdateUnitDto): Promise<UnitDto> => {
    console.log(`Updating unit ${unitData.id}:`, unitData);
    const { data } = await api.put<UnitDto>(`/units/${unitData.id}`, unitData);
    console.log("Unit updated:", data);
    return data;
};

const addResidentToUnitApi = async (params: { unitId: string; userId: string; relationshipType: string }): Promise<void> => {
    console.log(`Adding resident ${params.userId} to unit ${params.unitId} as ${params.relationshipType}`);
    await api.post(`/units/${params.unitId}/residents/${params.userId}?relationshipType=${params.relationshipType}`);
    console.log("Resident added to unit successfully.");
};

const removeResidentFromUnitApi = async (params: { unitId: string; userId: string }): Promise<void> => {
    console.log(`Removing resident ${params.userId} from unit ${params.unitId}`);
    await api.delete(`/units/${params.unitId}/residents/${params.userId}`);
    console.log("Resident removed from unit successfully.");
};


export default function AdminUnitsPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<UnitDto | null>(null);

  const [isManageResidentsModalOpen, setIsManageResidentsModalOpen] = useState(false);
  const [selectedUnitForResidents, setSelectedUnitForResidents] = useState<UnitDto | null>(null);

   // --- Form ---
   const form = useForm<UnitFormValues>({
     resolver: zodResolver(unitFormSchema),
     defaultValues: {
       id: undefined,
       number: '',
       buildingId: undefined,
       areaSqFt: '',
     },
   });

    const manageResidentsForm = useForm<ManageResidentsFormValues>({
        resolver: zodResolver(manageResidentsFormSchema),
        defaultValues: {
            userId: undefined,
            relationshipType: 'RESIDENT', // Default relationship
        },
    });


  // --- Data Fetching ---
  const { data: units = [], isLoading: isLoadingUnits, error: unitsError } = useQuery<UnitDto[]>({
    queryKey: ['units'],
    queryFn: fetchUnits,
  });

  const { data: buildingsLookup = [], isLoading: isLoadingBuildingsLookup } = useQuery<BuildingLookupDto[]>({
     queryKey: ['buildingsLookup'],
     queryFn: fetchBuildingsLookup,
     staleTime: Infinity,
   });

   const { data: usersLookup = [], isLoading: isLoadingUsersLookup } = useQuery<UserDto[]>({
     queryKey: ['usersLookup'],
     queryFn: fetchUsersForLookup,
     staleTime: 1000 * 60 * 5, // Cache users for 5 mins
   });


   // --- Mutations ---
   const deleteMutation = useMutation({
     mutationFn: deleteUnit,
     onSuccess: (_, unitId) => {
       toast({ title: "Unit Deleted", description: "The unit record has been removed." });
       queryClient.invalidateQueries({ queryKey: ['units'] });
     },
     onError: (error: any, unitId) => {
       console.error(`Error deleting unit ${unitId}:`, error);
       toast({
         title: 'Error Deleting Unit',
         description: error.response?.data?.message || error.message || 'Could not remove the unit.',
         variant: 'destructive',
       });
     },
   });

   const createMutation = useMutation({
        mutationFn: createUnit,
        onSuccess: () => {
            toast({ title: 'Unit Created Successfully' });
            queryClient.invalidateQueries({ queryKey: ['units'] });
            setIsModalOpen(false);
            form.reset();
        },
        onError: (error: any) => {
            console.error("Error creating unit:", error);
            toast({
                title: 'Error Creating Unit',
                description: error.response?.data?.message || error.message || 'Please check the details and try again.',
                variant: 'destructive',
            });
        },
    });

    const updateMutation = useMutation({
        mutationFn: updateUnit,
        onSuccess: () => {
            toast({ title: 'Unit Updated Successfully' });
            queryClient.invalidateQueries({ queryKey: ['units'] });
            setIsModalOpen(false);
            form.reset();
            setEditingUnit(null);
        },
        onError: (error: any) => {
            console.error("Error updating unit:", error);
            toast({
                title: 'Error Updating Unit',
                description: error.response?.data?.message || error.message || 'Please check the details and try again.',
                variant: 'destructive',
            });
        },
    });

    const addResidentMutation = useMutation({
        mutationFn: addResidentToUnitApi,
        onSuccess: (_, variables) => {
            toast({ title: "Resident Added", description: `Resident has been added to unit ${selectedUnitForResidents?.number}.` });
            queryClient.invalidateQueries({ queryKey: ['units'] }); // Refetch units to update resident list in table
            queryClient.invalidateQueries({ queryKey: ['residentDetails', variables.userId]}); // Invalidate specific resident details if viewing page exists
            manageResidentsForm.reset();
            // Keep modal open to add more or close manually
            // setIsManageResidentsModalOpen(false);
            // setSelectedUnitForResidents(null);
        },
        onError: (error: any) => {
            console.error("Error adding resident to unit:", error);
            toast({
                title: "Error Adding Resident",
                description: error.response?.data?.message || error.message || "Could not add resident to the unit.",
                variant: "destructive",
            });
        }
    });

    const removeResidentMutation = useMutation({
        mutationFn: removeResidentFromUnitApi,
        onSuccess: (_, variables) => {
            toast({ title: "Resident Removed", description: `Resident has been removed from unit ${selectedUnitForResidents?.number}.` });
            queryClient.invalidateQueries({ queryKey: ['units'] }); // Refetch units
            queryClient.invalidateQueries({ queryKey: ['residentDetails', variables.userId]});
            // Potentially refetch selectedUnitForResidents if its data structure for residents needs update
             if (selectedUnitForResidents) {
                  setSelectedUnitForResidents(prev => ({
                     ...prev!,
                     residents: prev!.residents?.filter(r => r.userId !== variables.userId)
                  }));
             }

        },
        onError: (error: any) => {
            console.error("Error removing resident from unit:", error);
            toast({
                title: "Error Removing Resident",
                description: error.response?.data?.message || error.message || "Could not remove resident from the unit.",
                variant: "destructive",
            });
        }
    });



  const filteredUnits = useMemo(() => units.filter(unit =>
     unit.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
     (unit.buildingName && unit.buildingName.toLowerCase().includes(searchTerm.toLowerCase())) ||
     (unit.complexName && unit.complexName.toLowerCase().includes(searchTerm.toLowerCase())) ||
     (unit.residents && unit.residents.some(r => r.name?.toLowerCase().includes(searchTerm.toLowerCase())))
  ), [units, searchTerm]);

   // --- Event Handlers ---
   const handleAddUnit = () => {
       setEditingUnit(null);
       form.reset({
           id: undefined,
           number: '',
           buildingId: undefined,
           areaSqFt: '',
       });
       setIsModalOpen(true);
   };

   const handleEditUnit = (unit: UnitDto) => {
       setEditingUnit(unit);
       form.reset({
            id: unit.id,
            number: unit.number,
            buildingId: unit.buildingId,
            areaSqFt: String(unit.areaSqFt), // Convert number to string for form input
       });
       setIsModalOpen(true);
   };

    const onSubmit = (values: UnitFormValues) => {
      console.log("Form submitted:", values);
      const payload = {
          ...values,
          areaSqFt: values.areaSqFt, // areaSqFt is already string as per Create/Update DTOs
      };

       if (editingUnit && values.id) {
           updateMutation.mutate(payload as UpdateUnitDto);
       } else {
           createMutation.mutate(payload as CreateUnitDto);
       }
   };

    const handleManageResidents = (unit: UnitDto) => {
        setSelectedUnitForResidents(unit);
        manageResidentsForm.reset();
        setIsManageResidentsModalOpen(true);
    };

    const onAddResidentSubmit = (values: ManageResidentsFormValues) => {
        if (!selectedUnitForResidents) return;
        addResidentMutation.mutate({
            unitId: selectedUnitForResidents.id,
            userId: values.userId,
            relationshipType: values.relationshipType,
        });
    };

    const handleRemoveResident = (userIdToRemove: string) => {
        if (!selectedUnitForResidents) return;
        removeResidentMutation.mutate({
            unitId: selectedUnitForResidents.id,
            userId: userIdToRemove
        });
    };


   // --- Loading and Error States ---
   if (isLoadingUnits || isLoadingBuildingsLookup) { // Add isLoadingUsersLookup if it's critical for initial render
      return (
        <div className="space-y-6">
          <h1 className="text-3xl font-bold flex items-center gap-2"><Home /> Manage Units</h1>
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

    if (unitsError) {
         return (
             <div className="space-y-6">
                 <h1 className="text-3xl font-bold flex items-center gap-2"><Home /> Manage Units</h1>
                 <Card className="border-destructive">
                     <CardHeader><CardTitle className="text-destructive">Error Loading Units</CardTitle></CardHeader>
                     <CardContent><p>Could not load unit data. Please try again later. Error: {(unitsError as Error).message}</p></CardContent>
                 </Card>
             </div>
         );
     }

   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Home /> Manage Units / Wings</h1>
         <div className="flex gap-2">
           <Button onClick={handleAddUnit}>
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Unit
           </Button>
         </div>
      </div>
      <p className="text-muted-foreground">
          Manage individual units or wings within buildings, including their area and resident assignments.
      </p>

        <div className="flex items-center gap-2">
            <Search className="h-5 w-5 text-muted-foreground" />
           <Input
              placeholder="Search by unit number, building, complex, or resident name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-md"
            />
        </div>


       <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Unit No.</TableHead>
              <TableHead>Building</TableHead>
              <TableHead>Complex</TableHead>
              <TableHead>Area (sq.ft)</TableHead>
              <TableHead>Residents</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUnits.length > 0 ? (
              filteredUnits.map((unit) => (
                <TableRow key={unit.id}>
                  <TableCell className="font-medium">{unit.number}</TableCell>
                  <TableCell>{unit.buildingName || 'N/A'}</TableCell>
                  <TableCell>{unit.complexName || 'N/A'}</TableCell>
                  <TableCell>{typeof unit.areaSqFt === 'number' ? unit.areaSqFt.toFixed(2) : unit.areaSqFt}</TableCell>
                  <TableCell>
                    {unit.residents && unit.residents.length > 0 ? (
                        <div className="flex flex-col text-xs">
                            {unit.residents.map(res => (
                                <span key={res.userId}>{res.name} ({res.relationshipType})</span>
                            ))}
                        </div>
                    ) : (<Badge variant="outline">Vacant</Badge>)}
                  </TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                       <DropdownMenu>
                         <DropdownMenuTrigger asChild>
                           <Button variant="ghost" className="h-8 w-8 p-0" disabled={deleteMutation.isPending && deleteMutation.variables === unit.id}>
                             <span className="sr-only">Open menu</span>
                             <MoreHorizontal className="h-4 w-4" />
                           </Button>
                         </DropdownMenuTrigger>
                         <DropdownMenuContent align="end">
                           <DropdownMenuLabel>Actions</DropdownMenuLabel>
                           <DropdownMenuItem onClick={() => handleEditUnit(unit)}>
                             <Edit className="mr-2 h-4 w-4" />
                             Edit Details
                           </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleManageResidents(unit)} >
                                <Users className="mr-2 h-4 w-4" /> Manage Residents
                            </DropdownMenuItem>
                           <DropdownMenuSeparator />
                           <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Unit
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                         </DropdownMenuContent>
                       </DropdownMenu>

                       {/* Delete Confirmation Dialog */}
                       <AlertDialogContent>
                         <AlertDialogHeader>
                           <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                           <AlertDialogDescription>
                             This action cannot be undone. This will permanently delete the unit record
                              <span className="font-semibold"> {unit.number}</span> in building <span className="font-semibold">{unit.buildingName}</span>.
                              Associated meters and resident assignments will also be affected or orphaned.
                           </AlertDialogDescription>
                         </AlertDialogHeader>
                         <AlertDialogFooter>
                           <AlertDialogCancel>Cancel</AlertDialogCancel>
                           <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => deleteMutation.mutate(unit.id)}
                              disabled={deleteMutation.isPending}
                            >
                             {deleteMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                             Delete Unit
                           </AlertDialogAction>
                         </AlertDialogFooter>
                       </AlertDialogContent>
                     </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  No units found matching your criteria.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
       {/* Add Pagination component here if needed */}

       {/* Add/Edit Unit Modal */}
       <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="sm:max-w-[425px]">
             <DialogHeader>
                <DialogTitle>{editingUnit ? 'Edit Unit' : 'Add New Unit'}</DialogTitle>
                <DialogDescription>
                   {editingUnit ? 'Update the details for this unit.' : 'Enter the details for the new unit.'}
                </DialogDescription>
             </DialogHeader>
             <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                   <input type="hidden" {...form.register("id")} />
                   <FormField
                      control={form.control}
                      name="number"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Unit Number / Wing Name</FormLabel>
                            <FormControl>
                               <Input placeholder="e.g., 101, A-Wing, Flat G-05" {...field} />
                            </FormControl>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                   <FormField
                      control={form.control}
                      name="buildingId"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Building</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ''} disabled={isLoadingBuildingsLookup}>
                               <FormControl>
                                  <SelectTrigger>
                                     <SelectValue placeholder={isLoadingBuildingsLookup ? "Loading buildings..." : "Select a building..."} />
                                  </SelectTrigger>
                               </FormControl>
                               <SelectContent>
                                  {buildingsLookup.map((building) => (
                                     <SelectItem key={building.id} value={building.id}>
                                        {building.name} {building.type ? `(${building.type})` : ''}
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
                      name="areaSqFt"
                      render={({ field }) => (
                        <FormItem>
                            <FormLabel>Area (in Sq. Ft.)</FormLabel>
                            <FormControl>
                               <Input type="number" step="0.01" placeholder="e.g., 1200.50" {...field} />
                            </FormControl>
                             <FormDescription>Used for area-based maintenance calculations.</FormDescription>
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
                         {editingUnit ? 'Save Changes' : 'Create Unit'}
                      </Button>
                   </DialogFooter>
                </form>
             </Form>
          </DialogContent>
       </Dialog>

        {/* Manage Residents Modal */}
        <Dialog open={isManageResidentsModalOpen} onOpenChange={setIsManageResidentsModalOpen}>
            <DialogContent className="sm:max-w-md">
                 <DialogHeader>
                    <DialogTitle>Manage Residents for Unit {selectedUnitForResidents?.number}</DialogTitle>
                    <DialogDescription>
                        Assign or remove residents from this unit.
                    </DialogDescription>
                 </DialogHeader>
                 <div className="py-4 space-y-4">
                     <Form {...manageResidentsForm}>
                        <form onSubmit={manageResidentsForm.handleSubmit(onAddResidentSubmit)} className="space-y-4">
                            <FormField
                                control={manageResidentsForm.control}
                                name="userId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Select Resident to Add</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value || ''} disabled={isLoadingUsersLookup}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={isLoadingUsersLookup ? "Loading residents..." : "Select a resident..."} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {usersLookup.map(user => (
                                                    <SelectItem key={user.id} value={user.id}>
                                                        {user.name} ({user.email})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={manageResidentsForm.control}
                                name="relationshipType"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Relationship to Unit</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select relationship..." />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="OWNER">Owner</SelectItem>
                                                <SelectItem value="TENANT">Tenant</SelectItem>
                                                <SelectItem value="FAMILY_MEMBER">Family Member</SelectItem>
                                                <SelectItem value="RESIDENT">Resident</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <Button type="submit" disabled={addResidentMutation.isPending} className="w-full">
                                {addResidentMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Add Resident to Unit
                            </Button>
                        </form>
                     </Form>

                     <Separator />
                     <div>
                         <h4 className="text-sm font-medium mb-2">Current Residents:</h4>
                         {selectedUnitForResidents?.residents && selectedUnitForResidents.residents.length > 0 ? (
                             <ul className="space-y-1 text-sm">
                                 {selectedUnitForResidents.residents.map(res => (
                                     <li key={res.userId} className="flex justify-between items-center p-1 rounded hover:bg-muted/50">
                                         <span>{res.name} ({res.relationshipType})</span>
                                         <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6"
                                            onClick={() => handleRemoveResident(res.userId)}
                                            disabled={removeResidentMutation.isPending && removeResidentMutation.variables?.userId === res.userId}
                                            aria-label="Remove resident"
                                          >
                                             {removeResidentMutation.isPending && removeResidentMutation.variables?.userId === res.userId ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3 text-destructive" />}
                                          </Button>
                                     </li>
                                 ))}
                             </ul>
                         ) : (
                             <p className="text-xs text-muted-foreground">No residents currently assigned to this unit.</p>
                         )}
                     </div>
                 </div>
                 <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsManageResidentsModalOpen(false)}>Close</Button>
                 </DialogFooter>
            </DialogContent>
        </Dialog>
    </div>
  );
}
