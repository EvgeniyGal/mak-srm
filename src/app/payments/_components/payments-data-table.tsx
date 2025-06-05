// src/app/payments/_components/payments-data-table.tsx
"use client";

import * as React from "react";
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  FilterFn,
} from "@tanstack/react-table";
import { CalendarDays, BookOpen, User, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PaymentRecord } from "../types";
import { format } from 'date-fns';
import { enUS } from 'date-fns/locale'; // Changed to enUS
import { cn } from "@/lib/utils";
import type { Class } from "@/app/classes/types";

interface PaymentsDataTableProps {
  columns: ColumnDef<PaymentRecord>[];
  data: PaymentRecord[];
  availableClasses: Pick<Class, 'id' | 'title'>[];
}

const globalFilterFn: FilterFn<PaymentRecord> = (row, columnId, filterValue) => {
  const value = filterValue.toLowerCase();
  const childName = row.original.childName?.toLowerCase() || '';
  const className = row.original.className?.toLowerCase() || '';
  const clientFirstName = row.original.clientFirstName?.toLowerCase() || '';
  const clientLastName = row.original.clientLastName?.toLowerCase() || '';
  const clientFullName = `${clientFirstName} ${clientLastName}`;
  return childName.includes(value) || className.includes(value) || clientFullName.includes(value);
};

// Function to get the correct English plural form for "payment"
function getPaymentPlural(count: number): string { // Translated
  return count === 1 ? "payment" : "payments";
}


export function PaymentsDataTable({ columns, data, availableClasses }: PaymentsDataTableProps) {
  const [sorting, setSorting] = React.useState<SortingState>([
     { id: 'paymentDate', desc: true }
  ]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const [dateFilter, setDateFilter] = React.useState<Date | undefined>(undefined);
  const [classFilter, setClassFilter] = React.useState<string>("all");

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: globalFilterFn,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
    enableRowSelection: false,
  });

   React.useEffect(() => {
    const dateString = dateFilter ? format(dateFilter, 'yyyy-MM-dd') : undefined;
    setColumnFilters(prev => {
        const otherFilters = prev.filter(f => f.id !== 'paymentDate');
        return dateString ? [...otherFilters, { id: 'paymentDate', value: dateString }] : otherFilters;
    });
   }, [dateFilter]);

   React.useEffect(() => {
    const classValue = classFilter === 'all' ? undefined : classFilter;
    setColumnFilters(prev => {
        const otherFilters = prev.filter(f => f.id !== 'classId');
        return classValue ? [...otherFilters, { id: 'classId', value: classValue }] : otherFilters;
    });
   }, [classFilter]);


  const totalRecords = table.getFilteredRowModel().rows.length;
  const pagination = table.getState().pagination;

  return (
    <div className="w-full">
      <div className="flex items-center py-4 gap-2 flex-wrap">
          <Popover>
              <PopoverTrigger asChild>
                  <Button
                      variant={"outline"}
                      className={cn(
                          "w-[280px] justify-start text-left font-normal",
                          !dateFilter && "text-muted-foreground"
                      )}
                  >
                      <CalendarDays className="mr-2 h-4 w-4" />
                      {dateFilter ? format(dateFilter, "PPP", { locale: enUS }) : <span>Select payment date</span>} {/* Translated & locale */}
                  </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                      mode="single"
                      selected={dateFilter}
                      onSelect={setDateFilter}
                      initialFocus
                      locale={enUS} // locale
                  />
                  <div className="p-2 border-t flex justify-end">
                     <Button variant="ghost" size="sm" onClick={() => setDateFilter(undefined)}>Clear</Button> {/* Translated */}
                  </div>
              </PopoverContent>
          </Popover>

          <Select onValueChange={setClassFilter} value={classFilter}>
              <SelectTrigger className="w-[250px]">
                   <BookOpen className="mr-2 h-4 w-4 text-muted-foreground"/>
                  <SelectValue placeholder="All classes" /> {/* Translated */}
              </SelectTrigger>
              <SelectContent>
                  <SelectItem value="all">All classes</SelectItem> {/* Translated */}
                  {availableClasses.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                  ))}
              </SelectContent>
          </Select>

         <div className="relative flex-1 min-w-[200px]">
             <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Filter by child/class/parent..." // Translated
              value={globalFilter}
              onChange={(event) => setGlobalFilter(event.target.value)}
              className="pl-10"
            />
         </div>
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
                  <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                      {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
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
                  {data.length === 0 ? "No payment records found." : "No results matching filters."} {/* Translated */}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-end space-x-2 py-4">
         <div className="flex-1 text-sm text-muted-foreground">
            Page {pagination.pageIndex + 1} of {table.getPageCount()}. Total {totalRecords} {getPaymentPlural(totalRecords)}. {/* Translated */}
        </div>
        <div className="space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous {/* Translated */}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next {/* Translated */}
          </Button>
        </div>
      </div>
    </div>
  );
}
