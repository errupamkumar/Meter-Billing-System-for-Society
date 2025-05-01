'use client';

import { useState } from 'react';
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
import { MoreHorizontal, PlusCircle, Trash2, Edit, User, Building as BuildingIcon } from "lucide-react"; // Renamed Building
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
 import type { Unit, Building, User as UserType } from '@/types/meter'; // Renamed User import

// Mock data (replace with API calls)
const mockUnits: (Unit & { buildingName?: string, ownerName?: string })[] = [ // Added denormalized names
  { id: 'unit101', number: '101', buildingId: 'bldgA', buildingName: 'Block A', ownerUserId: 'user3', ownerName: 'Charlie User' },
  { id: 'unit102', number: '102', buildingId: 'bldgA', buildingName: 'Block A', ownerUserId: 'user4', ownerName: 'David Resident' },
  { id: 'unit103', number: '103', buildingId: 'bldgA', buildingName: 'Block A' }, // Vacant
  { id: 'unitB205', number: '205', buildingId: 'bldgB', buildingName: 'Block B', ownerUserId: 'userFiona', ownerName: 'Fiona Tenant' },
  { id: 'unitG1A', number: 'A', buildingId: 'bldgG1', buildingName: 'Garden Villa 1' }, // Vacant
];
const mockBuildings: Building[] = [ // Needed for filtering/adding
  { id: 'bldgA', name: 'Block A', housingComplexId: 'complexAlpha' },
  { id: 'bldgB', name: 'Block B', housingComplexId: 'complexAlpha' },
  { id: 'bldgG1', name: 'Garden Villa 1', housingComplexId: 'complexGamma' },
];
const mockUsers: UserType[] = [ // Needed for assigning owners
    // Reuse existing users from user management page for simplicity
    { id: 'user3', name: 'Charlie User', email: 'charlie@example.com', role: 'user', apartment: 'Apt 101', status: 'active' },
    { id: 'user4', name: 'David Resident', email: 'david@example.com', role: 'user', apartment: 'Apt 102', status: 'inactive' },
    { id: 'userFiona', name: 'Fiona Tenant', email: 'fiona@example.com', role: 'user', apartment: 'Apt 205', status: 'active' },
]

export default function AdminUnitsPage() {
  const [units, setUnits] = useState<(Unit & { buildingName?: string, ownerName?: string })[]>(mockUnits);
  const [searchTerm, setSearchTerm] = useState('');

  // TODO: Add filtering by building

  const handleDeleteUnit = async (unitId: string) => {
    console.log(`Deleting unit ${unitId}`);
    // TODO: Add API call to delete
    await new Promise(resolve => setTimeout(resolve, 500));
    setUnits(prev => prev.filter(u => u.id !== unitId));
    toast({ title: "Unit Deleted", description: "The unit/apartment record has been removed." });
    return true;
  };

  const filteredUnits = units.filter(unit =>
     unit.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
     (unit.buildingName && unit.buildingName.toLowerCase().includes(searchTerm.toLowerCase())) ||
     (unit.ownerName && unit.ownerName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Changed icon/title */}
        <h1 className="text-3xl font-bold flex items-center gap-2"><BuildingIcon /> Manage Units (Apartments)</h1>
         <div className="flex gap-2">
           <Button>
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Unit
           </Button>
           {/* TODO: Add Unit Modal/Form */}
         </div>
      </div>

       <Input
          placeholder="Search by unit number, building, or owner..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-md"
        />

       <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Unit Number</TableHead>
              <TableHead>Building</TableHead>
              <TableHead>Current Owner/Resident</TableHead>
              {/* Add status? (occupied/vacant derived from ownerUserId) */}
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUnits.length > 0 ? (
              filteredUnits.map((unit) => (
                <TableRow key={unit.id}>
                  <TableCell className="font-medium">{unit.number}</TableCell>
                  <TableCell>
                     <div className="flex items-center gap-2">
                        <BuildingIcon className="h-4 w-4 text-muted-foreground"/>
                        {unit.buildingName || unit.buildingId} {/* Show name if available */}
                     </div>
                  </TableCell>
                  <TableCell>
                    {unit.ownerName ? (
                       <div className="flex items-center gap-2">
                         <User className="h-4 w-4 text-muted-foreground" />
                         {unit.ownerName} (ID: {unit.ownerUserId})
                       </div>
                     ) : (
                       <span className="text-muted-foreground">Vacant</span>
                     )}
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
                           <DropdownMenuItem onClick={() => console.log(`Assigning owner to ${unit.id}`)}>
                                <User className="mr-2 h-4 w-4" /> {unit.ownerUserId ? 'Change' : 'Assign'} Owner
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
                             for Unit <span className="font-semibold">{unit.number}</span> in {unit.buildingName}. Associated meters and readings might also be affected.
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
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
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
