import { Container } from "#src/components/container.tsx";
import { Header } from "#src/components/header.tsx";
import { BreadcrumbItem, BreadcrumbLink } from "#src/components/ui/breadcrumb.tsx";
import { USER_COLUMNS } from "#src/features/users/components/user-table.columns.tsx";
import { UserTable } from "#src/features/users/components/user-table.tsx";
import { getGetUsersQueryOptions, useGetUsersSuspense } from "#src/lib/api/endpoints/index.ts";
import { m } from "#src/lib/i18n/paraglide/messages.js";
import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";

export const Route = createFileRoute("/admin/users/")({
  loader({ context }) {
    return context.queryClient.query({ ...getGetUsersQueryOptions(), staleTime: "static" });
  },
  component: UsersRoute,
});

function UsersRoute() {
  const { data } = useGetUsersSuspense();

  return (
    <React.Fragment>
      <Header>
        <BreadcrumbItem>
          <BreadcrumbLink>{m.users_title()}</BreadcrumbLink>
        </BreadcrumbItem>
      </Header>
      <Container>
        <UserTable columns={USER_COLUMNS} data={data} />
      </Container>
    </React.Fragment>
  );
}
