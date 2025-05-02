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
import { MoreHorizontal, PlusCircle, Trash2, Edit, UserPlus, Filter, KeyRound, Loader2 } from "lucide-react";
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

// Interface matching backend User DTO
interface UserDto {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'STAFF' | 'RESIDENT'; // Match backend enum casing
  status: 'ACTIVE' | 'INACTIVE'; // Match backend enum casing
}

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

// Add mutation functions for create/update if a modal is implemented

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'ADMIN' | 'STAFF' | 'RESIDENT'>('all');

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
          <CardContent><p>Could not load user account data. Please try again later. Error: {error.message}</p></CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><KeyRound /> Manage User Accounts</h1>
         <div className="flex gap-2">
           <Button disabled> {/* TODO: Implement Add User Modal */}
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
                          <DropdownMenuItem
                             onClick={() => console.log(`Editing user ${user.id}`)} // Trigger edit modal/form
                             disabled // TODO: Implement Edit User Modal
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
    </div>
  );
}
