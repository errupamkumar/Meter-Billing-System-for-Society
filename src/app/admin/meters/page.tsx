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
import { MoreHorizontal, PlusCircle, Trash2, Edit, Zap, Building, Home, MapPin } from "lucide-react";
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
 import { toast } from '@/hooks/use-toast';
 import type { Meter, Unit, Building as BuildingType, HousingComplex } from '@/types/meter'; // Renamed import

// Mock data (replace with API calls) - Reuse from enter-reading page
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

// Need mock data for Owners (Units, Buildings, Complexes) for Add/Edit forms
// const mockUnits: Unit[] = [...];
// const mockBuildings: BuildingType[] = [...];
// const mockComplexes: HousingComplex[] = [...];

export default function AdminMetersPage() {
  const [meters, setMeters] = useState<Meter[]>(mockMeters);
  const [searchTerm, setSearchTerm] = useState('');

  const handleDeleteMeter = async (meterId: string) => {
    console.log(`Deleting meter ${meterId}`);
    // TODO: Add API call to delete
    await new Promise(resolve => setTimeout(resolve, 500));
    setMeters(prev => prev.filter(m => m.id !== meterId));
    toast({ title: "Meter Deleted", description: "The meter record has been removed." });
    return true;
  };

  const filteredMeters = meters.filter(meter =>
     meter.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
     meter.locationDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
     meter.ownerId.toLowerCase().includes(searchTerm.toLowerCase())
  );

   const getIconForMeterType = (type: Meter['type']) => {
      switch(type) {
          case 'unit': return <Building className="h-4 w-4 text-muted-foreground" />;
          case 'building_common': return <Building className="h-4 w-4 text-muted-foreground" />;
          case 'complex_common': return <Home className="h-4 w-4 text-muted-foreground" />; // Changed to Home for complex
          default: return <Zap className="h-4 w-4 text-muted-foreground" />;
      }
  };

  const getBadgeForMeterType = (type: Meter['type']) => {
      switch(type) {
          case 'unit': return <Badge variant="outline">Unit</Badge>;
          case 'building_common': return <Badge variant="secondary">Building Common</Badge>;
          case 'complex_common': return <Badge variant="default">Complex Common</Badge>;
          default: return <Badge variant="destructive">Unknown</Badge>;
      }
  }

   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Zap /> Manage Meters</h1>
         <div className="flex gap-2">
           <Button>
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Meter
           </Button>
           {/* TODO: Add Meter Modal/Form */}
         </div>
      </div>

       <Input
          placeholder="Search by Meter ID, Location, or Owner ID..."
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
                      <div className="flex items-center gap-2">
                         {getIconForMeterType(meter.type)}
                         <span>{meter.locationDescription} <span className="text-muted-foreground">(ID: {meter.ownerId})</span></span>
                      </div>
                   </TableCell>
                   <TableCell>{meter.lastReading?.toLocaleString() ?? 'N/A'}</TableCell>
                   <TableCell>{meter.lastReadingDate ? new Date(meter.lastReadingDate).toLocaleDateString() : 'N/A'}</TableCell>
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
                              onClick={() => console.log(`Editing meter ${meter.id}`)} // Trigger edit modal
                           >
                             <Edit className="mr-2 h-4 w-4" />
                             Edit Details
                           </DropdownMenuItem>
                           {/* Add link to view reading history for this meter? */}
                           <DropdownMenuSeparator />
                           <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Meter
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                         </DropdownMenuContent>
                       </DropdownMenu>

                       {/* Delete Confirmation Dialog */}
                       <AlertDialogContent>
                         <AlertDialogHeader>
                           <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                           <AlertDialogDescription>
                             This action cannot be undone. This will permanently delete the meter record
                             with ID <span className="font-semibold font-mono">{meter.id}</span> ({meter.locationDescription}). Associated readings will also be deleted or archived based on policy.
                           </AlertDialogDescription>
                         </AlertDialogHeader>
                         <AlertDialogFooter>
                           <AlertDialogCancel>Cancel</AlertDialogCancel>
                           <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => handleDeleteMeter(meter.id)}
                            >
                             Delete Meter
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
                  No meters found matching your criteria.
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
