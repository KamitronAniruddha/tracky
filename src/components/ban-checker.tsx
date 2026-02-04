'use client';
import { useUserProfile } from '@/contexts/user-profile-context';
import { BannedScreen } from '@/components/banned-screen';
import { Loader2 } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useUser } from '@/firebase/auth/use-user';
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

const unauthedRoutes = ['/login', '/signup'];

export function BanChecker({ children }: { children: React.ReactNode }) {
    const { profile, loading } = useUserProfile();
    const { user, signOut } = useUser();
    const { toast } = useToast();
    const pathname = usePathname();

    useEffect(() => {
        // Only act if there's a profile and it's marked as deleted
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

    // Don't show loader or ban screen on public pages
    if (unauthedRoutes.includes(pathname) || pathname === '/') {
        return <>{children}</>;
    }

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <Loader2 className="h-16 w-16 animate-spin text-primary" />
            </div>
        );
    }
    
    if (profile) {
        if (profile.isDeleted) {
            // Show a loading/signing-out screen while the sign-out process completes.
            // The useEffect above will handle the actual sign-out.
            return (
                <div className="flex h-screen items-center justify-center bg-background">
                     <div className="flex flex-col items-center gap-4">
                        <Loader2 className="h-12 w-12 animate-spin text-destructive" />
                        <p className="text-muted-foreground">Account deleted. Signing out...</p>
                    </div>
                </div>
            );
        }
        
        const isBanned = profile.isBanned === true;
        const banExpires = profile.banExpiresAt ? profile.banExpiresAt.toDate() : null;
        const banIsActive = isBanned && (!banExpires || banExpires > new Date());
        
        if (banIsActive) {
            return <BannedScreen banExpiresAt={banExpires} />;
        }
    }
    
    return <>{children}</>;
}
