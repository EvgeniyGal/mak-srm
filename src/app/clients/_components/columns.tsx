// src/app/clients/_components/columns.tsx
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2, UserPlus, UserMinus, PlusCircle } from "lucide-react";
import { useState } from 'react';
import { format, parseISO } from 'date-fns'; // Import for date formatting
import { enUS } from 'date-fns/locale'; // Import English locale for date formatting

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"; // Import Tooltip components

import { Client, Child } from "../types"; // Changed Parent to Client
import { DeleteClientDialog } from "./delete-client-dialog"; // Changed from DeleteParentDialog
import { EditClientDialog } from "./edit-client-dialog"; // Changed from EditParentDialog
import { AddChildDialog } from "./add-child-dialog"; // Import Add Child Dialog
import { RemoveChildDialog } from "./remove-child-dialog"; // Import Remove Child Dialog
import { EditChildDialog } from "./edit-child-dialog"; // Import Edit Child Dialog


// Helper component for the Children cell
const ChildrenCell = ({ row }: { row: { original: Client } }) => { // Changed Parent to Client
  const client = row.original; // Changed parent to client
  const children = client.children || [];
  const [isAddChildDialogOpen, setIsAddChildDialogOpen] = useState(false);
  const [childToRemove, setChildToRemove] = useState<Child | null>(null);
  const [childToEdit, setChildToEdit] = useState<Child | null>(null); // State for editing

  return (
     <TooltipProvider delayDuration={100}>
        <div className="flex flex-col space-y-2 items-start max-w-xs">
          {children.length > 0 ? (
            children.map((child) => (
              <div key={child.id} className="flex items-center justify-between w-full group">
                <Tooltip>
                  <TooltipTrigger asChild>
                     <span className="truncate mr-2 text-sm cursor-default">
                       {child.firstName}
                       {child.dob && ` (${format(parseISO(child.dob), "P", { locale: enUS })})`}
                     </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{child.firstName}</p>
                    {child.dob && <p>Born: {format(parseISO(child.dob), "PPP", { locale: enUS })}</p>}
                    {child.comment && <p>Comment: {child.comment}</p>}
                  </TooltipContent>
                </Tooltip>
                 <div className="flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                     {/* Edit Button */}
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => setChildToEdit(child)}
                                aria-label={`Edit ${child.firstName}`}
                            >
                                <Pencil className="h-4 w-4 text-muted-foreground" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Edit {child.firstName}</p>
                        </TooltipContent>
                    </Tooltip>
                    {/* Remove Button */}
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => setChildToRemove(child)}
                                aria-label={`Remove ${child.firstName}`}
                            >
                                <UserMinus className="h-4 w-4 text-destructive" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Remove {child.firstName}</p>
                        </TooltipContent>
                    </Tooltip>
                 </div>
              </div>
            ))
          ) : (
            <span className="text-xs text-muted-foreground italic">No children</span>
          )}
           <Tooltip>
             <TooltipTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 w-full justify-start h-7"
                    onClick={() => setIsAddChildDialogOpen(true)}
                >
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Child
                </Button>
             </TooltipTrigger>
                <TooltipContent>
                    <p>Add child to {client.firstName} {client.lastName}</p> {/* Changed parent to client */}
                </TooltipContent>
           </Tooltip>

          {/* Render Dialogs */}
          <AddChildDialog
            clientId={client.id} // Changed parentId to clientId
            isOpen={isAddChildDialogOpen}
            onOpenChange={setIsAddChildDialogOpen}
          />
          {childToRemove && (
            <RemoveChildDialog
              clientId={client.id} // Changed parentId to clientId
              childToRemove={childToRemove}
              isOpen={!!childToRemove}
              onOpenChange={(open) => {
                if (!open) setChildToRemove(null);
              }}
            />
          )}
           {childToEdit && (
             <EditChildDialog // Render Edit Dialog
                clientId={client.id}
                childToEdit={childToEdit}
                isOpen={!!childToEdit}
                onOpenChange={(open) => {
                    if (!open) setChildToEdit(null);
                }}
             />
           )}
        </div>
     </TooltipProvider>
  );
};


export const columns: ColumnDef<Client>[] = [ // Changed Parent to Client
  {
    accessorKey: "firstName",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          First Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
     cell: ({ row }) => <div className="pl-4">{row.getValue("firstName")}</div>,
  },
  {
    accessorKey: "lastName",
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Last Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
     cell: ({ row }) => <div className="pl-4">{row.getValue("lastName")}</div>,
  },
  {
    accessorKey: "phone",
    header: "Phone Number",
     cell: ({ row }) => <div className="">{row.getValue("phone")}</div>,
     enableSorting: false, // Usually phone numbers are not sorted
  },
  {
    accessorKey: "email",
    header: ({ column }) => {
       return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Email
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
     cell: ({ row }) => <div className="lowercase pl-4">{row.getValue("email")}</div>,
  },
  {
    accessorKey: "comment",
    header: "Comment",
    cell: ({ row }) => (
        <div className="truncate max-w-[200px]">{row.getValue("comment")}</div> // Limit width
    ),
     enableSorting: false,
  },
   {
    accessorKey: "children",
    header: "Children",
    cell: ChildrenCell, // Use the custom cell component
    enableSorting: false,
  },
  {
    id: "actions",
    cell: function Cell({ row }) {
      const client = row.original; // Changed parent to client
      const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
      const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

      return (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              {/* Removed Copy ID Item and Separator */}
              <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setIsDeleteDialogOpen(true)}
                className="text-destructive focus:text-destructive focus:bg-destructive/10"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <EditClientDialog // Changed from EditParentDialog
             client={client} // Changed parent to client
             isOpen={isEditDialogOpen}
             onOpenChange={setIsEditDialogOpen}
           />
          <DeleteClientDialog // Changed from DeleteParentDialog
            clientId={client.id} // Changed parentId to clientId
            clientName={`${client.firstName} ${client.lastName}`} // Changed parentName to clientName
            isOpen={isDeleteDialogOpen}
            onOpenChange={setIsDeleteDialogOpen}
          />
        </>
      );
    },
     enableSorting: false,
     enableHiding: false,
  },
];

