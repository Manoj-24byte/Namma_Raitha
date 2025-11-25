

'use client';

import { useEffect, useState, useMemo } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "./ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Badge } from "./ui/badge";
import { deleteUserAction, getUsersAction, approveSellerAction, rejectSellerAction } from "@/app/actions";
import { type User, fetchAllSellers, Seller } from "@/lib/users-db";
import { Loader2, Users, Building, Wheat, Eye, Trash2, User as UserIcon, CheckCircle, XCircle } from "lucide-react";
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Contract, fetchContractsForUser } from "@/lib/contracts-db";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/context/language-context";
import { Input } from "./ui/input";

type UserData = User & { displayName: string };


function SellerVerificationTable() {
    const [sellers, setSellers] = useState<Seller[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [actioningSellerId, setActioningSellerId] = useState<string | null>(null);
    const [rejectionReason, setRejectionReason] = useState('');
    const [sellerToReject, setSellerToReject] = useState<Seller | null>(null);

    const { toast } = useToast();

    const loadSellers = async () => {
        setIsLoading(true);
        try {
            const allSellers = await fetchAllSellers();
            setSellers(allSellers.filter(s => ['pending', 'needs_correction'].includes(s.status)));
        } catch (e) {
            toast({ variant: 'destructive', title: "Error", description: "Failed to load sellers for verification."})
        }
        setIsLoading(false);
    };

    useEffect(() => {
        loadSellers();
    }, []);

    const handleApprove = async (sellerId: string) => {
        setActioningSellerId(sellerId);
        const result = await approveSellerAction(sellerId);
        if (result.success) {
            toast({ title: 'Seller Approved', description: 'The seller can now log in to their dashboard.' });
            await loadSellers(); // Refresh list
        } else {
            toast({ variant: 'destructive', title: 'Approval Failed', description: result.error });
        }
        setActioningSellerId(null);
    };

    const handleReject = async () => {
        if (!sellerToReject || !rejectionReason) return;
        setActioningSellerId(sellerToReject.id);
        const result = await rejectSellerAction(sellerToReject.id, rejectionReason);
        if (result.success) {
            toast({ title: 'Seller Rejected', description: 'The seller has been notified.' });
            setSellerToReject(null);
            setRejectionReason('');
            await loadSellers(); // Refresh list
        } else {
            toast({ variant: 'destructive', title: 'Rejection Failed', description: result.error });
        }
        setActioningSellerId(null);
    }
    
    if (isLoading) {
        return <div className="flex justify-center p-4"><Loader2 className="h-6 w-6 animate-spin" /></div>
    }

    if (sellers.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Seller Verification</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground text-center py-4">No pending seller registrations.</p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className="border-amber-500">
            <CardHeader>
                <CardTitle>Seller Verification Queue</CardTitle>
                <CardDescription>Review and approve new seller registrations.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Business Name</TableHead>
                            <TableHead>Contact</TableHead>
                            <TableHead>License</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sellers.map(seller => (
                            <TableRow key={seller.id}>
                                <TableCell className="font-medium">{seller.businessName}</TableCell>
                                <TableCell>{seller.email}<br/>{seller.phone}</TableCell>
                                <TableCell>
                                    <Button asChild variant="link" className="p-0 h-auto">
                                        <a href={seller.licenseUrl} target="_blank" rel="noopener noreferrer">View License</a>
                                    </Button>
                                </TableCell>
                                 <TableCell>
                                    <Badge variant={seller.status === 'pending' ? 'secondary' : 'outline'}>{seller.status === 'needs_correction' ? 'Needs Correction' : 'Pending'}</Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                    {actioningSellerId === seller.id ? <Loader2 className="h-4 w-4 animate-spin ml-auto" /> : (
                                        <div className="flex gap-2 justify-end">
                                            <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700" onClick={() => setSellerToReject(seller)}>
                                                <XCircle className="mr-2 h-4 w-4" /> Reject
                                            </Button>
                                            <Button size="sm" onClick={() => handleApprove(seller.id)}>
                                                <CheckCircle className="mr-2 h-4 w-4" /> Approve
                                            </Button>
                                        </div>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
             <Dialog open={!!sellerToReject} onOpenChange={() => setSellerToReject(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Reject Seller: {sellerToReject?.businessName}</DialogTitle>
                        <DialogDescription>Please provide a reason for rejection. This will be shown to the seller.</DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <Input 
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="e.g., License is expired or invalid."
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setSellerToReject(null)}>Cancel</Button>
                        <Button variant="destructive" onClick={handleReject} disabled={!rejectionReason}>Confirm Rejection</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card>
    )
}

export function AdminDashboard() {
  const [farmers, setFarmers] = useState<UserData[]>([]);
  const [companies, setCompanies] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sorting, setSorting] = useState<SortingState>([]);
  
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [userContracts, setUserContracts] = useState<Contract[]>([]);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserData | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const { getUiText } = useLanguage();

  const T = useMemo(() => getUiText().admin, [getUiText]);

  const loadUsers = async () => {
        setIsLoading(true);
        const res = await getUsersAction();
        if (res.success && res.data) {
            const allUsers = res.data.filter(u => u.role !== 'admin');
            
            const farmerData = allUsers
                .filter(u => u.role === 'farmer')
                .map(u => ({ ...u, displayName: u.name || 'N/A' }));

            const companyData = allUsers
                .filter(u => u.role === 'company')
                .map(u => ({ ...u, displayName: u.companyName || u.name || 'N/A' }));

            setFarmers(farmerData);
            setCompanies(companyData);
        }
        setIsLoading(false);
    };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleViewDetails = async (user: UserData) => {
    setSelectedUser(user);
    setIsDetailsOpen(true);
    setIsDetailsLoading(true);
    const contracts = await fetchContractsForUser(user.id, user.role as 'farmer' | 'company');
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
        toast({ title: T.deleteSuccess, description: T.deleteSuccessDesc(userToDelete.displayName) });
        await loadUsers(); // Refresh the user lists
    } else {
        toast({ variant: 'destructive', title: "Error", description: result.error });
    }
    setIsDeleting(false);
    setIsDeleteDialogOpen(false);
    setUserToDelete(null);
  }
  
  const createTable = (data: UserData[], columns: ColumnDef<UserData>[]) => {
      return useReactTable({
          data,
          columns,
          getCoreRowModel: getCoreRowModel(),
          onSortingChange: setSorting,
          getSortedRowModel: getSortedRowModel(),
          state: { sorting },
      });
  }

  const commonColumns: ColumnDef<UserData>[] = [
    {
        id: "actions",
        cell: ({ row }) => (
            <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" onClick={() => handleViewDetails(row.original)} title={T.viewDetails}>
                    <Eye className="h-4 w-4" />
                </Button>
                 <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDeleteClick(row.original)} title={T.deleteUser}>
                    <Trash2 className="h-4 w-4" />
                </Button>
            </div>
        )
    }
  ]

  const farmerColumns: ColumnDef<UserData>[] = [
    {
        accessorKey: "displayName",
        header: ({ column }) => (
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>{T.name}<ArrowUpDown className="ml-2 h-4 w-4" /></Button>
        ),
        cell: ({ row }) => <div className="font-medium">{row.original.name}</div>,
    },
    {
        accessorKey: "phoneNumber",
        header: T.contact,
    },
    {
        accessorKey: "location",
        header: T.location,
        cell: ({ row }) => `${row.original.city}, ${row.original.state}`,
    },
    {
        accessorKey: "landSizeAcres",
        header: T.land,
    },
    ...commonColumns
  ];

  const companyColumns: ColumnDef<UserData>[] = [
    {
        accessorKey: "displayName",
        header: ({ column }) => (
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>{T.companyName}<ArrowUpDown className="ml-2 h-4 w-4" /></Button>
        ),
        cell: ({ row }) => <div className="font-medium">{row.original.companyName}</div>,
    },
    {
        accessorKey: "email",
        header: T.email,
    },
    {
        accessorKey: "location",
        header: T.location,
        cell: ({ row }) => `${row.original.city}, ${row.original.state}`,
    },
     ...commonColumns
  ];
  
  const farmerTable = createTable(farmers, farmerColumns);
  const companyTable = createTable(companies, companyColumns);


  const renderUserDetails = () => {
    if (!selectedUser) return null;
    const details = selectedUser;
    
    return (
        <div className="space-y-4 text-sm">
            {details.role === 'farmer' ? (
                <>
                    <p><strong>{T.phone}:</strong> {details.phoneNumber}</p>
                    <p><strong>{T.aadhaar}:</strong> {details.aadhaarNumber}</p>
                    <p><strong>{T.address}:</strong> {`${details.address}, ${details.city}, ${details.state} - ${details.pincode}`}</p>
                    <p><strong>{T.landSize}:</strong> {details.landSizeAcres} acres</p>
                </>
            ) : (
                <>
                 <p><strong>{T.email}:</strong> {details.email}</p>
                 <p><strong>{T.location}:</strong> {`${details.city}, ${details.state}`}</p>
                </>
            )}

            <h3 className="font-bold mt-4 pt-2 border-t">{T.contractActivity}</h3>
            {isDetailsLoading ? (
                <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{T.loadingContracts}</span>
                </div>
            ) : userContracts.length > 0 ? (
                <ul className="list-disc pl-5 space-y-1">
                    {userContracts.map(c => <li key={c.id}>{c.cropType} with {c.role === 'farmer' ? c.companyName : c.farmerName} (<Badge variant={c.status === 'Active' ? 'default' : (c.status === 'Rejected' ? 'destructive' : 'secondary')} className="text-xs">{c.status}</Badge>)</li>)}
                </ul>
            ) : (
                <p className="text-muted-foreground">{T.noContracts}</p>
            )}
        </div>
    )
  }

  const renderTable = (table: any, columns: ColumnDef<UserData>[], emptyMessage: string) => (
    <div className="rounded-md border">
        <Table>
            <TableHeader>
                {table.getHeaderGroups().map(headerGroup => (
                    <TableRow key={headerGroup.id}>
                        {headerGroup.headers.map(header => (
                            <TableHead key={header.id}>{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</TableHead>
                        ))}
                    </TableRow>
                ))}
            </TableHeader>
            <TableBody>
                {table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map(row => (
                        <TableRow key={row.id}>
                            {row.getVisibleCells().map(cell => (
                                <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                            ))}
                        </TableRow>
                    ))
                ) : (
                    <TableRow><TableCell colSpan={columns.length} className="h-24 text-center">{emptyMessage}</TableCell></TableRow>
                )}
            </TableBody>
        </Table>
    </div>
  )

  if (isLoading) {
      return (
          <div className="flex h-full w-full items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin" />
          </div>
      )
  }

  return (
    <div className="p-4 md:p-8 space-y-8">
        
      <SellerVerificationTable />

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="bg-primary text-primary-foreground p-3 rounded-full"><Users className="h-6 w-6"/></div>
            <div>
                <CardTitle>{T.farmerManagement}</CardTitle>
                <CardDescription>{T.farmerManagementDesc}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
            {renderTable(farmerTable, farmerColumns, T.noFarmers)}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="bg-secondary text-secondary-foreground p-3 rounded-full"><Building className="h-6 w-6"/></div>
            <div>
                <CardTitle>{T.companyManagement}</CardTitle>
                <CardDescription>{T.companyManagementDesc}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
             {renderTable(companyTable, companyColumns, T.noCompanies)}
        </CardContent>
      </Card>

       <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{T.userDetails}: {selectedUser?.displayName}</DialogTitle>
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
                    <AlertDialogTitle>{T.deleteUserTitle}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {T.deleteUserDesc(userToDelete?.displayName || 'this user')}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setUserToDelete(null)}>{getUiText().cancel}</AlertDialogCancel>
                    <AlertDialogAction onClick={handleConfirmDelete} disabled={isDeleting}>
                         {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {T.deleteUser}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </div>
  );
}
