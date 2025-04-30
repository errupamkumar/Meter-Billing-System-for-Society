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
import { MoreHorizontal, PlusCircle, Trash2, Edit, UserPlus, Filter } from "lucide-react";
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

// Mock data structure for users (replace with API call and state management)
interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'staff' | 'user';
  apartment?: string; // Relevant for 'user' role
  status: 'active' | 'inactive';
}

const mockUsers: User[] = [
  { id: 'user1', name: 'Alice Admin', email: 'alice@example.com', role: 'admin', status: 'active' },
  { id: 'user2', name: 'Bob Staff', email: 'bob@example.com', role: 'staff', status: 'active' },
  { id: 'user3', name: 'Charlie User', email: 'charlie@example.com', role: 'user', apartment: 'Apt 101', status: 'active' },
  { id: 'user4', name: 'David Resident', email: 'david@example.com', role: 'user', apartment: 'Apt 102', status: 'inactive' },
  { id: 'user5', name: 'Eve Staff', email: 'eve@example.com', role: 'staff', status: 'active' },
];


export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>(mockUsers); // Replace with actual state management
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'staff' | 'user'>('all');

  // Mock delete function (replace with API call)
  const handleDeleteUser = async (userId: string) => {
    console.log(`Deleting user ${userId}`);
     await new Promise(resolve => setTimeout(resolve, 500)); // Simulate API delay
     setUsers(prevUsers => prevUsers.filter(user => user.id !== userId));
     toast({ title: "User Deleted", description: "The user has been removed successfully." });
     return true; // Assume success
  };

  const filteredUsers = users.filter(user => {
     const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           user.email.toLowerCase().includes(searchTerm.toLowerCase());
     const matchesRole = filterRole === 'all' || user.role === filterRole;
     return matchesSearch && matchesRole;
  });

  const getRoleBadgeVariant = (role: User['role']): 'default' | 'secondary' | 'outline' => {
     switch (role) {
       case 'admin': return 'default';
       case 'staff': return 'secondary';
       case 'user': return 'outline';
       default: return 'outline';
     }
   };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Manage Users</h1>
         <div className="flex gap-2">
           <Button>
             <UserPlus className="mr-2 h-4 w-4" /> Add New User
           </Button>
           {/* Add User Modal/Form would be triggered here */}
         </div>
      </div>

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
                Filter by Role ({filterRole === 'all' ? 'All' : filterRole.charAt(0).toUpperCase() + filterRole.slice(1)})
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Filter by Role</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setFilterRole('all')}>All Roles</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setFilterRole('admin')}>Admin</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setFilterRole('staff')}>Staff</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setFilterRole('user')}>User (Resident)</DropdownMenuItem>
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
              <TableHead>Apartment</TableHead>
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
                      {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell>{user.apartment || 'N/A'}</TableCell>
                  <TableCell>
                    <Badge variant={user.status === 'active' ? 'secondary' : 'destructive'}>
                        {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                    </Badge>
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
                             onClick={() => console.log(`Editing user ${user.id}`)} // Trigger edit modal/form
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                           {/* Wrap Delete in AlertDialogTrigger */}
                           <AlertDialogTrigger asChild>
                             <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10">
                               <Trash2 className="mr-2 h-4 w-4" />
                               Delete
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
                             for <span className="font-semibold">{user.name}</span> and remove their associated data.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                             className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                             onClick={() => handleDeleteUser(user.id)}
                           >
                            Delete User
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
                  No users found matching your criteria.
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
