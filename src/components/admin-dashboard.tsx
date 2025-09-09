

'use client';

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "./ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Badge } from "./ui/badge";
import { deleteUserAction, getUsersAction } from "@/app/actions";
import { type User } from "@/lib/users-db";
import { Loader2, Users, Building, Wheat, Eye, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { ArrowUpDown } from "lucide-react";
import {
    ColumnDef,
    flexRender,
    getCoreRowModel,
    getSortedRowModel,
    SortingState,
    useReactTable,
} from "@tanstack/react-table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Contract, fetchContractsForUser } from "@/lib/contracts-db";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

type UserData = {
    id: string;
    name: string;
    contact: string;
    location: string;
    role: 'farmer' | 'company';
    details: User;
};

export function AdminDashboard() {
  const [farmers, setFarmers] = useState<UserData[]>([]);
  const [companies, setCompanies] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [companySorting, setCompanySorting] = useState<SortingState>([]);
  
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [userContracts, setUserContracts] = useState<Contract[]>([]);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserData | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const loadUsers = async () => {
        setIsLoading(true);
        const res = await getUsersAction();
        if (res.success && res.data) {
            const allUsers = res.data;
            
            const farmerData = allUsers
                .filter(u => u.role === 'farmer')
                .map(u => ({
                    id: u.id,
                    name: u.name || 'N/A',
                    contact: u.phoneNumber || 'N/A',
                    location: (u.city && u.state) ? `${u.city}, ${u.state}` : (u.location || 'N/A'),
                    role: u.role,
                    details: u
                }));

            const companyData = allUsers
                .filter(u => u.role === 'company')
                .map(u => ({
                    id: u.id,
                    name: u.companyName || u.name || 'NA',
                    contact: u.email || 'N/A',
                    location: (u.city && u.state) ? `${u.city}, ${u.state}` : (u.location || 'N/A'),
                    role: u.role,
                    details: u
                }));

            setFarmers(farmerData);
            setCompanies(companyData);
        }
        setIsLoading(false);
    };

  const handleViewDetails = async (user: UserData) => {
    setSelectedUser(user);
    setIsDetailsOpen(true);
    setIsDetailsLoading(true);
    const contracts = await fetchContractsForUser(user.id, user.role);
    setUserContracts(contracts);
    setIsDetailsLoading(false);
  };

  const handleDeleteClick = (user: UserData) => {
    setUserToDelete(user);
    setIsDeleteDialogOpen(true);
  }

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    const result = await deleteUserAction(userToDelete.id);
    if (result.success) {
        toast({ title: "User Deleted", description: `${userToDelete.name} has been successfully deleted.` });
        await loadUsers(); // Refresh the user lists
    } else {
        toast({ variant: 'destructive', title: "Error", description: result.error });
    }
    setIsDeleting(false);
    setIsDeleteDialogOpen(false);
    setUserToDelete(null);
  }
  
  const columns: ColumnDef<UserData>[] = [
    {
        accessorKey: "name",
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    Name
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
            )
        },
        cell: ({ row }) => (
            <div className="font-medium">{row.getValue("name")}</div>
        ),
    },
    {
        accessorKey: "contact",
        header: "Contact",
    },
    {
        accessorKey: "location",
        header: "Location",
    },
    {
        accessorKey: "details.landSizeAcres",
        header: "Land (Acres)",
        cell: ({ row }) => {
            const user = row.original;
            return user.role === 'farmer' ? user.details.landSizeAcres : 'N/A';
        }
    },
     {
        accessorKey: "details.email",
        header: "Email",
        cell: ({ row }) => {
            const user = row.original;
            return user.role === 'company' ? user.details.email : 'N/A';
        }
    },
    {
        id: "actions",
        cell: ({ row }) => {
            const user = row.original
            return (
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => handleViewDetails(user)}>
                        <Eye className="h-4 w-4" />
                    </Button>
                     <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDeleteClick(user)}>
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            )
        }
    }
  ];

  useEffect(() => {
    loadUsers();
  }, []);

  const farmerTable = useReactTable({
      data: farmers,
      columns,
      getCoreRowModel: getCoreRowModel(),
      onSortingChange: setSorting,
      getSortedRowModel: getSortedRowModel(),
      state: {
          sorting,
      },
  });

  const companyTable = useReactTable({
      data: companies,
      columns,
      getCoreRowModel: getCoreRowModel(),
      onSortingChange: setCompanySorting,
      getSortedRowModel: getSortedRowModel(),
      state: {
          sorting: companySorting,
      },
  });

  const renderTable = (table, title, icon) => (
      <Card>
          <CardHeader>
              <div className="flex items-center gap-2">
                  {icon}
                  <CardTitle>{title}</CardTitle>
              </div>
          </CardHeader>
          <CardContent>
              <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map(headerGroup => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map(header => (
                                    <TableHead key={header.id}>
                                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map(row => (
                                <TableRow key={row.id}>
                                    {row.getVisibleCells().map(cell => (
                                        <TableCell key={cell.id}>
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={columns.length} className="h-24 text-center">
                                    No results.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
              </div>
          </CardContent>
      </Card>
  );

  const renderUserDetails = () => {
    if (!selectedUser) return null;
    const details = selectedUser.details;
    
    return (
        <div className="space-y-4 text-sm">
            {details.role === 'farmer' ? (
                <>
                    <p><strong>Phone:</strong> {details.phoneNumber}</p>
                    <p><strong>Aadhaar:</strong> {details.aadhaarNumber}</p>
                    <p><strong>Address:</strong> {`${details.address}, ${details.city}, ${details.state} - ${details.pincode}`}</p>
                    <p><strong>Land Size:</strong> {details.landSizeAcres} acres</p>
                </>
            ) : (
                <>
                 <p><strong>Email:</strong> {details.email}</p>
                 <p><strong>Location:</strong> {`${details.city}, ${details.state}`}</p>
                </>
            )}

            <h3 className="font-bold mt-4 pt-2 border-t">Contract Activity</h3>
            {isDetailsLoading ? (
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Loading contracts...</span>
                </div>
            ) : userContracts.length > 0 ? (
                <ul className="list-disc pl-5 space-y-1">
                    {userContracts.map(c => <li key={c.id}>{c.cropType} with {c.role === 'farmer' ? c.companyName : c.farmerName} (<Badge variant={c.status === 'Active' ? 'default' : (c.status === 'Rejected' ? 'destructive' : 'secondary')} className="text-xs">{c.status}</Badge>)</li>)}
                </ul>
            ) : (
                <p className="text-muted-foreground">No contract activity found.</p>
            )}
        </div>
    )
  }

  if (isLoading) {
      return (
          <div className="flex h-full w-full items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin" />
          </div>
      )
  }

  return (
    <div className="p-4 md:p-8 space-y-8">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="bg-primary text-primary-foreground p-3 rounded-full">
                <Users className="h-6 w-6"/>
            </div>
            <div>
                <CardTitle>User Management</CardTitle>
                <CardDescription>View and manage all registered users.</CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>
      
      {renderTable(farmerTable, "Farmers", <Wheat className="h-6 w-6 text-green-600" />)}
      {renderTable(companyTable, "Companies", <Building className="h-6 w-6 text-blue-600" />)}

       <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>User Details: {selectedUser?.name}</DialogTitle>
                     <div className="text-sm text-muted-foreground pt-1">
                        <Badge variant={selectedUser?.role === 'farmer' ? 'default' : 'secondary'}>{selectedUser?.role}</Badge>
                    </div>
                </DialogHeader>
                
                {renderUserDetails()}

            </DialogContent>
        </Dialog>

        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete the user account for <span className="font-bold">{userToDelete?.name}</span> and remove their data from our servers.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setUserToDelete(null)}>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleConfirmDelete} disabled={isDeleting}>
                         {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Delete User
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </div>
  );
}
