import { Avatar, AvatarFallback, AvatarImage } from "#src/components/ui/avatar.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#src/components/ui/dropdown-menu.tsx";
import { Item, ItemContent, ItemMedia } from "#src/components/ui/item.tsx";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "#src/components/ui/sidebar.tsx";
import { Authorize } from "#src/features/auth/components/authorize.tsx";
import { LogoutMenuItem } from "#src/features/auth/components/logout-menu-item.tsx";
import { useUser } from "#src/features/auth/hooks/use-user.ts";
import { LanguageSwitcher } from "#src/features/i18n/components/language-switcher.tsx";
import { ThemeSwitcher } from "#src/features/theme/components/theme-switcher.tsx";
import { m } from "#src/lib/i18n/paraglide/messages.js";
import {
  ChartPieSliceIcon,
  CommandIcon,
  DotsThreeVerticalIcon,
  GridFourIcon,
  LifebuoyIcon,
  PaperPlaneTiltIcon,
  UserCircleIcon,
  //#if (!empty)
  WindIcon,
  //#endif
} from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import * as React from "react";

const data = {
  navMain: [
    {
      label: () => m.nav_dashboard(),
      url: "/dashboard",
      icon: <GridFourIcon />,
    },
    //#if (!empty)
    {
      label: () => m.nav_forecasts(),
      url: "/forecasts",
      icon: <WindIcon />,
    },
    //#endif
  ],
  navSecondary: [
    {
      label: () => m.nav_support(),
      url: "#",
      icon: <LifebuoyIcon />,
    },
    {
      label: () => m.nav_feedback(),
      url: "#",
      icon: <PaperPlaneTiltIcon />,
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useUser();
  const { isMobile } = useSidebar();

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<a href="#" />}>
              <div className="flex aspect-square size-8 items-center justify-center bg-sidebar-primary text-sidebar-primary-foreground">
                <CommandIcon className="size-4" />
              </div>
              <div className="grid flex-1 text-start text-sm leading-tight">
                <span className="truncate font-medium">{m.app_name()}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {m.nav_application()}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {data.navMain.map((item) => (
              <SidebarMenuItem key={item.url}>
                <SidebarMenuButton
                  render={<Link to={item.url} activeProps={{ className: "bg-muted" }} />}
                >
                  {item.icon}
                  <span>{item.label()}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          {data.navSecondary.map((item) => (
            <SidebarMenuItem key={item.url + item.label()}>
              <SidebarMenuButton size="sm" render={<a href={item.url} />}>
                {item.icon}
                <span>{item.label()}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
          <LanguageSwitcher />
          <ThemeSwitcher />
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
                <Avatar>
                  {user.avatar && <AvatarImage src={user.avatar} alt={user.email} />}
                  <AvatarFallback>{user.email.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <p className="truncate">{user.email}</p>
                <DotsThreeVerticalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent side={isMobile ? "bottom" : "right"}>
                <DropdownMenuGroup>
                  <DropdownMenuLabel>
                    <Item size="xs">
                      <ItemMedia>
                        <Avatar>
                          {user.avatar && <AvatarImage src={user.avatar} alt={user.email} />}
                          <AvatarFallback>{user.email.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                      </ItemMedia>
                      <ItemContent className="min-w-0">
                        <p className="truncate">{user.email}</p>
                      </ItemContent>
                    </Item>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem render={<Link to={"/profile"} />}>
                    <UserCircleIcon />
                    {m.nav_profile()}
                  </DropdownMenuItem>
                  <Authorize role="Admin">
                    <DropdownMenuItem render={<Link to="/admin/dashboard" />}>
                      <ChartPieSliceIcon />
                      {m.nav_administration()}
                    </DropdownMenuItem>
                  </Authorize>
                  <DropdownMenuSeparator />
                  <LogoutMenuItem />
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
