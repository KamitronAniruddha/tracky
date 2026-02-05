'use client';
import { useUserProfile } from '@/contexts/user-profile-context';
import { BannedScreen } from '@/components/banned-screen';
import { Loader2 } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

const publicRoutes = ['/login', '/signup'];

export function AppGuard({ children }: { children: React.ReactNode }) {
    const { profile, loading: profileLoading } = useUserProfile();
    const { user, signOut, loading: userLoading } = useUser();
    const { toast } = useToast();
    const pathname = usePathname();
    const router = useRouter();

    const loading = profileLoading || userLoading;

    useEffect(() => {
        // Automatically sign out deleted users
        if (profile?.isDeleted && user) {
            signOut().then(() => {
                toast({
                    variant: 'destructive',
                    title: 'Account Deleted',
                    description: 'This account has been deleted by an administrator.',
                });
            });
        }
    }, [profile, user, signOut, toast]);

    useEffect(() => {
        if (loading || !profile || !user) {
          return;
        }
    
        // Admins can always access admin routes, bypassing other checks.
        if (profile.role === 'admin' && pathname.startsWith('/admin')) {
          return;
        }
    
        const { accountStatus, onboardingCompleted } = profile;
    
        // Rule 1: Not onboarded yet? Go to onboarding.
        // This applies to 'active' and 'demo' users.
        if (!onboardingCompleted && pathname !== '/onboarding' && accountStatus !== 'pending_approval') {
            router.replace('/onboarding');
            return;
        }
    
        // Rule 2: Onboarded but on onboarding page? Go to dashboard.
        if (onboardingCompleted && pathname === '/onboarding') {
            router.replace('/dashboard');
            return;
        }
    
        // Rule 3: Pending approval? Go to pending page.
        if (accountStatus === 'pending_approval' && pathname !== '/pending-approval') {
            router.replace('/pending-approval');
            return;
        }
    
        // Rule 4: Not pending, but on pending page? Go to dashboard.
        if (accountStatus !== 'pending_approval' && pathname === '/pending-approval') {
            router.replace('/dashboard');
            return;
        }
    }, [loading, profile, user, pathname, router]);


    // Show loading screen for all non-public pages while auth state is resolving
    if (loading && !publicRoutes.includes(pathname)) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <Loader2 className="h-16 w-16 animate-spin text-primary" />
            </div>
        );
    }
    
    // For authenticated users, perform access control checks
    if (user && profile) {
        // Handle banned users
        const isBanned = profile.isBanned === true;
        const banExpires = profile.banExpiresAt ? profile.banExpiresAt.toDate() : null;
        const banIsActive = isBanned && (!banExpires || banExpires > new Date());
        
        if (banIsActive) {
            return <BannedScreen banExpiresAt={banExpires} />;
        }
        
        // Handle deleted users (should be caught by useEffect but here for safety)
        if (profile.isDeleted) {
            return (
                <div className="flex h-screen items-center justify-center bg-background">
                     <div className="flex flex-col items-center gap-4">
                        <Loader2 className="h-12 w-12 animate-spin text-destructive" />
                        <p className="text-muted-foreground">Account deleted. Signing out...</p>
                    </div>
                </div>
            );
        }

        // While a redirect is pending, show a loader. The useEffect handles the actual redirect.
        if (
            (profile.role !== 'admin' || !pathname.startsWith('/admin')) && // don't show loader for admin going to admin pages
            (
                (!profile.onboardingCompleted && pathname !== '/onboarding' && profile.accountStatus !== 'pending_approval') ||
                (profile.onboardingCompleted && pathname === '/onboarding') ||
                (profile.accountStatus === 'pending_approval' && pathname !== '/pending-approval') ||
                (profile.accountStatus !== 'pending_approval' && pathname === '/pending-approval')
            )
        ) {
             return <div className="flex h-screen items-center justify-center"><Loader2 className="h-16 w-16 animate-spin"/></div>;
        }
    }
    
    return <>{children}</>;
}
