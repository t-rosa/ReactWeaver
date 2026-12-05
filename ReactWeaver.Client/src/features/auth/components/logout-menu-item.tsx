import { DropdownMenuItem } from "#src/components/ui/dropdown-menu.tsx";
import { Spinner } from "#src/components/ui/spinner.tsx";
import { toast } from "#src/components/ui/toast.tsx";
import { getGetCurrentUserQueryKey, useLogout } from "#src/lib/api/endpoints/index.ts";
import { m } from "#src/lib/i18n/paraglide/messages.js";
import { SignOutIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";

export function LogoutMenuItem() {
  const navigate = useNavigate();
  const logout = useLogout({
    mutation: {
      async onSuccess() {
        toast.add({ type: "success", title: m.auth_logged_out() });
        await navigate({ to: "/" });
      },
      onError(error) {
        if (error.response?.data.detail) {
          toast.add({
            type: "error",
            title: error.response.data.title,
            description: error.response.data.detail,
          });
        } else {
          toast.add({
            type: "error",
            title: m.common_error_occurred(),
          });
        }
      },
      meta: {
        invalidatesQuery: getGetCurrentUserQueryKey(),
      },
    },
  });

  function handleClick() {
    logout.mutate();
  }

  if (logout.status === "pending") {
    return (
      <DropdownMenuItem disabled>
        <Spinner />
        {m.auth_logging_out()}
      </DropdownMenuItem>
    );
  }

  return (
    <DropdownMenuItem onClick={handleClick}>
      <SignOutIcon />
      {m.auth_logout()}
    </DropdownMenuItem>
  );
}
