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
import { MoreHorizontal, PlusCircle, Trash2, Edit, Building as BuildingIcon, Home } from "lucide-react"; // Renamed Building to BuildingIcon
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
 import type { Building, HousingComplex } from '@/types/meter'; // Use updated Building type
 import { Badge } from '@/components/ui/badge'; // Import Badge

// Mock data (replace with API calls) - Added 'type' field
const mockBuildings: (Building & { complexName?: string })[] = [
  { id: 'bldgA', name: 'Block A', housingComplexId: 'complexAlpha', complexName: 'Complex Alpha', type: 'Flats' },
  { id: 'bldgBX12', name: 'BX/12 Daisy', housingComplexId: 'complexAlpha', complexName: 'Complex Alpha', type: 'Flats' }, // Example matching invoice structure
  { id: 'bldgB', name: 'Block B', housingComplexId: 'complexAlpha', complexName: 'Complex Alpha', type: 'Flats' },
  { id: 'bldgC', name: 'Tower West', housingComplexId: 'complexBeta', complexName: 'Beta Residences', type: 'Flats' },
  { id: 'bldgG1', name: 'Garden Villa 1', housingComplexId: 'complexGamma', complexName: 'Gamma Gardens', type: 'Villa' },
  { id: 'bldgDpx1', name: 'Duplex East 1', housingComplexId: 'complexAlpha', complexName: 'Complex Alpha', type: 'Duplex' },
  { id: 'bldgBung1', name: 'Rose Bungalow', housingComplexId: 'complexBeta', complexName: 'Beta Residences', type: 'Bungalow' },
];
const mockComplexes: HousingComplex[] = [ // Needed for filtering/adding
  { id: 'complexAlpha', name: 'Complex Alpha', realEstateCompanyId: 'comp1', address: '123 Main St' },
  { id: 'complexBeta', name: 'Beta Residences', realEstateCompanyId: 'comp1', address: '456 Oak Ave' },
  { id: 'complexGamma', name: 'Gamma Gardens', realEstateCompanyId: 'comp2', address: '789 Pine Rd' },
];

export default function AdminBuildingsPage() {
  const [buildings, setBuildings] = useState<(Building & { complexName?: string })[]>(mockBuildings);
  const [searchTerm, setSearchTerm] = useState('');

  // TODO: Add filtering by complex

  const handleDeleteBuilding = async (buildingId: string) => {
    console.log(`Deleting building ${buildingId}`);
    // TODO: Add API call to delete
    await new Promise(resolve => setTimeout(resolve, 500));
    setBuildings(prev => prev.filter(b => b.id !== buildingId));
    toast({ title: "Building Deleted", description: "The building record has been removed." });
    return true;
  };

  const filteredBuildings = buildings.filter(bldg =>
     bldg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
     (bldg.complexName && bldg.complexName.toLowerCase().includes(searchTerm.toLowerCase())) ||
     (bldg.type && bldg.type.toLowerCase().includes(searchTerm.toLowerCase())) // Filter by type
  );

   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><BuildingIcon /> Manage Buildings</h1>
         <div className="flex gap-2">
           <Button>
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Building
           </Button>
           {/* TODO: Add Building Modal/Form */}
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
              <TableHead>Building Type</TableHead> {/* New column */}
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
                        {bldg.complexName || bldg.housingComplexId} {/* Show name if available */}
                     </div>
                  </TableCell>
                   <TableCell>
                      {bldg.type ? <Badge variant="secondary">{bldg.type}</Badge> : <span className="text-muted-foreground">N/A</span>}
                   </TableCell> {/* New cell */}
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
                              onClick={() => console.log(`Editing building ${bldg.id}`)} // Trigger edit modal
                           >
                             <Edit className="mr-2 h-4 w-4" />
                             Edit Details
                           </DropdownMenuItem>
                           {/* Add link to view Units within building? */}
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
                             for <span className="font-semibold">{bldg.name}</span> in complex {bldg.complexName}. Associated units and meters will also be affected or orphaned.
                           </AlertDialogDescription>
                         </AlertDialogHeader>
                         <AlertDialogFooter>
                           <AlertDialogCancel>Cancel</AlertDialogCancel>
                           <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => handleDeleteBuilding(bldg.id)}
                            >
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
                <TableCell colSpan={4} className="h-24 text-center"> {/* Adjusted colspan */}
                  No buildings found matching your criteria.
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
```