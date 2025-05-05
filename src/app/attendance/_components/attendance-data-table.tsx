// src/app/attendance/_components/attendance-data-table.tsx
"use client";

import * as React from "react";
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  FilterFn,
} from "@tanstack/react-table";
import { Filter, CalendarDays, BookOpen, User } from "lucide-react";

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
import { AttendanceRecord } from "../types";
import { format } from 'date-fns';
import { uk } from 'date-fns/locale';
import { cn } from "@/lib/utils";
import type { Class } from "@/app/classes/types"; // Import Class type

interface AttendanceDataTableProps {
  columns: ColumnDef<AttendanceRecord>[];
  data: AttendanceRecord[];
  availableClasses: Pick<Class, 'id' | 'title'>[]; // Pass available classes for filtering
}

// Define a custom global filter function (adjust as needed)
const globalFilterFn: FilterFn<AttendanceRecord> = (row, columnId, filterValue) => {
  const value = filterValue.toLowerCase();
  const childName = row.original.childName?.toLowerCase() || '';
  const className = row.original.className?.toLowerCase() || '';
  // Date filtering is handled separately

  return childName.includes(value) || className.includes(value);
};

// Function to get the correct Ukrainian plural form for "запис" (record)
function getRecordPlural(count: number): string {
  const num = Math.abs(count) % 100;
  const num1 = num % 10;
  if (num > 10 && num < 20) return "записів";
  if (num1 > 1 && num1 < 5) return "записи";
  if (num1 === 1) return "запис";
  return "записів";
}


export function AttendanceDataTable({ columns, data, availableClasses }: AttendanceDataTableProps) {
  const [sorting, setSorting] = React.useState<SortingState>([
     { id: 'date', desc: true } // Default sort by date descending
  ]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = React.useState('');
  const [dateFilter, setDateFilter] = React.useState<Date | undefined>(undefined);
  // Use "all" as the value for showing all classes, instead of ""
  const [classFilter, setClassFilter] = React.useState<string>("all");

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters, // For potential future column-specific filters
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: globalFilterFn, // Apply global text filter
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
    // Manual filtering logic applied before passing data to the table instance
    manualFiltering: true, // Indicate that we are handling filtering outside
    enableRowSelection: false,
  });

   // Apply manual filters (date and class)
   const filteredData = React.useMemo(() => {
    let filtered = data;

    // Apply date filter
    if (dateFilter) {
      const dateString = format(dateFilter, 'yyyy-MM-dd');
      filtered = filtered.filter(record => record.date === dateString);
    }

    // Apply class filter (ignore if "all")
    if (classFilter && classFilter !== "all") {
      filtered = filtered.filter(record => record.classId === classFilter);
    }

     // Apply global text filter (can chain with date/class filters)
     if (globalFilter) {
        const lowerCaseFilter = globalFilter.toLowerCase();
        filtered = filtered.filter(record =>
            (record.childName?.toLowerCase() || '').includes(lowerCaseFilter) ||
            (record.className?.toLowerCase() || '').includes(lowerCaseFilter)
        );
     }


    return filtered;
  }, [data, dateFilter, classFilter, globalFilter]);

  // Update table data when filters change
  React.useEffect(() => {
    table.setPageCount(Math.ceil(filteredData.length / table.getState().pagination.pageSize));
    // The data passed to useReactTable should ideally be the filtered data
    // Or we need to ensure the filtering logic within react-table respects our manual filters
    // For simplicity here, we might re-render the table with filteredData
    // This might be inefficient for large datasets. A better approach involves react-table's filterFns.
    // Let's adjust how data is passed or filtered.
    // We'll pass filteredData directly to the table component below.
  }, [filteredData, table]);


  const totalRecords = filteredData.length;

  return (
    <div className="w-full">
      {/* Filter Row */}
      <div className="flex items-center py-4 gap-2 flex-wrap">
          {/* Date Filter */}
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
                      {dateFilter ? format(dateFilter, "PPP", { locale: uk }) : <span>Обрати дату</span>}
                  </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                      mode="single"
                      selected={dateFilter}
                      onSelect={setDateFilter}
                      initialFocus
                      locale={uk}
                  />
                  <div className="p-2 border-t flex justify-end">
                     <Button variant="ghost" size="sm" onClick={() => setDateFilter(undefined)}>Очистити</Button>
                  </div>
              </PopoverContent>
          </Popover>

         {/* Class Filter */}
          <Select onValueChange={setClassFilter} value={classFilter}>
              <SelectTrigger className="w-[250px]">
                   <BookOpen className="mr-2 h-4 w-4 text-muted-foreground"/>
                  <SelectValue placeholder="Всі заняття" />
              </SelectTrigger>
              <SelectContent>
                   {/* Changed value from "" to "all" */}
                  <SelectItem value="all">Всі заняття</SelectItem>
                  {availableClasses.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                  ))}
              </SelectContent>
          </Select>

          {/* Global Text Filter */}
         <div className="relative flex-1 min-w-[200px]">
             <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Фільтр за ім'ям/заняттям..."
              value={globalFilter}
              onChange={(event) => setGlobalFilter(event.target.value)}
              className="pl-10"
            />
         </div>
      </div>

      {/* Table */}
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
              // Use filteredData for rows if manually filtering outside table instance
              // Note: Correct way is often to integrate filters with table state/options
              // For this example, slicing filteredData based on pagination state:
              filteredData
                .slice(
                    table.getState().pagination.pageIndex * table.getState().pagination.pageSize,
                    (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize
                )
                .map((record) => {
                   // Find the original row in the table model to get context
                   const row = table.getRowModel().rowsById[record.id]; // Assumes record.id matches row.id
                   if (!row) return null; // Should not happen if data is consistent
                    return (
                        <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                        {row.getVisibleCells().map((cell) => (
                            <TableCell key={cell.id}>
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </TableCell>
                        ))}
                        </TableRow>
                    );
                })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  {data.length === 0 ? "Немає записів відвідуваності." : "Немає результатів за фільтрами."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-end space-x-2 py-4">
         <div className="flex-1 text-sm text-muted-foreground">
            Загалом {totalRecords} {getRecordPlural(totalRecords)}.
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
