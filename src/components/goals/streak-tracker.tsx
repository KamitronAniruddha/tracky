
'use client';
import { useUserProfile } from '@/contexts/user-profile-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Flame, Star } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';

export function StreakTracker() {
  const { profile, loading } = useUserProfile();

  const renderContent = () => {
    if (loading) {
        return (
            <div className="grid grid-cols-2 gap-4">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
            </div>
        );
    }
    
    return (
        <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                <Flame className="h-8 w-8 text-orange-500 animate-glow" />
                <div>
                    <p className="text-3xl font-bold">{profile?.currentStreak || 0}</p>
                    <p className="text-sm text-muted-foreground">Current</p>
                </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
                <Star className="h-8 w-8 text-yellow-400" />
                <div>
                    <p className="text-3xl font-bold">{profile?.longestStreak || 0}</p>
                    <p className="text-sm text-muted-foreground">Longest</p>
                </div>
            </div>
        </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Study Streak</CardTitle>
        <CardDescription>Complete your daily goal to extend your streak.</CardDescription>
      </CardHeader>
      <CardContent>
        {renderContent()}
      </CardContent>
    </Card>
  );
}
