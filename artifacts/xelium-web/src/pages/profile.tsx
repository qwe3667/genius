import React from 'react';
import { useAuth } from '../contexts/auth';
import { Layout } from '@/components/layout';
import { useUserProfile, useUserReport, useUserTheories, useUserStories } from '@/hooks/use-firebase';
import { useGenerateReport } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { saveReport } from '@/lib/firebase-queries';
import { BrainCircuit, Flame, Award } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Profile() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const { data: profile } = useUserProfile(user?.userId);
  const { data: report, refetch: refetchReport } = useUserReport(user?.userId);
  const { data: theories } = useUserTheories(user?.userId);
  const { data: stories } = useUserStories(user?.userId);

  const generateReportMutation = useGenerateReport();

  const handleGenerateReport = () => {
    if (!user || !profile || !theories || !stories) return;

    const completedStories = stories.filter(s => s.completed && s.rating);
    
    generateReportMutation.mutate(
      {
        data: {
          userId: user.userId,
          displayName: user.displayName,
          streak: profile.streak,
          totalDays: profile.totalDays,
          theories: theories.map(t => ({ theory: t.theory, rating: t.rating })),
          stories: completedStories.map(s => ({ title: s.title, rating: s.rating! }))
        }
      },
      {
        onSuccess: async (res) => {
          await saveReport(user.userId, res);
          refetchReport();
          toast({ title: 'Intelligence report updated.' });
        },
        onError: () => {
          toast({ title: 'Failed to generate report.', variant: 'destructive' });
        }
      }
    );
  };

  const Progress = ({ value, max = 10, label }: { value: number, max?: number, label: string }) => (
    <div className="mb-4">
      <div className="flex justify-between font-sans text-sm mb-1 uppercase tracking-widest text-muted-foreground">
        <span>{label}</span>
        <span>{value}/{max}</span>
      </div>
      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }} 
          animate={{ width: `${(value / max) * 100}%` }} 
          transition={{ duration: 1, ease: "easeOut" }}
          className="h-full bg-primary"
        />
      </div>
    </div>
  );

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <header className="mb-12 flex flex-col md:flex-row items-center gap-8 bg-card/80 p-8 rounded-lg border border-border/60 shadow-sm">
          <div className="w-24 h-24 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-4xl font-serif border-4 border-background shadow-md">
            {user?.displayName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 text-center md:text-left">
            <h2 className="text-4xl font-serif mb-2">{user?.displayName}</h2>
            <p className="text-muted-foreground font-sans uppercase tracking-widest text-sm">Scholar ID: {user?.username}</p>
          </div>
          <div className="flex gap-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-2xl font-serif text-orange-600">
                <Flame size={20} />
                {profile?.streak || 0}
              </div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Day Streak</div>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-2xl font-serif">
                <Award size={20} />
                {profile?.totalDays || 0}
              </div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Total Days</div>
            </div>
          </div>
        </header>

        <div className="flex justify-between items-center mb-8">
          <h3 className="text-3xl font-cursive">Intelligence Dossier</h3>
          <Button 
            onClick={handleGenerateReport} 
            disabled={generateReportMutation.isPending || !theories}
            variant="outline"
            className="gap-2"
          >
            <BrainCircuit size={16} />
            {generateReportMutation.isPending ? 'Analyzing...' : 'Regenerate Report'}
          </Button>
        </div>

        {generateReportMutation.isPending && (
           <div className="flex flex-col items-center justify-center py-20 space-y-6">
             <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
             <p className="font-serif text-lg text-muted-foreground animate-pulse">Compiling intellectual profile...</p>
           </div>
        )}

        {!generateReportMutation.isPending && report && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
            {report.isSuperGenius && (
              <div className="bg-gradient-to-br from-amber-100 to-amber-200 border border-amber-300 p-8 rounded-lg shadow-lg text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 opacity-10 transform translate-x-4 -translate-y-4">
                  <Award size={120} />
                </div>
                <Badge variant="superGenius" className="mb-4 text-3xl px-6 py-2">Super Genius</Badge>
                <p className="font-serif text-xl text-amber-950 max-w-2xl mx-auto italic">
                  "{report.superGeniusReason || 'An intellect that transcends conventional measurement.'}"
                </p>
              </div>
            )}

            <div className="grid md:grid-cols-3 gap-6">
              <div className="md:col-span-2 bg-card border border-border/60 p-8 rounded-lg shadow-sm">
                <div className="flex items-end gap-4 mb-6">
                  <h4 className="text-6xl font-serif text-primary">{report.iqEstimate}</h4>
                  <span className="text-sm uppercase tracking-widest text-muted-foreground pb-2">Estimated IQ</span>
                  <Badge variant="outline" className="ml-auto mb-2 bg-background">{report.intellectualLevel}</Badge>
                </div>
                <p className="font-sans text-lg leading-relaxed text-foreground/90">{report.summary}</p>
              </div>

              <div className="bg-card border border-border/60 p-8 rounded-lg shadow-sm flex flex-col justify-center">
                <Progress value={report.analyticalStrength} label="Analytical Strength" />
                <Progress value={report.creativeStrength} label="Creative Strength" />
                <Progress value={report.consistencyScore} label="Consistency" />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-card border border-border/60 p-6 rounded-lg shadow-sm">
                <h4 className="font-bold uppercase tracking-widest text-sm mb-4 text-primary">Noteworthy Achievements</h4>
                <ul className="space-y-3">
                  {report.achievements.map((ach, i) => (
                    <li key={i} className="flex gap-3 items-start font-serif">
                      <Award size={16} className="text-amber-600 mt-1 shrink-0" />
                      <span>{ach}</span>
                    </li>
                  ))}
                  {report.achievements.length === 0 && <li className="text-muted-foreground italic font-serif">No achievements yet. Keep writing.</li>}
                </ul>
              </div>

              <div className="bg-card border border-border/60 p-6 rounded-lg shadow-sm">
                <h4 className="font-bold uppercase tracking-widest text-sm mb-4 text-secondary">Paths to Mastery</h4>
                <ul className="space-y-3">
                  {report.improvements.map((imp, i) => (
                    <li key={i} className="flex gap-3 items-start font-serif">
                      <div className="w-1.5 h-1.5 rounded-full bg-secondary mt-2 shrink-0" />
                      <span>{imp}</span>
                    </li>
                  ))}
                  {report.improvements.length === 0 && <li className="text-muted-foreground italic font-serif">Maintain your current trajectory.</li>}
                </ul>
              </div>
            </div>
          </motion.div>
        )}

        {!generateReportMutation.isPending && !report && (
          <div className="text-center py-20 bg-card border border-border/40 rounded-lg shadow-inner">
            <BrainCircuit size={48} className="mx-auto text-muted-foreground/30 mb-4" />
            <p className="font-serif text-xl text-muted-foreground mb-6">No dossier exists yet.</p>
            <p className="font-sans text-sm text-muted-foreground max-w-md mx-auto">
              Submit theories and complete stories to provide the agents with enough data to analyze your intellect.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
