import { Button } from "#src/components/ui/button.tsx";
import { Checkbox } from "#src/components/ui/checkbox.tsx";
import type { UserResponse } from "#src/lib/api/models/index.ts";
import { m } from "#src/lib/i18n/paraglide/messages.js";
import { ArrowsDownUpIcon } from "@phosphor-icons/react";
import { createColumnHelper } from "@tanstack/react-table";
import type { userTableFeatures } from "./user-table.features";
import { UserActions } from "./user-actions";

const columnHelper = createColumnHelper<typeof userTableFeatures, UserResponse>();

export const USER_COLUMNS = columnHelper.columns([
  columnHelper.accessor("id", {
    id: "select",
    header: (context) => {
      const all = context.table.getIsAllPageRowsSelected();
      const some = context.table.getIsSomePageRowsSelected();

      return (
        <Checkbox
          checked={all}
          indeterminate={some && !all}
          onCheckedChange={() => context.table.toggleAllPageRowsSelected(!some)}
          aria-label={m.common_select_all()}
        />
      );
    },
    cell: (context) => (
      <Checkbox
        checked={context.row.getIsSelected()}
        disabled={!context.row.getCanSelect()}
        onCheckedChange={(value) => context.row.toggleSelected(!!value)}
        aria-label={m.common_select_row()}
      />
    ),
  }),
  columnHelper.accessor("email", {
    header: (context) => {
      return (
        <Button
          variant="ghost"
          onClick={() => context.column.toggleSorting(context.column.getIsSorted() === "asc")}
        >
          {m.common_email()}
          <ArrowsDownUpIcon />
        </Button>
      );
    },
  }),
  columnHelper.accessor((user) => user.roles.join(", "), {
    id: "roles",
    header: (context) => {
      return (
        <Button
          variant="ghost"
          onClick={() => context.column.toggleSorting(context.column.getIsSorted() === "asc")}
        >
          {m.common_roles()}
          <ArrowsDownUpIcon />
        </Button>
      );
    },
  }),
  columnHelper.accessor("isEmailConfirmed", {
    header: (context) => {
      return (
        <Button
          variant="ghost"
          onClick={() => context.column.toggleSorting(context.column.getIsSorted() === "asc")}
        >
          {m.users_email_confirmed()}
          <ArrowsDownUpIcon />
        </Button>
      );
    },
  }),
  columnHelper.accessor("id", {
    header: () => null,
    cell: UserActions,
  }),
]);
