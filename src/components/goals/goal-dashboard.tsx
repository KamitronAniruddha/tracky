'use client';

import { useState, useEffect, useRef } from 'react';
import { useUserProfile, type UserProfile } from '@/contexts/user-profile-context';
import { useFirestore } from '@/firebase/provider';
import { doc, onSnapshot, runTransaction, setDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Check, Loader2, Plus, Edit, History, BookOpen, Download, Eye, Pencil } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SetGoalDialog } from './set-goal-dialog';
import { StreakTracker } from './streak-tracker';
import { GoalCalendar } from './goal-calendar';
import type { Subject } from '@/lib/types';
import { useProgress } from '@/hooks/use-progress';
import { LogRevisionDialog } from '../log-revision-dialog';
import { cn } from '@/lib/utils';
import { GoalReportPdfLayout } from './goal-report-pdf-layout';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '../ui/scroll-area';
import { Skeleton } from '../ui/skeleton';


export interface SubGoal {
  type: 'chapter' | 'revision' | 'custom';
  subject?: Subject;
  chapter?: string;
  text?: string;
  completed: boolean;
  questionsSolved?: number;
}

export interface DailyGoal {
  id: string; // date string
  userId: string;
  date: string; // YYYY-MM-DD
  goals: SubGoal[];
  completed: boolean; // True if all sub-goals are completed
}

export function GoalDashboard() {
  const { profile, loading: profileLoading } = useUserProfile();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { logRevision } = useProgress();

  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedGoal, setSelectedGoal] = useState<DailyGoal | null | undefined>(undefined);
  const [isCompleting, setIsCompleting] = useState<number | null>(null);
  const [isSetGoalDialogOpen, setIsSetGoalDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const [revisingGoal, setRevisingGoal] = useState<{ index: number; subject: Subject } | null>(null);

  const [isDownloading, setIsDownloading] = useState(false);
  const [pdfContent, setPdfContent] = useState<{ profile: UserProfile, goal: DailyGoal } | null>(null);
  const pdfRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedDate(new Date());
  }, []);

  const todayString = format(new Date(), 'yyyy-MM-dd');
  const selectedDateString = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : null;
  const isDateInPast = selectedDateString ? selectedDateString < todayString : false;
  const canCompleteGoals = selectedDateString ? selectedDateString === todayString : false;


  useEffect(() => {
    if (!profile || !selectedDateString) {
      if (!profileLoading) {
          setIsLoading(false);
          setSelectedGoal(null);
      }
      return;
    }

    setIsLoading(true);
    const goalRef = doc(firestore, 'users', profile.uid, 'dailyGoals', selectedDateString);
    const unsubscribe = onSnapshot(goalRef, (docSnap) => {
      if (docSnap.exists()) {
        setSelectedGoal({ id: docSnap.id, ...docSnap.data() } as DailyGoal);
      } else {
        setSelectedGoal(null);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [profile, firestore, selectedDateString, profileLoading]);
  
  useEffect(() => {
    if (pdfContent && pdfRef.current) {
        html2canvas(pdfRef.current, { scale: 2, useCORS: true }).then((canvas) => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const imgHeight = canvas.height * pdfWidth / canvas.width;
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, imgHeight);
            pdf.save(`Goal-Report-${pdfContent.goal.date}.pdf`);
            setPdfContent(null);
            setIsDownloading(false);
        }).catch(e => {
            console.error("Error generating PDF:", e);
            toast({
                variant: 'destructive',
                title: 'Download Failed',
                description: 'Could not generate PDF report.',
            });
            setPdfContent(null);
            setIsDownloading(false);
        });
    }
  }, [pdfContent, toast]);

  const updateStreakAndPoints = async () => {
    if (!profile || !canCompleteGoals) return;

    await runTransaction(firestore, async (transaction) => {
        const userRef = doc(firestore, 'users', profile.uid);
        const userDoc = await transaction.get(userRef);
        if (!userDoc.exists()) throw new Error("User document not found");

        const userData = userDoc.data();
        let currentStreak = userData.currentStreak || 0;
        let longestStreak = userData.longestStreak || 0;
        let totalPoints = userData.totalPoints || 0;
        const lastCompleted = userData.lastGoalCompletedDate; // This is a 'YYYY-MM-DD' string

        const todayStr = format(new Date(), 'yyyy-MM-dd');
        const yesterdayDate = new Date();
        yesterdayDate.setDate(yesterdayDate.getDate() - 1);
        const yesterdayStr = format(yesterdayDate, 'yyyy-MM-dd');
        
        let newStreak;

        if (lastCompleted === yesterdayStr) {
          // Continued streak
          newStreak = currentStreak + 1;
        } else if (lastCompleted === todayStr) {
          // Already completed today, no change
          newStreak = currentStreak;
        } else {
          // New or broken streak
          newStreak = 1;
        }

        // Award points
        let pointsEarned = 10;
        let bonusMessage = '';
        
        const streakMilestones: {[key: number]: number} = { 7: 50, 14: 100, 30: 200 };

        if (streakMilestones[newStreak]) {
            const bonus = streakMilestones[newStreak];
            pointsEarned += bonus;
            bonusMessage = ` You earned a ${bonus} point bonus for your ${newStreak}-day streak!`;
        }
        
        totalPoints += pointsEarned;

        if (newStreak > longestStreak) {
          longestStreak = newStreak;
        }
        
        transaction.update(userRef, { 
            currentStreak: newStreak, 
            longestStreak,
            totalPoints,
            lastGoalCompletedDate: todayStr,
        });
        
        toast({
            title: 'All Goals Achieved! 🎉',
            description: `You earned ${pointsEarned} points.${bonusMessage} Keep up the great work!`,
        });
    });
  }

  const completeSubGoal = async (goalIndex: number, revisionData?: { questions: number }) => {
    if (!profile || !selectedGoal || selectedGoal.goals[goalIndex].completed || !selectedDateString) return;
    
    setIsCompleting(goalIndex);
    const wasAlreadyAllCompleted = selectedGoal.completed;

    try {
        const goalRef = doc(firestore, 'users', profile.uid, 'dailyGoals', selectedDateString);

        const newGoals = selectedGoal.goals.map((goal, index) => {
            if (index === goalIndex) {
                const updatedGoal: SubGoal = { ...goal, completed: true };
                if (goal.type === 'revision' && revisionData) {
                    updatedGoal.questionsSolved = revisionData.questions;
                }
                return updatedGoal;
            }
            return goal;
        });

        const allNowCompleted = newGoals.every(g => g.completed);

        const goalToComplete = selectedGoal.goals[goalIndex];
        if (goalToComplete.type === 'chapter' && goalToComplete.chapter && goalToComplete.subject) {
            const progressRef = doc(firestore, 'userProgress', profile.uid);
            await setDoc(progressRef, { 
                progress: { [goalToComplete.subject]: { [goalToComplete.chapter!]: { completed: true } } } 
            }, { merge: true });
        } else if (goalToComplete.type === 'revision' && goalToComplete.subject) {
            logRevision(goalToComplete.subject, revisionData?.questions ?? 0);
        }

        await setDoc(goalRef, {
            goals: newGoals,
            completed: allNowCompleted,
        }, { merge: true });

        if (allNowCompleted && !wasAlreadyAllCompleted) {
            await updateStreakAndPoints();
        } else if (!allNowCompleted) {
             toast({
                title: 'Goal Achieved! 👍',
                description: `One step closer. Keep up the momentum!`,
            });
        }
    } catch (e: any) {
        toast({
            variant: 'destructive',
            title: 'Uh oh!',
            description: `Could not complete goal: ${e.message}`,
        });
    } finally {
        setIsCompleting(null);
        if (revisingGoal) setRevisingGoal(null);
    }
  };
  
  const handleCompleteGoalClick = (index: number) => {
      if (!selectedGoal || !canCompleteGoals) return;
      const goal = selectedGoal.goals[index];
      if (goal.type === 'chapter' || goal.type === 'custom') {
          completeSubGoal(index);
      } else if (goal.type === 'revision' && goal.subject) {
          if (goal.subject === 'biology') {
            completeSubGoal(index, { questions: 0 });
          } else {
            setRevisingGoal({ index, subject: goal.subject });
          }
      }
  }

  const handleDownload = () => {
    if (!profile || !selectedGoal) return;
    setIsDownloading(true);
    setPdfContent({ profile, goal: selectedGoal });
  };


  const renderGoalContent = () => {
    if (isLoading || selectedGoal === undefined) {
      return <div className="flex h-48 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    if (!selectedGoal || selectedGoal.goals.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center text-center gap-4 h-48">
          <p className="text-muted-foreground">{isDateInPast ? "No goals were set for this day." : "No goals set for this date."}</p>
          {!isDateInPast && (
            <Button onClick={() => setIsSetGoalDialogOpen(true)}>
              <Plus className="mr-2" /> Set Goals
            </Button>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-4">
        <div className="space-y-3">
          {selectedGoal.goals.map((goal, index) => (
            <div key={index} className={cn("flex items-center justify-between p-3 rounded-lg", goal.completed ? "bg-green-500/10" : "bg-muted/50")}>
              <div className="flex items-center gap-3">
                {goal.completed ? <Check className="h-5 w-5 text-green-500" /> : (
                    goal.type === 'chapter' ? <BookOpen className="h-5 w-5 text-muted-foreground"/> : goal.type === 'revision' ? <History className="h-5 w-5 text-muted-foreground"/> : <Pencil className="h-5 w-5 text-muted-foreground"/>
                )}
                <div>
                    <p className={cn("font-semibold", goal.completed && "line-through text-muted-foreground")}>
                        {goal.type === 'chapter' ? goal.chapter : goal.type === 'revision' ? 'Revise Subject' : goal.text}
                    </p>
                    {goal.subject && <p className="text-xs text-muted-foreground">{goal.subject.split('-').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(' ')}</p>}
                </div>
              </div>
              {!goal.completed && (
                <Button size="sm" onClick={() => handleCompleteGoalClick(index)} disabled={isCompleting === index || !canCompleteGoals}>
                    {isCompleting === index ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4"/>}
                    Done
                </Button>
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-end pt-2">
            {!isDateInPast && (
              <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsSetGoalDialogOpen(true)}
                  disabled={selectedGoal.completed}
                  >
                  <Edit className="mr-2 h-4 w-4" /> Edit Goals
              </Button>
            )}
        </div>
      </div>
    );
  };

  if (!selectedDate) {
    return (
        <div className="flex flex-col gap-6">
            <StreakTracker />
            <Card>
                <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-8 p-6">
                    <div className="flex flex-col items-center md:col-span-1">
                        <Skeleton className="h-[24px] w-[150px] mb-2" />
                        <Skeleton className="h-[18px] w-[250px] mb-4" />
                        <Skeleton className="w-[280px] h-[330px] mx-auto" />
                    </div>
                    <div className="md:col-span-2 md:border-l md:pl-8">
                        <div className="flex flex-row items-start justify-between">
                            <div>
                                <Skeleton className="h-[28px] w-[200px]" />
                                <Skeleton className="h-[18px] w-[280px] mt-2" />
                            </div>
                        </div>
                        <div className="mt-6">
                            <div className="flex h-48 items-center justify-center">
                                <Loader2 className="h-8 w-8 animate-spin" />
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
  }
  
  const cardTitle = selectedDateString === todayString
    ? "Today's Goals"
    : `Goals for ${selectedDate ? format(selectedDate, 'MMMM do') : ''}`;

  return (
    <>
      {pdfContent && (
          <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
              <div ref={pdfRef}>
                  <GoalReportPdfLayout {...pdfContent} />
              </div>
          </div>
      )}
      <div className="flex flex-col gap-6">
        <StreakTracker />
        <Card>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-8 p-6">
              <div className="flex flex-col items-center md:col-span-1">
                  <h3 className="text-xl font-semibold mb-2">Goal Calendar</h3>
                  <p className="text-sm text-muted-foreground mb-4">Select a date to view or set goals.</p>
                  <GoalCalendar 
                    selectedDate={selectedDate}
                    onSelectDate={setSelectedDate}
                  />
              </div>
              <div className="md:col-span-2 md:border-l md:pl-8">
                  <div className="flex flex-row items-start justify-between">
                      <div>
                          <h3 className="text-xl font-semibold">{cardTitle}</h3>
                          <p className="text-sm text-muted-foreground mt-1">
                              {selectedDateString === todayString
                                  ? "Check off your goals to build momentum."
                                  : "A look at your goals for the selected date."}
                          </p>
                      </div>
                      {selectedGoal && selectedGoal.goals.length > 0 && profile && (
                          <div className="flex items-center gap-2">
                              <Dialog>
                                  <DialogTrigger asChild>
                                      <Button variant="outline" size="icon" aria-label="View Report">
                                          <Eye className="h-4 w-4" />
                                      </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-4xl h-[90vh]">
                                      <DialogHeader>
                                          <DialogTitle>Goal Report for {selectedGoal.date}</DialogTitle>
                                          <DialogDescription>A snapshot of your goals for the selected day.</DialogDescription>
                                      </DialogHeader>
                                      <ScrollArea className="h-full pr-6 mt-4">
                                          <GoalReportPdfLayout profile={profile} goal={selectedGoal} />
                                      </ScrollArea>
                                  </DialogContent>
                              </Dialog>
                              <Button variant="outline" size="icon" onClick={handleDownload} disabled={isDownloading} aria-label="Download Report">
                                  {isDownloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                              </Button>
                          </div>
                      )}
                  </div>
                  <div className="mt-6">
                      {renderGoalContent()}
                  </div>
              </div>
          </CardContent>
        </Card>
      </div>

      <SetGoalDialog 
        isOpen={isSetGoalDialogOpen} 
        onOpenChange={setIsSetGoalDialogOpen} 
        existingGoals={selectedGoal?.goals || []}
        date={selectedDate}
      />
      <LogRevisionDialog 
        isOpen={!!revisingGoal}
        onOpenChange={() => setRevisingGoal(null)}
        subject={revisingGoal?.subject || null}
        onLogRevision={(subject, questions) => {
            if (revisingGoal) {
                completeSubGoal(revisingGoal.index, { questions });
            }
        }}
      />
    </>
  );
}