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
import { MoreHorizontal, PlusCircle, Trash2, Edit, Building, User } from "lucide-react";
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

// Mock data structure for apartments (replace with API call and state management)
interface Apartment {
  id: string;
  number: string; // e.g., "Apt 101", "Building B, Unit 205"
  residentId?: string; // Link to User ID
  residentName?: string; // Denormalized for display
  status: 'occupied' | 'vacant';
  lastReading?: number;
  lastReadingDate?: string; // ISO date string
}

const mockApartments: Apartment[] = [
  { id: 'apt101', number: 'Apt 101', residentId: 'user3', residentName: 'Charlie User', status: 'occupied', lastReading: 12050, lastReadingDate: '2024-07-15T10:00:00Z' },
  { id: 'apt102', number: 'Apt 102', residentId: 'user4', residentName: 'David Resident', status: 'occupied', lastReading: 8765, lastReadingDate: '2024-07-14T11:30:00Z' },
  { id: 'apt103', number: 'Apt 103', status: 'vacant' },
  { id: 'bldgB205', number: 'Building B, Apt 205', status: 'occupied', residentName: 'Fiona Tenant', lastReading: 21340, lastReadingDate: '2024-07-16T09:15:00Z' },
  { id: 'c10', number: 'Cottage 10', status: 'vacant' },
];


export default function AdminApartmentsPage() {
  const [apartments, setApartments] = useState<Apartment[]>(mockApartments);
  const [searchTerm, setSearchTerm] = useState('');

  // Mock delete function (replace with API call)
  const handleDeleteApartment = async (apartmentId: string) => {
    console.log(`Deleting apartment ${apartmentId}`);
    await new Promise(resolve => setTimeout(resolve, 500));
    setApartments(prev => prev.filter(apt => apt.id !== apartmentId));
    toast({ title: "Apartment Deleted", description: "The apartment record has been removed." });
    return true;
  };

  const filteredApartments = apartments.filter(apt => {
     return apt.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (apt.residentName && apt.residentName.toLowerCase().includes(searchTerm.toLowerCase()));
  });

   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Manage Apartments</h1>
         <div className="flex gap-2">
           <Button>
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Apartment
           </Button>
           {/* Add Apartment Modal/Form would be triggered here */}
         </div>
      </div>

       <Input
          placeholder="Search by apartment number or resident..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm"
        />

       <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Apartment Number</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Current Resident</TableHead>
              <TableHead>Last Reading</TableHead>
              <TableHead>Last Reading Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredApartments.length > 0 ? (
              filteredApartments.map((apt) => (
                <TableRow key={apt.id}>
                  <TableCell className="font-medium">{apt.number}</TableCell>
                  <TableCell>
                     <Badge variant={apt.status === 'occupied' ? 'secondary' : 'outline'}>
                       {apt.status.charAt(0).toUpperCase() + apt.status.slice(1)}
                     </Badge>
                  </TableCell>
                  <TableCell>
                    {apt.residentName ? (
                       <div className="flex items-center gap-2">
                         <User className="h-4 w-4 text-muted-foreground" />
                         {apt.residentName}
                       </div>
                     ) : (
                       <span className="text-muted-foreground">Vacant</span>
                     )}
                   </TableCell>
                   <TableCell>{apt.lastReading?.toLocaleString() ?? 'N/A'}</TableCell>
                   <TableCell>{apt.lastReadingDate ? new Date(apt.lastReadingDate).toLocaleDateString() : 'N/A'}</TableCell>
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
                              onClick={() => console.log(`Editing apartment ${apt.id}`)} // Trigger edit modal
                           >
                             <Edit className="mr-2 h-4 w-4" />
                             Edit Details
                           </DropdownMenuItem>
                            {apt.status === 'occupied' ? (
                               <DropdownMenuItem onClick={() => console.log(`Assigning resident to ${apt.id}`)}>
                                 <User className="mr-2 h-4 w-4" /> Change Resident
                               </DropdownMenuItem>
                             ) : (
                               <DropdownMenuItem onClick={() => console.log(`Assigning resident to ${apt.id}`)}>
                                 <User className="mr-2 h-4 w-4" /> Assign Resident
                               </DropdownMenuItem>
                            )}
                           <DropdownMenuSeparator />
                           <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Apartment
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                         </DropdownMenuContent>
                       </DropdownMenu>

                       {/* Delete Confirmation Dialog */}
                       <AlertDialogContent>
                         <AlertDialogHeader>
                           <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                           <AlertDialogDescription>
                             This action cannot be undone. This will permanently delete the apartment record
                             for <span className="font-semibold">{apt.number}</span>. Associated reading history might be archived or deleted based on system policy.
                           </AlertDialogDescription>
                         </AlertDialogHeader>
                         <AlertDialogFooter>
                           <AlertDialogCancel>Cancel</AlertDialogCancel>
                           <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => handleDeleteApartment(apt.id)}
                            >
                             Delete Apartment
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
                  No apartments found matching your criteria.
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
