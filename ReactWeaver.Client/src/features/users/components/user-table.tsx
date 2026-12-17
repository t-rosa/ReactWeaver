import { Button } from "#src/components/ui/button.tsx";
import { Input } from "#src/components/ui/input.tsx";
import { Item, ItemActions, ItemContent, ItemGroup } from "#src/components/ui/item.tsx";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#src/components/ui/table.tsx";
import type { UserResponse } from "#src/lib/api/models/index.ts";
import { m } from "#src/lib/i18n/paraglide/messages.js";
import { type ColumnDef, useTable } from "@tanstack/react-table";
import { RemoveUsers } from "./remove-users";
import { userTableFeatures } from "./user-table.features";
import { useUser } from "#src/features/auth/hooks/use-user.ts";

interface UserTableProps {
  columns: ColumnDef<typeof userTableFeatures, UserResponse>[];
  data: UserResponse[];
}

export function UserTable(props: UserTableProps) {
  const { user } = useUser();

  const table = useTable({
    features: userTableFeatures,
    columns: props.columns,
    data: props.data,
    getRowId: (original) => original.id,
    enableRowSelection: (row) => row.original.id !== user.id,
  });

  const selectedIds = table.getSelectedRowModel().rows.map((row) => row.original.id);
  const emailColumn = table.getColumn("email")!;

  return (
    <ItemGroup>
      <Item size="xs" render={<header />}>
        <ItemContent>
          <Input
            placeholder={m.placeholder_filter_email()}
            value={(emailColumn.getFilterValue() as string) ?? ""}
            onChange={(event) => emailColumn.setFilterValue(event.target.value)}
            className="max-w-sm"
          />
        </ItemContent>
        <ItemActions>
          <RemoveUsers ids={selectedIds} />
        </ItemActions>
      </Item>
      <Item size="xs" render={<main />}>
        <ItemContent>
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead key={header.id}>
                        {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.original.id}
                  data-state={row.getIsSelected() && "selected"}
                  aria-disabled={!row.getCanSelect()}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ItemContent>
      </Item>
      <Item size="xs" render={<footer />}>
        <ItemActions>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            {m.common_previous()}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            {m.common_next()}
          </Button>
        </ItemActions>
      </Item>
    </ItemGroup>
  );
}
