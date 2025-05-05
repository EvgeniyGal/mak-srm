// src/app/clients/_components/clients-data-table.tsx
"use client";

import * as React from "react";
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  // VisibilityState, // Removed VisibilityState
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  FilterFn, // Import FilterFn
  // SortingFn, // Removed SortingFn import
} from "@tanstack/react-table";
import { Filter } from "lucide-react"; // Removed ChevronDown

import { Button } from "@/components/ui/button";
// Removed DropdownMenu related imports
// import {
//   DropdownMenu,
//   DropdownMenuCheckboxItem,
//   DropdownMenuContent,
//   DropdownMenuTrigger,
// } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Client } from "../types"; // Adjust the import path as necessary - Changed Parent to Client


interface ClientsDataTableProps { // Renamed interface
  columns: ColumnDef<Client>[]; // Changed Parent to Client
  data: Client[]; // Changed Parent to Client
}

// Define a custom global filter function
const globalFilterFn: FilterFn<Client> = (row, columnId, filterValue) => { // Changed Parent to Client
  const value = filterValue.toLowerCase();
  const firstName = row.original.firstName?.toLowerCase() || '';
  const lastName = row.original.lastName?.toLowerCase() || '';
  const email = row.original.email?.toLowerCase() || '';
  const phone = row.original.phone?.toLowerCase() || ''; // Add phone filtering

  // Check if filter value exists in any of the relevant fields
  return firstName.includes(value) || lastName.includes(value) || email.includes(value) || phone.includes(value);
};

// Function to get the correct Ukrainian plural form for "клієнт"
function getClientPlural(count: number): string {
  const num = Math.abs(count) % 100;
  const num1 = num % 10;
  if (num > 10 && num < 20) return "клієнтів";
  if (num1 > 1 && num1 < 5) return "клієнти";
  if (num1 === 1) return "клієнт";
  return "клієнтів";
}


export function ClientsDataTable({ columns, data }: ClientsDataTableProps) { // Renamed component
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  // const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({}); // Removed column visibility state
  // const [rowSelection, setRowSelection] = React.useState({}); // Removed row selection state
  const [globalFilter, setGlobalFilter] = React.useState(''); // State for global filter

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters, // Keep this if you have column-specific filters too
    onGlobalFilterChange: setGlobalFilter, // Set the global filter state updater
    globalFilterFn: globalFilterFn, // Use the custom global filter function
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(), // Ensure this uses the global filter
    // onColumnVisibilityChange: setColumnVisibility, // Removed visibility change handler
    // onRowSelectionChange: setRowSelection, // Removed row selection change handler
    state: {
      sorting,
      columnFilters,
      // columnVisibility, // Removed visibility state
      // rowSelection, // Removed row selection state
      globalFilter, // Pass global filter state to the table
    },
    // Disable row selection features
    enableRowSelection: false,
  });

  const totalClients = table.getFilteredRowModel().rows.length;

  return (
    <div className="w-full">
      <div className="flex items-center py-4 gap-2">
         <div className="relative flex-1">
             <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Фільтрувати за ім'ям, прізвищем, email, телефоном..." // Updated placeholder
              value={globalFilter ?? ""} // Bind input to global filter state
              onChange={(event) => setGlobalFilter(event.target.value)} // Update global filter state
              className="pl-10 max-w-sm" // Add padding for the icon
            />
         </div>
         {/* Removed DropdownMenu for column visibility */}
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length} // Keep this dynamic
                  className="h-24 text-center"
                >
                  Немає результатів.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end space-x-2 py-4">
         <div className="flex-1 text-sm text-muted-foreground">
            Загалом {totalClients} {getClientPlural(totalClients)}.
        </div>
        <div className="space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Попередня
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Наступна
          </Button>
        </div>
      </div>
    </div>
  );
}
