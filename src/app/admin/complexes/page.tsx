'use client';

import { useState } from 'react';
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
import { MoreHorizontal, PlusCircle, Trash2, Edit, Home, Landmark, Loader2 } from "lucide-react";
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
 // Adjust import if needed based on backend DTO structure
 import type { ComplexLookupDto as BackendComplexDto } from '@/types/dto/lookup';
 import type { RealEstateCompanyLookupDto as BackendCompanyDto } from '@/types/dto/lookup';


// --- React Query Functions ---

const fetchComplexes = async (): Promise<BackendComplexDto[]> => {
    console.log("Fetching complexes...");
    // Assuming an endpoint that returns complexes, potentially with company names denormalized
    const { data } = await api.get<BackendComplexDto[]>('/lookup/complexes');
    console.log(`Fetched ${data.length} complexes.`);
    return data;
};

const fetchCompanies = async (): Promise<BackendCompanyDto[]> => {
    console.log("Fetching companies lookup...");
    const { data } = await api.get<BackendCompanyDto[]>('/lookup/companies'); // Assuming endpoint for companies
     console.log(`Fetched ${data.length} companies.`);
    return data;
};


const deleteComplex = async (complexId: string): Promise<void> => {
    console.log(`Deleting complex ${complexId} via API...`);
    await api.delete(`/complexes/${complexId}`); // Assuming DELETE /api/complexes/{id} endpoint
    console.log(`Complex ${complexId} deleted successfully.`);
};

// Add mutation functions for create/update if a modal is implemented

export default function AdminComplexesPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');

  // --- Data Fetching ---
  const { data: complexes = [], isLoading: isLoadingComplexes, error: complexesError } = useQuery<BackendComplexDto[]>({
    queryKey: ['complexes'],
    queryFn: fetchComplexes,
  });

  const { data: companies = [], isLoading: isLoadingCompanies } = useQuery<BackendCompanyDto[]>({
     queryKey: ['companiesLookup'], // Use a different key for company lookup
     queryFn: fetchCompanies,
     staleTime: Infinity, // Companies don't change often
   });

  // --- Mutations ---
  const deleteMutation = useMutation({
    mutationFn: deleteComplex,
    onSuccess: (_, complexId) => {
      toast({ title: "Complex Deleted", description: "The housing complex record has been removed." });
      queryClient.invalidateQueries({ queryKey: ['complexes'] }); // Refetch complexes list
    },
    onError: (error: any, complexId) => {
      console.error(`Error deleting complex ${complexId}:`, error);
      toast({
        title: 'Error Deleting Complex',
        description: error.response?.data?.message || error.message || 'Could not remove the complex.',
        variant: 'destructive',
      });
    },
  });

  // Join complex data with company name locally (or adjust backend to provide it)
  const complexesWithCompanyNames = complexes.map(complex => ({
      ...complex,
      companyName: companies.find(c => c.id === complex.realEstateCompanyId)?.name // Find company name
  }));


  const filteredComplexes = complexesWithCompanyNames.filter(comp =>
     comp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
     (comp.companyName && comp.companyName.toLowerCase().includes(searchTerm.toLowerCase())) ||
     (comp.address && comp.address.toLowerCase().includes(searchTerm.toLowerCase()))
  );


   // --- Loading and Error States ---
   if (isLoadingComplexes || isLoadingCompanies) {
      return (
        <div className="space-y-6">
          <h1 className="text-3xl font-bold flex items-center gap-2"><Home /> Manage Housing Complexes</h1>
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

    if (complexesError) {
         return (
             <div className="space-y-6">
                 <h1 className="text-3xl font-bold flex items-center gap-2"><Home /> Manage Housing Complexes</h1>
                 <Card className="border-destructive">
                     <CardHeader><CardTitle className="text-destructive">Error Loading Complexes</CardTitle></CardHeader>
                     <CardContent><p>Could not load complex data. Please try again later. Error: {complexesError.message}</p></CardContent>
                 </Card>
             </div>
         );
     }


   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Home /> Manage Housing Complexes</h1>
         <div className="flex gap-2">
           <Button disabled> {/* TODO: Implement Add Complex Modal */}
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Complex
           </Button>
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
                  <TableCell>{comp.address || 'N/A'}</TableCell>
                  <TableCell>
                     <div className="flex items-center gap-2">
                        <Landmark className="h-4 w-4 text-muted-foreground"/>
                        {comp.companyName || comp.realEstateCompanyId || 'N/A'}
                     </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                       <DropdownMenu>
                         <DropdownMenuTrigger asChild>
                           <Button variant="ghost" className="h-8 w-8 p-0" disabled={deleteMutation.isPending && deleteMutation.variables === comp.id}>
                             <span className="sr-only">Open menu</span>
                             <MoreHorizontal className="h-4 w-4" />
                           </Button>
                         </DropdownMenuTrigger>
                         <DropdownMenuContent align="end">
                           <DropdownMenuLabel>Actions</DropdownMenuLabel>
                           <DropdownMenuItem
                              onClick={() => console.log(`Editing complex ${comp.id}`)} // Trigger edit modal
                              disabled // TODO: Implement Edit Modal
                           >
                             <Edit className="mr-2 h-4 w-4" />
                             Edit Details
                           </DropdownMenuItem>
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
                              onClick={() => deleteMutation.mutate(comp.id)}
                              disabled={deleteMutation.isPending}
                            >
                             {deleteMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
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
