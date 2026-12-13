'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/shared/PageHeader';
import { createInterview } from '@/lib/api';
import { Bot, ArrowRight, Loader2, AlertCircle, Clock, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

const selectClass =
  'flex h-10 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm text-foreground ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50';

const INTERVIEW_TYPES = [
  { value: 'technical', label: 'Technical', hint: 'Architecture & coding concepts' },
  { value: 'behavioral', label: 'Behavioral', hint: 'Leadership & situational' },
  { value: 'mixed', label: 'Mixed', hint: 'Balanced technical + soft skills' },
];

const DIFFICULTIES = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

export default function CreateInterviewPage() {
  const router = useRouter();

  const [role, setRole] = useState('');
  const [interviewType, setInterviewType] = useState('technical');
  const [difficulty, setDifficulty] = useState('medium');
  const [experience, setExperience] = useState('1-2 years');
  const [duration, setDuration] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const interview = await createInterview({
        role: role.trim(),
        interviewType,
        difficulty,
        experience,
        duration,
      });

      router.push(`/dashboard/interview/waiting/${interview._id}`);
    } catch (err: unknown) {
      const eObj = err instanceof Error ? err : new Error('Failed to create interview. Please try again.');
      setError(eObj.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="AI Interview Setup"
        description="Configure your role, focus area, and difficulty to launch a live Gemini AI interview."
        actions={
          <Link href="/dashboard/history">
            <Button variant="outline" size="sm">
              Interview History
            </Button>
          </Link>
        }
      />

      <Card className="border-border/80 bg-card/70 shadow-xl py-0 overflow-hidden">
        <form onSubmit={handleSubmit}>
          <CardHeader className="border-b border-border/60 bg-muted/20 px-6 py-5">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Bot className="h-4 w-4 text-primary" />
              Session Configuration
            </CardTitle>
            <CardDescription className="text-xs">
              These parameters shape the AI interviewer&apos;s persona and questions.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 p-6">
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="role" className="text-xs font-medium">
                Target Role / Position
              </Label>
              <Input
                id="role"
                placeholder="e.g. Senior Frontend Engineer, Backend Developer"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="h-10 bg-background/60"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Interview Type</Label>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {INTERVIEW_TYPES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setInterviewType(item.value)}
                    className={cn(
                      'rounded-xl border p-3 text-left transition-all',
                      interviewType === item.value
                        ? 'border-primary/50 bg-primary/10 ring-1 ring-primary/30'
                        : 'border-border bg-background/40 hover:border-border/90 hover:bg-muted/40'
                    )}
                  >
                    <div className="text-xs font-semibold text-foreground">{item.label}</div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">{item.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Difficulty Level</Label>
              <div className="grid grid-cols-3 gap-2.5">
                {DIFFICULTIES.map((lvl) => (
                  <button
                    key={lvl.value}
                    type="button"
                    onClick={() => setDifficulty(lvl.value)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg border py-2.5 text-xs font-medium transition-all',
                      difficulty === lvl.value
                        ? 'border-primary/50 bg-primary/10 text-foreground ring-1 ring-primary/30'
                        : 'border-border bg-background/40 text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="experience" className="text-xs font-medium">
                  Experience Level
                </Label>
                <select
                  id="experience"
                  className={selectClass}
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                >
                  <option value="intern">Intern / Fresher</option>
                  <option value="1-2 years">1–2 Years</option>
                  <option value="3-5 years">3–5 Years</option>
                  <option value="5+ years">Senior (5+ Years)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="duration" className="flex items-center gap-1.5 text-xs font-medium">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  Planned Duration
                </Label>
                <select
                  id="duration"
                  className={selectClass}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                >
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex items-center justify-between border-t border-border/60 bg-muted/20 px-6 py-4">
            <Button
              variant="ghost"
              type="button"
              onClick={() => router.back()}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !role.trim()} className="gap-2">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating Session…
                </>
              ) : (
                <>
                  Enter Waiting Room
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
