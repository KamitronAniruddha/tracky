
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  FlaskConical,
  Dna,
  LayoutDashboard,
  LogOut,
  User as UserIcon,
  Loader2,
  Calculator,
  Shield,
  MessageSquare,
  ArrowLeft,
  PieChart,
  ClipboardCheck,
  Sun,
  Moon,
  Music,
  Target,
} from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarTrigger,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
} from '@/components/ui/sidebar';
import { NeetProgressLogo } from './icons';
import { useUser } from '@/firebase/auth/use-user';
import { useUserProfile } from '@/contexts/user-profile-context';
import { Button } from '@/components/ui/button';
import { DeveloperCredit } from './developer-credit';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut, loading: userLoading } = useUser({
    redirectOn: 'logout',
    redirectTo: '/login',
  });
  const { profile, loading: profileLoading, updateProfileSetting } = useUserProfile();

  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };

  const exam = profile?.exam;

  let menuItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/dashboard/physics', label: 'Physics', icon: BookOpen },
  ];

  if (exam === 'NEET') {
    menuItems.push(
      { href: '/dashboard/chemistry', label: 'Chemistry', icon: FlaskConical },
      { href: '/dashboard/biology', label: 'Biology', icon: Dna }
    );
  } else if (exam === 'JEE') {
    menuItems.push(
      { href: '/dashboard/chemistry', label: 'Chemistry', icon: FlaskConical },
      { href: '/dashboard/mathematics', label: 'Mathematics', icon: Calculator }
    );
  }

  menuItems.push(
    { href: '/dashboard/goals', label: 'Goals', icon: Target },
    { href: '/dashboard/messages', label: 'Messages', icon: MessageSquare },
    { href: '/dashboard/revisions', label: 'Revisions', icon: ClipboardCheck },
    { href: '/dashboard/interpretation', label: 'Interpretation', icon: PieChart },
    { href: '/dashboard/music', label: 'Music', icon: Music }
  );

  const loading = userLoading || profileLoading;

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }

  const showBackButton = pathname !== '/dashboard';

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2">
            <NeetProgressLogo className="h-8 w-8 text-primary" />
            <span className="text-xl font-semibold">{exam} Tracker</span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {menuItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={
                    item.href === '/dashboard/chemistry'
                      ? pathname.startsWith('/dashboard/chemistry') ||
                        pathname.startsWith('/dashboard/physical-chemistry') ||
                        pathname.startsWith('/dashboard/organic-chemistry') ||
                        pathname.startsWith('/dashboard/inorganic-chemistry')
                      : pathname.startsWith(item.href) && (pathname === item.href || pathname.startsWith(`${item.href}/`))
                  }
                  tooltip={{ children: item.label, side: 'right' }}
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex w-full items-center gap-3 rounded-md p-2 text-left text-sm transition-colors hover:bg-sidebar-accent">
                <Avatar className="h-9 w-9">
                  {user?.photoURL && <AvatarImage src={user.photoURL} alt="User Avatar" />}
                  <AvatarFallback>{user?.displayName?.charAt(0).toUpperCase() ?? 'U'}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col truncate">
                  <span className="font-semibold">{user?.displayName ?? 'Student'}</span>
                  <span className="text-xs text-muted-foreground">Welcome</span>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 mb-2" side="top" align="start">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {profile?.role === 'admin' && (
                <DropdownMenuItem onClick={() => router.push('/admin')}>
                  <Shield className="mr-2 h-4 w-4" />
                  <span>Admin</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => router.push('/dashboard/profile')}>
                <UserIcon className="mr-2 h-4 w-4" />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateProfileSetting('darkMode', !(profile?.darkMode ?? true))}>
                {profile?.darkMode ?? true ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
                <span>{profile?.darkMode ?? true ? 'Light Mode' : 'Dark Mode'}</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="md:hidden" />
            {showBackButton && (
                <Button variant="outline" size="icon" onClick={() => router.back()} aria-label="Go back">
                    <ArrowLeft className="h-4 w-4" />
                </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* Right side header content can go here */}
          </div>
        </header>
        <main className="flex-1 overflow-auto p-4 sm:p-6">{children}</main>
        <DeveloperCredit />
      </SidebarInset>
    </SidebarProvider>
  );
}
