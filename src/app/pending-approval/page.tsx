'use client';

import { useUserProfile } from '@/contexts/user-profile-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Copy, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { NeetProgressLogo } from '@/components/icons';
import { useUser } from '@/firebase/auth/use-user';
import { useRouter } from 'next/navigation';

export default function PendingApprovalPage() {
    const { profile, loading } = useUserProfile();
    const { signOut } = useUser();
    const { toast } = useToast();
    const router = useRouter();

    if (loading || !profile) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <p className="text-muted-foreground">Fetching your account status...</p>
                </div>
            </div>
        );
    }
    
    const handleCopyToClipboard = () => {
        if (!profile?.accessCode) return;
        navigator.clipboard.writeText(profile.accessCode);
        toast({ title: 'Access Code Copied!', description: 'Your code has been copied to the clipboard.' });
    };

    return (
        <main className="flex min-h-screen w-full flex-col items-center justify-center bg-transparent p-4">
            <Card className="w-full max-w-lg text-center">
                <CardHeader>
                    <div className="mx-auto mb-4">
                        <NeetProgressLogo className="h-16 w-16" />
                    </div>
                    <CardTitle className="text-3xl">Premium Activation</CardTitle>
                    <CardDescription className="text-base">
                        To get full premium access, please provide the following unique code to an administrator for account activation.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="bg-muted/50 p-6 rounded-lg space-y-4">
                        <p className="text-sm text-muted-foreground">Your Unique Access Code</p>
                        <div className="relative">
                            <p className="text-5xl font-mono font-bold tracking-widest text-primary">
                                {profile.accessCode}
                            </p>
                            <Button
                                size="icon"
                                variant="ghost"
                                className="absolute -top-2 -right-2 h-8 w-8"
                                onClick={handleCopyToClipboard}
                                aria-label="Copy access code"
                            >
                                <Copy className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-4">
                        <Button onClick={() => router.push('/dashboard')} variant="secondary" className="w-full">
                            Back to Dashboard
                        </Button>
                        <Button onClick={() => signOut()} variant="outline" className="w-full">
                            <LogOut className="mr-2 h-4 w-4" />
                            Log Out
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
