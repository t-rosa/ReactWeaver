import { Toaster } from "#src/components/ui/toast.tsx";
import { ThemeProvider } from "#src/features/theme/components/theme-provider.tsx";
import { queryClient } from "#src/lib/query-client.ts";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import type { getRouter } from "./router";

interface AppProps {
  router: ReturnType<typeof getRouter>;
}

export function App(props: AppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <RouterProvider router={props.router} />
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
