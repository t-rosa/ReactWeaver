import { useGetCurrentUserSuspense } from "#src/lib/api/endpoints/index.ts";
import type { UserRole } from "../types/user-role";

export function useUser() {
  const { data } = useGetCurrentUserSuspense();

  function hasRole(role: UserRole) {
    return data.roles.includes(role) ?? false;
  }

  return { user: data, hasRole };
}
