'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import type { Subject } from '@/lib/types';
import { useEffect } from 'react';

const logRevisionSchema = z.object({
  questions: z.coerce.number().min(0, 'Questions cannot be negative.').default(0),
});

interface LogRevisionDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  subject: Subject | null;
  onLogRevision: (subject: Subject, questions: number) => void;
}

export function LogRevisionDialog({ isOpen, onOpenChange, subject, onLogRevision }: LogRevisionDialogProps) {
  const { toast } = useToast();

  const form = useForm<z.infer<typeof logRevisionSchema>>({
    resolver: zodResolver(logRevisionSchema),
    defaultValues: {
      questions: 0,
    },
  });
  
  useEffect(() => {
    if (!isOpen) {
      form.reset();
    }
  }, [isOpen, form]);

  const { isSubmitting } = form.formState;

  const subjectTitle = subject ? subject.split('-').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(' ') : '';

  function onSubmit(values: z.infer<typeof logRevisionSchema>) {
    if (!subject) {
      toast({ variant: 'destructive', title: 'No subject selected.' });
      return;
    }

    onLogRevision(subject, values.questions);
    toast({ title: 'Revision Logged!', description: `Your revision for ${subjectTitle} has been recorded.` });
    onOpenChange(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Log Revision for {subjectTitle}</DialogTitle>
          <DialogDescription>
            Record how many practice questions you solved during this revision session.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
            <FormField
              control={form.control}
              name="questions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Questions Solved</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 50" {...field} disabled={isSubmitting} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Log Revision
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
