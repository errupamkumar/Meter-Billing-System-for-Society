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
import { MoreHorizontal, PlusCircle, Trash2, Edit, Home, Landmark } from "lucide-react";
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
 import type { HousingComplex, RealEstateCompany } from '@/types/meter';

// Mock data (replace with API calls)
const mockComplexes: (HousingComplex & { companyName?: string })[] = [ // Added companyName for display
  { id: 'complexAlpha', name: 'Complex Alpha', realEstateCompanyId: 'comp1', companyName: 'Apex Properties', address: '123 Main St' },
  { id: 'complexBeta', name: 'Beta Residences', realEstateCompanyId: 'comp1', companyName: 'Apex Properties', address: '456 Oak Ave' },
  { id: 'complexGamma', name: 'Gamma Gardens', realEstateCompanyId: 'comp2', companyName: 'Summit Real Estate', address: '789 Pine Rd' },
];
const mockCompanies: RealEstateCompany[] = [ // Needed for filtering/adding
  { id: 'comp1', name: 'Apex Properties' },
  { id: 'comp2', name: 'Summit Real Estate' },
];


export default function AdminComplexesPage() {
  const [complexes, setComplexes] = useState<(HousingComplex & { companyName?: string })[]>(mockComplexes);
  const [searchTerm, setSearchTerm] = useState('');

  // TODO: Add filtering by company

  const handleDeleteComplex = async (complexId: string) => {
    console.log(`Deleting complex ${complexId}`);
    // TODO: Add API call to delete
    await new Promise(resolve => setTimeout(resolve, 500));
    setComplexes(prev => prev.filter(c => c.id !== complexId));
    toast({ title: "Complex Deleted", description: "The housing complex record has been removed." });
    return true;
  };

  const filteredComplexes = complexes.filter(comp =>
     comp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
     (comp.companyName && comp.companyName.toLowerCase().includes(searchTerm.toLowerCase())) ||
     comp.address.toLowerCase().includes(searchTerm.toLowerCase())
  );

   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Home /> Manage Housing Complexes</h1>
         <div className="flex gap-2">
           <Button>
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Complex
           </Button>
           {/* TODO: Add Complex Modal/Form */}
         </div>
      </div>

       <Input
          placeholder="Search by complex name, company, or address..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-md"
        />

       <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Complex Name</TableHead>
              <TableHead>Address</TableHead>
              <TableHead>Real Estate Company</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredComplexes.length > 0 ? (
              filteredComplexes.map((comp) => (
                <TableRow key={comp.id}>
                  <TableCell className="font-medium">{comp.name}</TableCell>
                  <TableCell>{comp.address}</TableCell>
                  <TableCell>
                     <div className="flex items-center gap-2">
                        <Landmark className="h-4 w-4 text-muted-foreground"/>
                        {comp.companyName || comp.realEstateCompanyId} {/* Show name if available */}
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
                              onClick={() => console.log(`Editing complex ${comp.id}`)} // Trigger edit modal
                           >
                             <Edit className="mr-2 h-4 w-4" />
                             Edit Details
                           </DropdownMenuItem>
                           {/* Add link to view buildings within complex? */}
                           <DropdownMenuSeparator />
                           <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Complex
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                         </DropdownMenuContent>
                       </DropdownMenu>

                       {/* Delete Confirmation Dialog */}
                       <AlertDialogContent>
                         <AlertDialogHeader>
                           <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                           <AlertDialogDescription>
                             This action cannot be undone. This will permanently delete the complex record
                             for <span className="font-semibold">{comp.name}</span>. Associated buildings, units, and meters will also be affected or orphaned.
                           </AlertDialogDescription>
                         </AlertDialogHeader>
                         <AlertDialogFooter>
                           <AlertDialogCancel>Cancel</AlertDialogCancel>
                           <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => handleDeleteComplex(comp.id)}
                            >
                             Delete Complex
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
                  No complexes found matching your criteria.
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
