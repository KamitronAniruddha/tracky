'use client';

import { createContext, useState, useCallback, useMemo, useEffect } from 'react';
import { useSyllabus, type SyllabusData } from '@/contexts/syllabus-context';
import type { Subject } from '@/lib/types';
import { useUserProfile } from '@/contexts/user-profile-context';
import { doc, onSnapshot, setDoc, updateDoc, arrayUnion, Timestamp } from 'firebase/firestore';
import { useFirestore } from '@/firebase/provider';
import { useToast } from '@/hooks/use-toast';

export interface ChapterProgress {
  completed: boolean;
  questions: number;
  confidence: number;
  revisions: number[]; // Array of timestamps
}

export type ProgressState = Record<Subject, Record<string, ChapterProgress>>;

export type RevisionEntry = {
  timestamp: Timestamp;
  questions: number;
};

export type RevisionsState = Record<string, RevisionEntry[]>;


const getInitialState = (exam: 'NEET' | 'JEE', syllabusData: SyllabusData | null): ProgressState => {
  const initialState = {} as ProgressState;
  if (!syllabusData) return initialState;

  const examSyllabus = syllabusData[exam];
  if (!examSyllabus) return initialState;
  
  for (const subjectKey of Object.keys(examSyllabus)) {
    const subject = subjectKey as Subject;
    const subjectData = examSyllabus[subject];
    if(subjectData) {
        initialState[subject] = {};
        for (const chapter of subjectData.chapters) {
          initialState[subject][chapter] = {
            completed: false,
            questions: 0,
            confidence: 50,
            revisions: [],
          };
        }
    }
  }
  return initialState;
};

interface ProgressContextType {
  progress: ProgressState;
  revisions: RevisionsState;
  updateProgress: (subject: Subject, chapter: string, values: Partial<ChapterProgress>) => void;
  logRevision: (subject: Subject, questions: number) => void;
  isLoaded: boolean;
}

export const ProgressContext = createContext<ProgressContextType | undefined>(undefined);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const { profile, loading: profileLoading } = useUserProfile();
  const { syllabuses, loading: syllabusLoading } = useSyllabus();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [progress, setProgress] = useState<ProgressState>({} as ProgressState);
  const [revisions, setRevisions] = useState<RevisionsState>({});
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (profileLoading || syllabusLoading || !profile || !profile.onboardingCompleted || !syllabuses) {
      if (!profileLoading && !syllabusLoading) setIsLoaded(true);
      return;
    };

    const docRef = doc(firestore, 'userProgress', profile.uid);

    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      const initialState = getInitialState(profile.exam!, syllabuses);
      if (docSnap.exists()) {
        const data = docSnap.data();
        const storedProgress = data.progress || {};
        
        for (const subject of Object.keys(initialState) as Subject[]) {
          if (storedProgress[subject]) {
             for (const chapter of Object.keys(initialState[subject])) {
                if (storedProgress[subject][chapter]) {
                    initialState[subject][chapter] = {
                        ...initialState[subject][chapter],
                        ...storedProgress[subject][chapter],
                    }
                }
             }
          }
        }
        setProgress(initialState);
        
        const storedRevisions = data.revisions || {};
        setRevisions(storedRevisions);

      } else {
        // Document doesn't exist, so create it.
        const newProgress = getInitialState(profile.exam!, syllabuses);
        setDoc(docRef, { progress: newProgress, revisions: {} });
        setProgress(newProgress);
        setRevisions({});
      }
      setIsLoaded(true);
    }, (error) => {
        console.error("Failed to subscribe to progress from Firestore", error);
        setIsLoaded(true);
    });
    
    return () => unsubscribe();
  }, [profile, profileLoading, firestore, syllabuses, syllabusLoading]);

  const updateProgress = useCallback(async (subject: Subject, chapter: string, values: Partial<ChapterProgress>) => {
    if (!profile) return;
    
    const docRef = doc(firestore, 'userProgress', profile.uid);

    try {
        await setDoc(docRef, {
            progress: {
                [subject]: {
                    [chapter]: values
                }
            }
        }, { merge: true });
    } catch (e: any) {
      console.error("Update progress failed: ", e);
      toast({
        variant: 'destructive',
        title: 'Sync Error',
        description: 'Could not save your progress. Please try again.',
      });
    }
  }, [profile, firestore, toast]);

  const logRevision = useCallback((subject: Subject, questions: number) => {
    if (!profile) return;

    const docRef = doc(firestore, 'userProgress', profile.uid);
    const revisionEntry = {
        timestamp: Timestamp.now(),
        questions: questions,
    };
    
    updateDoc(docRef, {
        [`revisions.${subject}`]: arrayUnion(revisionEntry)
    }).catch(error => {
        // If the subject field doesn't exist, arrayUnion fails. We need to set it first.
        if (error.code === 'not-found' || error.message.includes('No document to update')) {
            setDoc(docRef, { revisions: { [subject]: [revisionEntry] } }, { merge: true })
            .catch(e => console.error("Failed to log revision (setDoc):", e));
        } else {
             console.error("Failed to log revision (updateDoc):", error);
        }
    });

  }, [profile, firestore]);

  const value = useMemo(() => ({
    progress,
    revisions,
    updateProgress,
    logRevision,
    isLoaded,
  }), [progress, revisions, updateProgress, logRevision, isLoaded]);

  return (
    <ProgressContext.Provider value={value}>
      {children}
    </ProgressContext.Provider>
  );
}
