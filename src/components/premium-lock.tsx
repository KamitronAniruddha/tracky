'use client';

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Lock } from "lucide-react";
import { useRouter } from "next/navigation";

interface PremiumFeatureLockProps {
    featureName: string;
    description: string;
}

export function PremiumFeatureLock({ featureName, description }: PremiumFeatureLockProps) {
    const router = useRouter();
    return (
        <Card className="w-full max-w-2xl mx-auto my-12 border-primary/20 shadow-2xl shadow-primary/10">
            <CardContent className="flex flex-col items-center text-center p-12">
                <div className="p-4 bg-primary/10 rounded-full mb-6">
                    <Lock className="h-10 w-10 text-primary" />
                </div>
                <h2 className="text-3xl font-bold">Unlock {featureName}</h2>
                <p className="text-muted-foreground mt-2 max-w-md">
                    {description} This is a premium feature. To gain access, please activate your account with the code provided upon signup.
                </p>
                <Button 
                    className="mt-8"
                    onClick={() => router.push('/pending-approval')}
                >
                    View Activation Code
                </Button>
            </CardContent>
        </Card>
    )
}
