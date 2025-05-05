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
import { Parent } from "../types"; // Adjust the import path as necessary


interface ParentsDataTableProps {
  columns: ColumnDef<Parent>[];
  data: Parent[];
}

// Define a custom global filter function
const globalFilterFn: FilterFn<Parent> = (row, columnId, filterValue) => {
  const value = filterValue.toLowerCase();
  const firstName = row.original.firstName?.toLowerCase() || '';
  const lastName = row.original.lastName?.toLowerCase() || '';
  const email = row.original.email?.toLowerCase() || '';
  const phone = row.original.phone?.toLowerCase() || ''; // Add phone filtering

  // Check if filter value exists in any of the relevant fields
  return firstName.includes(value) || lastName.includes(value) || email.includes(value) || phone.includes(value);
};


export function ParentsDataTable({ columns, data }: ParentsDataTableProps) {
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
        {/* <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="ml-auto">
              Стовпці <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {table
              .getAllColumns()
              .filter((column) => column.getCanHide())
              .map((column) => {
                 let headerText = column.id;
                 if (column.id === 'firstName') headerText = "Ім'я";
                 if (column.id === 'lastName') headerText = "Прізвище";
                 if (column.id === 'phone') headerText = "Телефон";
                 if (column.id === 'email') headerText = "Email";
                 if (column.id === 'childrenCount') headerText = "Діти";
                 if (column.id === 'comment') headerText = "Коментар";

                return (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className="capitalize"
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) =>
                      column.toggleVisibility(!!value)
                    }
                  >
                     {headerText}
                  </DropdownMenuCheckboxItem>
                );
              })}
          </DropdownMenuContent>
        </DropdownMenu> */}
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
                  // data-state={row.getIsSelected() && "selected"} // Removed selected state indication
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
                  colSpan={columns.length}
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
        {/* Removed selected row count text */}
        {/* <div className="flex-1 text-sm text-muted-foreground">
          {table.getFilteredSelectedRowModel().rows.length} з{" "}
          {table.getFilteredRowModel().rows.length} рядків вибрано.
        </div> */}
         <div className="flex-1 text-sm text-muted-foreground">
            Загалом {table.getFilteredRowModel().rows.length} батьків.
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
