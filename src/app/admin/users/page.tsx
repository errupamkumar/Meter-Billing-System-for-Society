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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
 import {
   Dialog,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
   DialogClose
 } from "@/components/ui/dialog";
 import {
   Form,
   FormControl,
   FormField,
   FormItem,
   FormLabel,
   FormMessage,
 } from "@/components/ui/form";
import { MoreHorizontal, PlusCircle, Trash2, Edit, UserPlus, Filter, KeyRound, Loader2, Eye } from "lucide-react"; // Added Eye icon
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// Import the UserDto type correctly
import type { UserDto, CreateUserDto, UpdateUserDto } from '@/types/dto'; // Add Create/Update DTOs
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Link from 'next/link'; // Import Link

// --- Zod Schema for User Form ---
const userFormSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(2, { message: "Name must be at least 2 characters." }),
    email: z.string().email({ message: "Invalid email address." }),
    phone: z.string().optional(),
    role: z.enum(['ADMIN', 'STAFF', 'RESIDENT'], { required_error: "Role is required." }),
    status: z.enum(['ACTIVE', 'INACTIVE'], { required_error: "Status is required." }),
    // Password only for creation, make it optional and refine later
    password: z.string().optional(),
}).refine(data => !!data.id || (data.password && data.password.length >= 6), { // Require password only if no ID (creation)
    message: "Password must be at least 6 characters for new users.",
    path: ["password"],
});

type UserFormValues = z.infer<typeof userFormSchema>;

// --- React Query Functions ---

const fetchUsers = async (): Promise<UserDto[]> => {
    console.log("Fetching users...");
    const { data } = await api.get<UserDto[]>('/users'); // Assuming /api/users endpoint
    console.log(`Fetched ${data.length} users.`);
    return data;
};

const deleteUser = async (userId: string): Promise<void> => {
    console.log(`Deleting user account ${userId} via API...`);
    await api.delete(`/users/${userId}`); // Assuming DELETE /api/users/{id} endpoint
    console.log(`User account ${userId} deleted successfully.`);
};

const createUser = async (userData: CreateUserDto): Promise<UserDto> => {
    console.log("Creating new user:", userData);
    const { data } = await api.post<UserDto>('/users', userData); // POST to /api/users
    console.log("User created:", data);
    return data;
};

const updateUser = async (userData: UpdateUserDto): Promise<UserDto> => {
    console.log(`Updating user ${userData.id}:`, userData);
    const { data } = await api.put<UserDto>(`/users/${userData.id}`, userData); // PUT to /api/users/{id}
    console.log("User updated:", data);
    return data;
};

// --- Component ---

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'ADMIN' | 'STAFF' | 'RESIDENT'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserDto | null>(null);

  // --- Form ---
   const form = useForm<UserFormValues>({
     resolver: zodResolver(userFormSchema),
     defaultValues: {
       id: undefined,
       name: '',
       email: '',
       phone: '',
       role: undefined,
       status: 'ACTIVE',
       password: '',
     },
   });


  // --- Data Fetching ---
  const { data: users = [], isLoading, error } = useQuery<UserDto[]>({
    queryKey: ['users'],
    queryFn: fetchUsers,
  });

  // --- Mutations ---
  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: (_, userId) => {
      toast({ title: "User Account Deleted", description: "The user account has been removed successfully." });
      queryClient.invalidateQueries({ queryKey: ['users'] }); // Refetch users list
    },
    onError: (error: any, userId) => {
      console.error(`Error deleting user account ${userId}:`, error);
      toast({
        title: 'Error Deleting User',
        description: error.response?.data?.message || error.message || 'Could not remove the user account.',
        variant: 'destructive',
      });
    },
  });

   const createMutation = useMutation({
       mutationFn: createUser,
       onSuccess: () => {
           toast({ title: 'User Created Successfully' });
           queryClient.invalidateQueries({ queryKey: ['users'] });
           setIsModalOpen(false);
           form.reset();
       },
       onError: (error: any) => {
           console.error("Error creating user:", error);
           toast({
               title: 'Error Creating User',
               description: error.response?.data?.message || error.message || 'Please check the details and try again.',
               variant: 'destructive',
           });
       },
   });

    const updateMutation = useMutation({
        mutationFn: updateUser,
        onSuccess: () => {
            toast({ title: 'User Updated Successfully' });
            queryClient.invalidateQueries({ queryKey: ['users'] });
            setIsModalOpen(false);
            form.reset();
            setEditingUser(null);
        },
        onError: (error: any) => {
            console.error("Error updating user:", error);
            toast({
                title: 'Error Updating User',
                description: error.response?.data?.message || error.message || 'Please check the details and try again.',
                variant: 'destructive',
            });
        },
    });


  const filteredUsers = users.filter(user => {
     const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           user.email.toLowerCase().includes(searchTerm.toLowerCase());
     const matchesRole = filterRole === 'all' || user.role === filterRole;
     return matchesSearch && matchesRole;
  });

  const getRoleBadgeVariant = (role: UserDto['role']): 'default' | 'secondary' | 'outline' => {
     switch (role) {
       case 'ADMIN': return 'default';
       case 'STAFF': return 'secondary';
       case 'RESIDENT': return 'outline';
       default: return 'outline';
     }
   };

   // --- Event Handlers ---
    const handleAddUser = () => {
        setEditingUser(null);
        form.reset({ // Reset form for creation
            id: undefined,
            name: '',
            email: '',
            phone: '',
            role: undefined,
            status: 'ACTIVE',
            password: '',
        });
        setIsModalOpen(true);
    };

    const handleEditUser = (user: UserDto) => {
        setEditingUser(user);
        form.reset({ // Populate form for editing
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone ?? '',
            role: user.role,
            status: user.status,
            password: '', // Clear password field for editing
        });
        setIsModalOpen(true);
    };

     const onSubmit = (values: UserFormValues) => {
       console.log("Form submitted:", values);
        if (editingUser && values.id) {
            // Prepare Update DTO (exclude password)
            const updatePayload: UpdateUserDto = {
                 id: values.id,
                 name: values.name,
                 email: values.email,
                 phone: values.phone,
                 role: values.role,
                 status: values.status,
            };
            updateMutation.mutate(updatePayload);
        } else {
            // Prepare Create DTO (include password)
            const createPayload: CreateUserDto = {
                 name: values.name,
                 email: values.email,
                 phone: values.phone,
                 role: values.role,
                 status: values.status,
                 password: values.password!, // Assert non-null (validated by schema)
            };
            createMutation.mutate(createPayload);
        }
    };

  // --- Loading and Error States ---
  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold flex items-center gap-2"><KeyRound /> Manage User Accounts</h1>
        <Card>
          <CardHeader>
            <CardTitle>Loading Users...</CardTitle>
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
        <h1 className="text-3xl font-bold flex items-center gap-2"><KeyRound /> Manage User Accounts</h1>
        <Card className="border-destructive">
          <CardHeader><CardTitle className="text-destructive">Error Loading Users</CardTitle></CardHeader>
          <CardContent><p>Could not load user account data. Please try again later. Error: {(error as Error).message}</p></CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><KeyRound /> Manage User Accounts</h1>
         <div className="flex gap-2">
           <Button onClick={handleAddUser}> {/* Enabled Add button */}
             <UserPlus className="mr-2 h-4 w-4" /> Add New User Account
           </Button>
         </div>
      </div>
       <p className="text-muted-foreground">Manage login credentials, roles, and account status. Unit assignments are managed separately.</p>

      <div className="flex flex-col md:flex-row items-center gap-4">
         <Input
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Filter className="mr-2 h-4 w-4" />
                Filter by Role ({filterRole === 'all' ? 'All' : filterRole.charAt(0) + filterRole.slice(1).toLowerCase()})
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Filter by Role</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setFilterRole('all')}>All Roles</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setFilterRole('ADMIN')}>Admin</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setFilterRole('STAFF')}>Staff</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setFilterRole('RESIDENT')}>Resident</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                     <Badge variant={getRoleBadgeVariant(user.role)}>
                      {user.role.charAt(0) + user.role.slice(1).toLowerCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.status === 'ACTIVE' ? 'secondary' : 'destructive'}>
                        {user.status.charAt(0) + user.status.slice(1).toLowerCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0" disabled={deleteMutation.isPending && deleteMutation.variables === user.id}>
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          {user.role === 'RESIDENT' && (
                              <DropdownMenuItem asChild>
                                <Link href={`/admin/residents/${user.id}`}>
                                    <Eye className="mr-2 h-4 w-4" /> View Details
                                </Link>
                              </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                             onClick={() => handleEditUser(user)} // Enabled Edit
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            Edit Account
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                           <AlertDialogTrigger asChild>
                             <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10">
                               <Trash2 className="mr-2 h-4 w-4" />
                               Delete Account
                             </DropdownMenuItem>
                           </AlertDialogTrigger>
                        </DropdownMenuContent>
                      </DropdownMenu>

                      {/* Delete Confirmation Dialog */}
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the user account
                             for <span className="font-semibold">{user.name} ({user.email})</span> and remove their login access.
                             This may also remove their association with any units.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                             className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                             onClick={() => deleteMutation.mutate(user.id)}
                             disabled={deleteMutation.isPending}
                           >
                            {deleteMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            Delete User Account
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center"> {/* Adjusted colspan */}
                  No user accounts found matching your criteria.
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
                <DialogTitle>{editingUser ? 'Edit User Account' : 'Add New User Account'}</DialogTitle>
                <DialogDescription>
                   {editingUser ? 'Update the user\'s details.' : 'Enter the details for the new user.'}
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
                            <FormLabel>Full Name</FormLabel>
                            <FormControl>
                               <Input placeholder="e.g., John Doe" {...field} />
                            </FormControl>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                   <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Email Address</FormLabel>
                            <FormControl>
                               <Input type="email" placeholder="e.g., john.doe@example.com" {...field} />
                            </FormControl>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                   <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Phone (optional)</FormLabel>
                            <FormControl>
                               <Input type="tel" placeholder="e.g., +919876500001" {...field} value={field.value ?? ''} />
                            </FormControl>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                    {/* Password field only for creation */}
                    {!editingUser && (
                         <FormField
                              control={form.control}
                              name="password"
                              render={({ field }) => (
                                   <FormItem>
                                      <FormLabel>Password</FormLabel>
                                      <FormControl>
                                         <Input type="password" placeholder="Enter initial password" {...field} />
                                      </FormControl>
                                      <FormMessage />
                                   </FormItem>
                              )}
                         />
                    )}
                    <FormField
                      control={form.control}
                      name="role"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Role</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ''}>
                               <FormControl>
                                  <SelectTrigger>
                                     <SelectValue placeholder="Select a role..." />
                                  </SelectTrigger>
                               </FormControl>
                               <SelectContent>
                                  <SelectItem value="ADMIN">Admin</SelectItem>
                                  <SelectItem value="STAFF">Staff</SelectItem>
                                  <SelectItem value="RESIDENT">Resident</SelectItem>
                               </SelectContent>
                            </Select>
                            <FormMessage />
                         </FormItem>
                      )}
                   />
                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                         <FormItem>
                            <FormLabel>Status</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ''}>
                               <FormControl>
                                  <SelectTrigger>
                                     <SelectValue placeholder="Select account status..." />
                                  </SelectTrigger>
                               </FormControl>
                               <SelectContent>
                                  <SelectItem value="ACTIVE">Active</SelectItem>
                                  <SelectItem value="INACTIVE">Inactive</SelectItem>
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
                         {editingUser ? 'Save Changes' : 'Create User'}
                      </Button>
                   </DialogFooter>
                </form>
             </Form>
          </DialogContent>
       </Dialog>
    </div>
  );
}
