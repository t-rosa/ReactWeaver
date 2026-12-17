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
} from "#src/components/ui/alert-dialog.tsx";
import { Button } from "#src/components/ui/button.tsx";
import { getGetUsersQueryKey, useRemoveUsers } from "#src/lib/api/endpoints/index.ts";
import { m } from "#src/lib/i18n/paraglide/messages.js";
import { TrashSimpleIcon } from "@phosphor-icons/react";
import * as React from "react";

interface RemoveUsersProps {
  ids: string[];
}

export function RemoveUsers(props: RemoveUsersProps) {
  const [open, setOpen] = React.useState(false);
  const removeUsers = useRemoveUsers({
    mutation: {
      meta: {
        invalidatesQuery: getGetUsersQueryKey(),
      },
      onSuccess() {
        setOpen(false);
      },
    },
  });

  function handleRemoveClick() {
    removeUsers.mutate({
      data: props.ids,
    });
  }

  return (
    props.ids.length > 0 && (
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogTrigger render={<Button variant="destructive" />}>
          <TrashSimpleIcon />
          {m.common_remove()}
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{m.common_confirm_title()}</AlertDialogTitle>
            <AlertDialogDescription>
              {m.users_confirm_delete_many({ count: props.ids.length })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{m.common_cancel()}</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemoveClick}>{m.common_continue()}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )
  );
}
