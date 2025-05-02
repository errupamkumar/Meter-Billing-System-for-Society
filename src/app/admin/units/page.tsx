'use client';

import { useState, useMemo } from 'react';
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
import { MoreHorizontal, PlusCircle, Trash2, Edit, User, Users, Building as BuildingIcon, Maximize } from "lucide-react"; // Added Users icon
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
 // Assuming Unit type no longer has ownerUserId directly
 import type { Unit, Building, User as UserType } from '@/types/meter';

// Mock data (replace with API calls) - Ensure areaSqFt is present
// Owner info is now separate (e.g., from a join or separate fetch)
const mockUnits: (Unit & { buildingName?: string })[] = [
  { id: 'unitA101', number: 'A-101', buildingId: 'bldgBX12', buildingName: 'BX/12 Daisy', areaSqFt: 1340.00 }, // Matched from invoice
  { id: 'unit102', number: '102', buildingId: 'bldgA', buildingName: 'Block A', areaSqFt: 1200.00 },
  { id: 'unit103', number: 'Wing C', buildingId: 'bldgA', buildingName: 'Block A', areaSqFt: 1150.00 }, // Vacant, different naming
  { id: 'unitB205', number: 'B-205', buildingId: 'bldgB', buildingName: 'Block B', areaSqFt: 1450.00 },
  { id: 'unitG1A', number: 'G1-A', buildingId: 'bldgG1', buildingName: 'Garden Villa 1', areaSqFt: 2100.00 }, // Villa Unit
  { id: 'unitDpxE1', number: 'East 1', buildingId: 'bldgDpx1', buildingName: 'Duplex East 1', areaSqFt: 1950.00 }, // Duplex Unit
  { id: 'unitBungR', number: 'Rose', buildingId: 'bldgBung1', buildingName: 'Rose Bungalow', areaSqFt: 2500.00 }, // Bungalow Unit
];

// Mock data to represent residents linked to units (replace with API join)
const mockUnitResidents: { unitId: string, userId: string, userName: string, relationship: string }[] = [
    { unitId: 'unitA101', userId: 'userResident1', userName: 'Shiree Zafar', relationship: 'owner' },
    { unitId: 'unit102', userId: 'userResident2', userName: 'David Resident', relationship: 'owner' },
    { unitId: 'unitB205', userId: 'userResident3', userName: 'Fiona Tenant', relationship: 'tenant' },
    { unitId: 'unitG1A', userId: 'userResident4', userName: 'Gaurav Gupta', relationship: 'owner' },
    // Example: Multiple residents in one unit
    // { unitId: 'unitA101', userId: 'userFamily1', userName: 'Ali Zafar', relationship: 'family_member' },
];


const mockBuildings: Building[] = [ // Needed for filtering/adding
  { id: 'bldgA', name: 'Block A', housingComplexId: 'complexAlpha', type: 'Flats' },
  { id: 'bldgBX12', name: 'BX/12 Daisy', housingComplexId: 'complexAlpha', type: 'Flats' },
  { id: 'bldgB', name: 'Block B', housingComplexId: 'complexAlpha', type: 'Flats' },
  { id: 'bldgG1', name: 'Garden Villa 1', housingComplexId: 'complexGamma', type: 'Villa' },
  { id: 'bldgDpx1', name: 'Duplex East 1', housingComplexId: 'complexAlpha', type: 'Duplex' },
  { id: 'bldgBung1', name: 'Rose Bungalow', housingComplexId: 'complexBeta', type: 'Bungalow' },
];
// Mock Users needed for managing residents (assigning/unassigning)
const mockUsers: UserType[] = [
    { id: 'userAdmin1', name: 'Alice Admin', email: 'alice@example.com', role: 'admin', status: 'active' },
    { id: 'userStaff1', name: 'Bob Staff', email: 'bob@example.com', role: 'staff', status: 'active' },
    { id: 'userResident1', name: 'Shiree Zafar', email: 'shiree@example.com', role: 'resident', status: 'active' },
    { id: 'userResident2', name: 'David Resident', email: 'david@example.com', role: 'resident', status: 'inactive' },
    { id: 'userResident3', name: 'Fiona Tenant', email: 'fiona@example.com', role: 'resident', status: 'active' },
    { id: 'userResident4', name: 'Gaurav Gupta', email: 'gaurav@example.com', role: 'resident', status: 'active' },
];

// Helper function to get residents for a unit
const getResidentsForUnit = (unitId: string): { userId: string, userName: string }[] => {
    return mockUnitResidents
        .filter(ur => ur.unitId === unitId)
        .map(ur => ({ userId: ur.userId, userName: ur.userName }));
};


export default function AdminUnitsPage() {
  const [units, setUnits] = useState<(Unit & { buildingName?: string })[]>(mockUnits);
  const [searchTerm, setSearchTerm] = useState('');

  // TODO: Add filtering by building

  const handleDeleteUnit = async (unitId: string) => {
    console.log(`Deleting unit ${unitId}`);
    // TODO: Add API call to delete Unit and potentially cascade delete UnitResident entries
    await new Promise(resolve => setTimeout(resolve, 500));
    setUnits(prev => prev.filter(u => u.id !== unitId));
    toast({ title: "Unit Deleted", description: "The unit/wing record has been removed." });
    return true;
  };

  const filteredUnits = units.filter(unit => {
      const residents = getResidentsForUnit(unit.id);
      const residentNames = residents.map(r => r.userName.toLowerCase()).join(' ');
      return unit.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
             (unit.buildingName && unit.buildingName.toLowerCase().includes(searchTerm.toLowerCase())) ||
             residentNames.includes(searchTerm.toLowerCase());
     }
  );

   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Changed icon/title */}
        <h1 className="text-3xl font-bold flex items-center gap-2"><BuildingIcon /> Manage Units (Wings/Apartments)</h1>
         <div className="flex gap-2">
           <Button>
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Unit
           </Button>
           {/* TODO: Add Unit Modal/Form */}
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
              <TableHead>Current Resident(s)</TableHead> {/* Changed column header */}
              <TableHead>Area (sq. ft.)</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUnits.length > 0 ? (
              filteredUnits.map((unit) => {
                const residents = getResidentsForUnit(unit.id);
                return (
                    <TableRow key={unit.id}>
                      <TableCell className="font-medium">{unit.number}</TableCell>
                      <TableCell>
                         <div className="flex items-center gap-2">
                            <BuildingIcon className="h-4 w-4 text-muted-foreground"/>
                            {unit.buildingName || unit.buildingId} {/* Show name if available */}
                         </div>
                      </TableCell>
                      <TableCell>
                        {residents.length > 0 ? (
                           <div className="flex items-center gap-2">
                             {/* Show different icon if multiple residents */}
                             {residents.length > 1 ? <Users className="h-4 w-4 text-muted-foreground" /> : <User className="h-4 w-4 text-muted-foreground" />}
                             <div className="flex flex-col">
                                {residents.map(r => (
                                  <span key={r.userId}>{r.userName}</span>
                                ))}
                             </div>
                           </div>
                         ) : (
                           <span className="text-muted-foreground">Vacant</span>
                         )}
                       </TableCell>
                        <TableCell>
                           <div className="flex items-center gap-1 text-muted-foreground">
                             <Maximize className="h-3 w-3" />
                             {/* Display area, handle potential null/undefined */}
                             {unit.areaSqFt ? unit.areaSqFt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : 'N/A'}
                           </div>
                        </TableCell>
                      <TableCell className="text-right">
                        <AlertDialog>
                           <DropdownMenu>
                             <DropdownMenuTrigger asChild>
                               <Button variant="ghost" className="h-8 w-8 p-0">
                                 <span className="sr-only">Open menu</span>
                                 <MoreHorizontal className="h-4 w-4" />
                               </Button>
                             </DropdownMenuTrigger>
                             <DropdownMenuContent align="end">
                               <DropdownMenuLabel>Actions</DropdownMenuLabel>
                               <DropdownMenuItem
                                  onClick={() => console.log(`Editing unit ${unit.id}`)} // Trigger edit modal
                               >
                                 <Edit className="mr-2 h-4 w-4" />
                                 Edit Details
                               </DropdownMenuItem>
                               <DropdownMenuItem onClick={() => console.log(`Manage residents for ${unit.id}`)}>
                                    <Users className="mr-2 h-4 w-4" /> Manage Residents
                               </DropdownMenuItem>
                               {/* Link to view meter for this unit? */}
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
                                  onClick={() => handleDeleteUnit(unit.id)}
                                >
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
