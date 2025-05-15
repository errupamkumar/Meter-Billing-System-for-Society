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
 import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
 // Use backend DTO structure for clarity
 import type { ComplexLookupDto as BackendComplexDto } from '@/types/dto/lookup';
 import type { RealEstateCompanyLookupDto as BackendCompanyDto } from '@/types/dto/lookup';


// --- Form Schema ---
const complexFormSchema = z.object({
    id: z.string().optional(), // ID is present only when editing
    name: z.string().min(3, { message: "Complex name must be at least 3 characters." }),
    address: z.string().min(5, { message: "Address is required." }),
    state: z.string().optional(),
    stateCode: z.string().optional(),
    realEstateCompanyId: z.string({ required_error: "Please select a Real Estate Company." }).min(1, {message: "Real Estate Company is required."}) // Ensure it's not empty
});

type ComplexFormValues = z.infer<typeof complexFormSchema>;


// --- Backend DTOs (Ensure these match backend definitions) ---
// DTO for creating (sent to backend)
interface CreateComplexDto {
    name: string;
    address: string;
    state?: string;
    stateCode?: string;
    realEstateCompanyId: string;
}

// DTO for updating (sent to backend)
interface UpdateComplexDto extends CreateComplexDto {
    id: string;
}

// Assuming backend returns Complex DTO on success (could be ComplexLookupDto)
interface ComplexDto extends CreateComplexDto {
     id: string;
}

// --- React Query Functions ---

const fetchComplexes = async (): Promise<BackendComplexDto[]> => {
    console.log("Fetching complexes...");
    // Use the correct endpoint for fetching complexes
    const { data } = await api.get<BackendComplexDto[]>('/housing-complexes');
    console.log(`Fetched ${data.length} complexes.`);
    return data;
};

const fetchCompanies = async (): Promise<BackendCompanyDto[]> => {
    console.log("Fetching companies lookup...");
    const { data } = await api.get<BackendCompanyDto[]>('/companies'); // Use the endpoint for all companies
     console.log(`Fetched ${data.length} companies.`);
    return data;
};


const deleteComplex = async (complexId: string): Promise<void> => {
    console.log(`Deleting complex ${complexId} via API...`);
    await api.delete(`/housing-complexes/${complexId}`);
    console.log(`Complex ${complexId} deleted successfully.`);
};

// Use ComplexFormValues for input type consistency with form
const createComplex = async (complexData: ComplexFormValues): Promise<BackendComplexDto> => {
    console.log("Creating new complex:", complexData);
    // Ensure ID is not sent for creation
    const payload: CreateComplexDto = {
        name: complexData.name,
        address: complexData.address,
        state: complexData.state || undefined, // Send undefined if empty
        stateCode: complexData.stateCode || undefined, // Send undefined if empty
        realEstateCompanyId: complexData.realEstateCompanyId!, // Assert non-null, validated by schema
    };
    const { data } = await api.post<BackendComplexDto>('/housing-complexes', payload);
    console.log("Complex created:", data);
    return data;
};

// Use ComplexFormValues for input type consistency with form
const updateComplex = async (complexData: ComplexFormValues): Promise<BackendComplexDto> => {
    console.log(`Updating complex ${complexData.id}:`, complexData);
    if (!complexData.id) {
        throw new Error("Cannot update complex without an ID.");
    }
     // Ensure only necessary fields are sent, especially ID for PUT
    const payload: UpdateComplexDto = {
        id: complexData.id,
        name: complexData.name,
        address: complexData.address,
        state: complexData.state || undefined,
        stateCode: complexData.stateCode || undefined,
        realEstateCompanyId: complexData.realEstateCompanyId!,
    };
    const { data } = await api.put<BackendComplexDto>(`/housing-complexes/${complexData.id}`, payload);
    console.log("Complex updated:", data);
    return data;
};


export default function AdminComplexesPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingComplex, setEditingComplex] = useState<BackendComplexDto | null>(null);


  // --- Form ---
   const form = useForm<ComplexFormValues>({
     resolver: zodResolver(complexFormSchema),
     defaultValues: {
       id: undefined,
       name: '',
       address: '',
       state: '',
       stateCode: '',
       realEstateCompanyId: undefined,
     },
   });

  // --- Data Fetching ---
  const { data: complexes = [], isLoading: isLoadingComplexes, error: complexesError } = useQuery<BackendComplexDto[]>({
    queryKey: ['complexes'], // Changed key to avoid clash with lookup? Maybe not needed.
    queryFn: fetchComplexes,
  });

  const { data: companies = [], isLoading: isLoadingCompanies } = useQuery<BackendCompanyDto[]>({
     queryKey: ['companiesLookup'], // Consistent key
     queryFn: fetchCompanies,
     staleTime: Infinity,
   });

  // --- Mutations ---
  const deleteMutation = useMutation({
    mutationFn: deleteComplex,
    onSuccess: (_, complexId) => {
      toast({ title: "Complex Deleted", description: "The housing complex record has been removed." });
      queryClient.invalidateQueries({ queryKey: ['complexes'] });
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

   const createMutation = useMutation({
       mutationFn: createComplex,
       onSuccess: () => {
           toast({ title: 'Complex Created Successfully' });
           queryClient.invalidateQueries({ queryKey: ['complexes'] });
           setIsModalOpen(false);
           form.reset();
       },
       onError: (error: any) => {
           console.error("Error creating complex:", error);
           toast({
               title: 'Error Creating Complex',
               description: error.response?.data?.message || error.message || 'Please check the details and try again.',
               variant: 'destructive',
           });
       },
   });

    const updateMutation = useMutation({
        mutationFn: updateComplex,
        onSuccess: () => {
            toast({ title: 'Complex Updated Successfully' });
            queryClient.invalidateQueries({ queryKey: ['complexes'] });
            setIsModalOpen(false);
            form.reset();
            setEditingComplex(null);
        },
        onError: (error: any) => {
            console.error("Error updating complex:", error);
            toast({
                title: 'Error Updating Complex',
                description: error.response?.data?.message || error.message || 'Please check the details and try again.',
                variant: 'destructive',
            });
        },
    });

  // Join complex data with company name locally
  const complexesWithCompanyNames = complexes.map(complex => ({
      ...complex,
      // Ensure companyName lookup handles cases where companies might not be loaded yet
      companyName: !isLoadingCompanies && companies.find(c => c.id === complex.realEstateCompanyId)?.name
  }));


  const filteredComplexes = complexesWithCompanyNames.filter(comp =>
     comp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
     (comp.companyName && comp.companyName.toLowerCase().includes(searchTerm.toLowerCase())) ||
     (comp.address && comp.address.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // --- Event Handlers ---
    const handleAddComplex = () => {
        setEditingComplex(null);
        form.reset({
            id: undefined,
            name: '',
            address: '',
            state: '',
            stateCode: '',
            realEstateCompanyId: undefined,
        });
        setIsModalOpen(true);
    };

    const handleEditComplex = (complex: BackendComplexDto) => {
        setEditingComplex(complex);
        form.reset({
             id: complex.id,
             name: complex.name,
             address: complex.address ?? '',
             state: complex.state ?? '',
             stateCode: complex.stateCode ?? '',
             realEstateCompanyId: complex.realEstateCompanyId, // Value should be the ID
        });
        setIsModalOpen(true);
    };

     const onSubmit = (values: ComplexFormValues) => {
       console.log("Form submitted:", values);
        if (editingComplex && values.id) { // Ensure ID is present for update
            updateMutation.mutate(values);
        } else {
            // Create new complex (ensure ID is not passed)
            const createValues = { ...values };
            delete createValues.id; // Remove ID before sending for creation
            createMutation.mutate(createValues);
        }
    };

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
              {isLoadingComplexes && <p>Loading complexes...</p>}
              {isLoadingCompanies && <p>Loading companies...</p>}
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
                     <CardContent><p>Could not load complex data. Please try again later. Error: {(complexesError as Error).message}</p></CardContent>
                 </Card>
             </div>
         );
     }


   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Home /> Manage Housing Complexes</h1>
         <div className="flex gap-2">
           <Button onClick={handleAddComplex}>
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
                        {comp.companyName || <span className="text-muted-foreground italic">Loading...</span> || 'N/A'}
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
                              onClick={() => handleEditComplex(comp)}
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

       {/* Add/Edit Modal */}
       <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="sm:max-w-[425px]">
             <DialogHeader>
                <DialogTitle>{editingComplex ? 'Edit Complex' : 'Add New Complex'}</DialogTitle>
                <DialogDescription>
                   {editingComplex ? 'Update the details for this housing complex.' : 'Enter the details for the new housing complex.'}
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
                            <FormLabel>Complex Name</FormLabel>
                            <FormControl>
                               <Input placeholder="e.g., Sunrise Apartments" {...field} />
                            </FormControl>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                   <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Address</FormLabel>
                            <FormControl>
                               <Input placeholder="e.g., 123 Main St, Anytown" {...field} />
                            </FormControl>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                   <FormField
                      control={form.control}
                      name="state"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>State (Optional)</FormLabel>
                            <FormControl>
                               <Input placeholder="e.g., California" {...field} />
                            </FormControl>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                   <FormField
                      control={form.control}
                      name="stateCode"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>State Code (Optional)</FormLabel>
                            <FormControl>
                               <Input placeholder="e.g., CA" {...field} />
                            </FormControl>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                   <FormField
                      control={form.control}
                      name="realEstateCompanyId"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Real Estate Company</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ''} disabled={isLoadingCompanies}>
                               <FormControl>
                                  <SelectTrigger>
                                     <SelectValue placeholder={isLoadingCompanies ? "Loading companies..." : "Select a company..."} />
                                  </SelectTrigger>
                               </FormControl>
                               <SelectContent>
                                  {companies.map((company) => (
                                     <SelectItem key={company.id} value={company.id}>
                                        {company.name}
                                     </SelectItem>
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
                         {editingComplex ? 'Save Changes' : 'Create Complex'}
                      </Button>
                   </DialogFooter>
                </form>
             </Form>
          </DialogContent>
       </Dialog>
    </div>
  );
}
    