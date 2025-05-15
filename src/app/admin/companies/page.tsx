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
import { MoreHorizontal, PlusCircle, Trash2, Edit, Landmark, Loader2 } from "lucide-react";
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
 import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {zodResolver} from "@hookform/resolvers/zod";
import {useForm} from "react-hook-form";
import * as z from "zod";
 // Interface matching backend DTO (adjust if necessary)
 interface RealEstateCompanyDto {
    id: string;
    name: string;
    regnNo?: string;
    address?: string;
    pan?: string;
    gstin?: string;
    sac?: string;
    logoUrl?: string;
 }


// --- React Query Functions ---

const fetchCompanies = async (): Promise<RealEstateCompanyDto[]> => {
    console.log("Fetching companies...");
    const { data } = await api.get<RealEstateCompanyDto[]>('/companies'); // Assuming /api/companies endpoint
    console.log(`Fetched ${data.length} companies.`);
    return data;
};

const deleteCompany = async (companyId: string): Promise<void> => {
    console.log(`Deleting company ${companyId} via API...`);
    await api.delete(`/companies/${companyId}`); // Assuming DELETE /api/companies/{id} endpoint
    console.log(`Company ${companyId} deleted successfully.`);
};

const createCompany = async (companyData: RealEstateCompanyDto): Promise<RealEstateCompanyDto> => {
    console.log("Creating new company:", companyData);
    const { data } = await api.post<RealEstateCompanyDto>('/companies', companyData);
    console.log("Company created:", data);
    return data;
};

const updateCompany = async (companyData: RealEstateCompanyDto): Promise<RealEstateCompanyDto> => {
    console.log(`Updating company ${companyData.id}:`, companyData);
    const { data } = await api.put<RealEstateCompanyDto>(`/companies/${companyData.id}`, companyData);
    console.log("Company updated:", data);
    return data;
};

const companyFormSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(3, {message: "Name must be at least 3 characters."}),
    regnNo: z.string().optional(),
    address: z.string().optional(),
    pan: z.string().optional(),
    gstin: z.string().optional(),
    sac: z.string().optional(),
    logoUrl: z.string().optional(),
});

type CompanyFormValues = z.infer<typeof companyFormSchema>;

export default function AdminCompaniesPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
    const [open, setOpen] = useState(false);
    const [editCompany, setEditCompany] = useState<RealEstateCompanyDto | null>(null);

  // --- Data Fetching ---
  const { data: companies = [], isLoading, error } = useQuery<RealEstateCompanyDto[]>({
    queryKey: ['companies'],
    queryFn: fetchCompanies,
  });

    const form = useForm<CompanyFormValues>({
        resolver: zodResolver(companyFormSchema),
        defaultValues: {
            id: "",
            name: "",
            regnNo: "",
            address: "",
            pan: "",
            gstin: "",
            sac: "",
            logoUrl: "",
        },
    });

  // --- Mutations ---
  const deleteMutation = useMutation({
    mutationFn: deleteCompany,
    onSuccess: (_, companyId) => {
      toast({ title: "Company Deleted", description: "The real estate company record has been removed." });
      queryClient.invalidateQueries({ queryKey: ['companies'] }); // Refetch companies list
    },
    onError: (error: any, companyId) => {
      console.error(`Error deleting company ${companyId}:`, error);
      toast({
        title: 'Error Deleting Company',
        description: error.response?.data?.message || error.message || 'Could not remove the company.',
        variant: 'destructive',
      });
    },
  });

    const createMutation = useMutation({
        mutationFn: createCompany,
        onSuccess: () => {
            toast({title: 'Company Created'});
            queryClient.invalidateQueries({queryKey: ['companies']});
            setOpen(false);
            form.reset();
        },
        onError: (error: any) => {
            toast({
                title: 'Error Creating Company',
                description: error.response?.data?.message || error.message,
                variant: 'destructive'
            });
        },
    });

    const updateMutation = useMutation({
        mutationFn: updateCompany,
        onSuccess: () => {
            toast({title: 'Company Updated'});
            queryClient.invalidateQueries({queryKey: ['companies']});
            setOpen(false);
            form.reset();
        },
        onError: (error: any) => {
            toast({
                title: 'Error Updating Company',
                description: error.response?.data?.message || error.message,
                variant: 'destructive'
            });
        },
    });


  const filteredCompanies = companies.filter(comp =>
     comp.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

   const handleAddCompany = () => {
       setEditCompany(null);
       form.reset();
       setOpen(true);
   };

   const handleEditCompany = (company: RealEstateCompanyDto) => {
        setEditCompany(company);
        form.setValue("id", company.id);
        form.setValue("name", company.name);
        form.setValue("regnNo", company.regnNo || "");
        form.setValue("address", company.address || "");
        form.setValue("pan", company.pan || "");
        form.setValue("gstin", company.gstin || "");
        form.setValue("sac", company.sac || "");
        form.setValue("logoUrl", company.logoUrl || "");
        setOpen(true);
   }

   const onSubmit = async (values: CompanyFormValues) => {
         if (editCompany) {
            // If editing, update the company
            updateMutation.mutate(values);
         } else {
             // If not editing, create a new company
             createMutation.mutate(values);
         }
   }

  // --- Loading and Error States ---
  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Landmark /> Manage Real Estate Companies</h1>
        <Card>
          <CardHeader>
            <CardTitle>Loading Companies...</CardTitle>
          </CardHeader>
          <CardContent>
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Landmark /> Manage Real Estate Companies</h1>
        <Card className="border-destructive">
          <CardHeader><CardTitle className="text-destructive">Error Loading Companies</CardTitle></CardHeader>
          <CardContent><p>Could not load company data. Please try again later. Error: {error.message}</p></CardContent>
        </Card>
      </div>
    );
  }


   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Landmark /> Manage Real Estate Companies</h1>
         <div className="flex gap-2">
           <Button onClick={handleAddCompany}>
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Company
           </Button>
         </div>
      </div>

       <Input
          placeholder="Search by company name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm"
        />

       <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Company Name</TableHead>
              <TableHead>Address</TableHead>
              <TableHead>GSTIN</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCompanies.length > 0 ? (
              filteredCompanies.map((comp) => (
                <TableRow key={comp.id}>
                  <TableCell className="font-medium">{comp.name}</TableCell>
                  <TableCell>{comp.address || 'N/A'}</TableCell>
                  <TableCell>{comp.gstin || 'N/A'}</TableCell>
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
                              onClick={() => handleEditCompany(comp)} // Trigger edit modal
                           >
                             <Edit className="mr-2 h-4 w-4" />
                             Edit Details
                           </DropdownMenuItem>
                           <DropdownMenuSeparator />
                           <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Company
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                         </DropdownMenuContent>
                       </DropdownMenu>

                       {/* Delete Confirmation Dialog */}
                       <AlertDialogContent>
                         <AlertDialogHeader>
                           <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                           <AlertDialogDescription>
                             This action cannot be undone. This will permanently delete the company record
                             for <span className="font-semibold">{comp.name}</span>. Associated complexes, buildings, etc., might also be affected or orphaned.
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
                             Delete Company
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
                  No companies found matching your criteria.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
       {/* Add Pagination component here if needed */}

        <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{editCompany ? "Edit Company" : "Add Company"}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {editCompany ? "Update the company details here." : "Create a new company record."}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="id"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel>ID</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Id" {...field} readOnly={!!editCompany}/>
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="name"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Name" {...field} />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="regnNo"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Registration Number</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Registration Number" {...field} />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="address"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Address</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Address" {...field} />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="pan"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel>PAN</FormLabel>
                                        <FormControl>
                                            <Input placeholder="PAN" {...field} />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="gstin"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel>GSTIN</FormLabel>
                                        <FormControl>
                                            <Input placeholder="GSTIN" {...field} />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="sac"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel>SAC</FormLabel>
                                        <FormControl>
                                            <Input placeholder="SAC" {...field} />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="logoUrl"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel>Logo URL</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Logo URL" {...field} />
                                        </FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                            <AlertDialogFooter>
                                <AlertDialogCancel onClick={() => setOpen(false)}>Cancel</AlertDialogCancel>
                                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                                    {createMutation.isPending || updateMutation.isPending ? (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                                    ) : (
                                        "Submit"
                                    )}
                                </Button>
                            </AlertDialogFooter>
                        </form>
                    </Form>
                </CardContent>
            </AlertDialogContent>
        </AlertDialog>
    </div>
  );
}
