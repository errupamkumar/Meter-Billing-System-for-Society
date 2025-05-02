'use client';

import { useState, useMemo } from 'react';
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
import { MoreHorizontal, PlusCircle, Trash2, Edit, User, Users, Building as BuildingIcon, Maximize, Loader2 } from "lucide-react";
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
 import { toast } from '@/hooks/use-toast';
 import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
 // Import DTOs from backend types
 import type { UnitLookupDto, BuildingLookupDto } from '@/types/dto/lookup';


 // Interface to represent residents linked to units (assuming backend provides this)
 interface UnitResidentInfo {
     unitId: string;
     userId: string;
     userName: string;
     relationship?: string; // Optional
 }

// --- React Query Functions ---

const fetchUnits = async (): Promise<UnitLookupDto[]> => {
    console.log("Fetching units...");
    // Assuming a new endpoint `/api/units/lookup` or similar that returns units with resident names
    // Or fetch basic units and then residents separately
    const { data } = await api.get<UnitLookupDto[]>('/units/lookup'); // Adjust endpoint as needed
    console.log(`Fetched ${data.length} units.`);
    return data;
};

const fetchBuildings = async (): Promise<BuildingLookupDto[]> => {
    console.log("Fetching buildings lookup...");
    const { data } = await api.get<BuildingLookupDto[]>('/lookup/buildings');
    console.log(`Fetched ${data.length} buildings.`);
    return data;
};

// Might need a function to fetch residents for units if not included in unit lookup
// const fetchUnitResidents = async (unitId: string): Promise<UnitResidentInfo[]> => { ... };

const deleteUnit = async (unitId: string): Promise<void> => {
    console.log(`Deleting unit ${unitId} via API...`);
    await api.delete(`/units/${unitId}`); // Assuming DELETE /api/units/{id} endpoint
    console.log(`Unit ${unitId} deleted successfully.`);
};

// Add mutation functions for create/update if a modal is implemented

export default function AdminUnitsPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');

  // --- Data Fetching ---
  const { data: units = [], isLoading: isLoadingUnits, error: unitsError } = useQuery<UnitLookupDto[]>({
    queryKey: ['unitsLookup'],
    queryFn: fetchUnits,
  });

  const { data: buildings = [], isLoading: isLoadingBuildings } = useQuery<BuildingLookupDto[]>({
     queryKey: ['buildingsLookup'],
     queryFn: fetchBuildings,
     staleTime: Infinity,
   });

  // --- Mutations ---
  const deleteMutation = useMutation({
    mutationFn: deleteUnit,
    onSuccess: (_, unitId) => {
      toast({ title: "Unit Deleted", description: "The unit/wing record has been removed." });
      queryClient.invalidateQueries({ queryKey: ['unitsLookup'] }); // Refetch units list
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

  // Join unit data with building name locally
  const unitsWithBuildingNames = units.map(unit => ({
      ...unit,
      buildingName: buildings.find(b => b.id === unit.buildingId)?.name // Find building name
  }));

  const filteredUnits = unitsWithBuildingNames.filter(unit =>
      unit.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (unit.buildingName && unit.buildingName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (unit.residentName && unit.residentName.toLowerCase().includes(searchTerm.toLowerCase())) // Use residentName from DTO
  );

  // --- Loading and Error States ---
  if (isLoadingUnits || isLoadingBuildings) {
     return (
       <div className="space-y-6">
         <h1 className="text-3xl font-bold flex items-center gap-2"><BuildingIcon /> Manage Units (Wings/Apartments)</h1>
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
                 <h1 className="text-3xl font-bold flex items-center gap-2"><BuildingIcon /> Manage Units (Wings/Apartments)</h1>
                 <Card className="border-destructive">
                     <CardHeader><CardTitle className="text-destructive">Error Loading Units</CardTitle></CardHeader>
                     <CardContent><p>Could not load unit data. Please try again later. Error: {unitsError.message}</p></CardContent>
                 </Card>
             </div>
         );
     }


   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><BuildingIcon /> Manage Units (Wings/Apartments)</h1>
         <div className="flex gap-2">
           <Button disabled> {/* TODO: Implement Add Unit Modal */}
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Unit
           </Button>
         </div>
      </div>

       <Input
          placeholder="Search by unit number/name, building, or resident..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-md"
        />

       <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Unit/Wing No.</TableHead>
              <TableHead>Building</TableHead>
              <TableHead>Current Resident(s)</TableHead>
              <TableHead>Area (sq. ft.)</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUnits.length > 0 ? (
              filteredUnits.map((unit) => {
                // Assuming residentName is the primary resident for now
                const residentName = unit.residentName;
                return (
                    <TableRow key={unit.id}>
                      <TableCell className="font-medium">{unit.number}</TableCell>
                      <TableCell>
                         <div className="flex items-center gap-2">
                            <BuildingIcon className="h-4 w-4 text-muted-foreground"/>
                            {unit.buildingName || unit.buildingId}
                         </div>
                      </TableCell>
                      <TableCell>
                        {residentName ? (
                           <div className="flex items-center gap-2">
                             <User className="h-4 w-4 text-muted-foreground" />
                             <span>{residentName}</span>
                             {/* TODO: Indicate if multiple residents exist, maybe via tooltip or icon */}
                           </div>
                         ) : (
                           <span className="text-muted-foreground">Vacant</span>
                         )}
                       </TableCell>
                        <TableCell>
                           <div className="flex items-center gap-1 text-muted-foreground">
                             <Maximize className="h-3 w-3" />
                              {unit.areaSqFt ? parseFloat(unit.areaSqFt.toString()).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : 'N/A'}
                           </div>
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
                               <DropdownMenuItem
                                  onClick={() => console.log(`Editing unit ${unit.id}`)} // Trigger edit modal
                                  disabled // TODO: Implement Edit Modal
                               >
                                 <Edit className="mr-2 h-4 w-4" />
                                 Edit Details
                               </DropdownMenuItem>
                               <DropdownMenuItem onClick={() => console.log(`Manage residents for ${unit.id}`)} disabled> {/* TODO: Implement Resident Management */}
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
                                 for Unit <span className="font-semibold">{unit.number}</span> in {unit.buildingName}. Associated meters, residents, and readings might also be affected.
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
                )
              })
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center"> {/* Adjusted colspan */}
                  No units found matching your criteria.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
       {/* Add Pagination component here if needed */}
    </div>
  );
}
