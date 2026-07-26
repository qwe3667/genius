import React, { useState } from 'react';
import { useAuth } from '../contexts/auth';
import { useDebateTheory } from '@workspace/api-client-react';
import { Layout } from '@/components/layout';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { saveTheory } from '@/lib/firebase-queries';
import { useUpdateActivity } from '@/hooks/use-firebase';
import { Swords, Check, Bookmark } from 'lucide-react';
import type { DebateResponse } from '@workspace/api-client-react';

export default function Theory() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [theoryText, setTheoryText] = useState('');
  const [debateResult, setDebateResult] = useState<DebateResponse | null>(null);
  const [isSaved, setIsSaved] = useState(false);

  const debateMutation = useDebateTheory();
  const updateActivity = useUpdateActivity();

  const handleDebate = () => {
    if (!theoryText.trim() || !user) return;
    setIsSaved(false);
    setDebateResult(null);

    debateMutation.mutate(
      { data: { userId: user.userId, theory: theoryText } },
      {
        onSuccess: (res) => {
          setDebateResult(res);
          updateActivity.mutate({ userId: user.userId, displayName: user.displayName });
        },
        onError: () => {
          toast({ title: 'The debate chamber is silent.', description: 'Failed to initiate debate.', variant: 'destructive' });
        }
      }
    );
  };

  const handleSaveToVault = async () => {
    if (!debateResult || !user) return;
    try {
      await saveTheory({
        userId: user.userId,
        theory: debateResult.theory,
        subject: debateResult.subject,
        messages: debateResult.messages,
        conclusion: debateResult.conclusion,
        rating: debateResult.rating,
        createdAt: debateResult.createdAt,
      });
      setIsSaved(true);
      toast({ title: 'Theory inscribed to the vault.' });
    } catch (err) {
      toast({ title: 'Failed to save theory.', variant: 'destructive' });
    }
  };

  return (
    <Layout>
      <div className="max-w-3xl mx-auto">
        <header className="mb-10 text-center">
          <h2 className="text-5xl font-cursive text-primary mb-4">Theory of the Day</h2>
          <p className="font-serif text-muted-foreground text-lg italic">Postulate. Defend. Evolve.</p>
        </header>

        {!debateResult && !debateMutation.isPending && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <Textarea
              value={theoryText}
              onChange={(e) => setTheoryText(e.target.value)}
              placeholder="Record your theory here. Do not fear judgment; the chamber welcomes bold ideas..."
              className="min-h-[250px] text-xl font-serif leading-relaxed bg-card/80 border-border/60 shadow-inner"
            />
            <div className="flex justify-end">
              <Button onClick={handleDebate} size="lg" className="gap-2" disabled={!theoryText.trim()}>
                <Swords size={20} />
                Begin Debate
              </Button>
            </div>
          </motion.div>
        )}

        {debateMutation.isPending && (
          <div className="flex flex-col items-center justify-center py-24 space-y-6">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="font-serif text-xl text-muted-foreground animate-pulse">The agents are convening...</p>
          </div>
        )}

        {debateResult && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-10">
            {/* Original Theory */}
            <div className="p-6 bg-card border border-border/50 rounded-md shadow-sm relative">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-4 font-serif text-sm text-muted-foreground uppercase tracking-widest">Original Postulate</div>
              <p className="font-serif text-xl leading-relaxed text-foreground whitespace-pre-wrap">{debateResult.theory}</p>
            </div>

            {/* Debate Dialogue */}
            <div className="space-y-6 relative before:absolute before:inset-y-0 before:left-8 before:w-px before:bg-border/40">
              <h3 className="text-3xl font-cursive text-center mb-8">The Discourse</h3>
              <AnimatePresence>
                {debateResult.messages.map((msg, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, x: msg.role === 'defender' ? -20 : 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.3 }}
                    className={`flex gap-4 relative z-10 ${msg.role === 'defender' ? '' : 'flex-row-reverse'}`}
                  >
                    <div className={`shrink-0 w-16 h-16 rounded-full flex items-center justify-center font-serif text-sm border shadow-sm ${msg.role === 'defender' ? 'bg-secondary/10 border-secondary/30 text-secondary' : 'bg-primary/10 border-primary/30 text-primary'}`}>
                      {msg.role === 'defender' ? 'Def' : 'Att'}
                    </div>
                    <div className={`p-5 rounded-lg border max-w-[85%] ${msg.role === 'defender' ? 'bg-card border-border/50' : 'bg-background border-border/30'}`}>
                      <p className="font-serif text-lg leading-relaxed text-foreground whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Conclusion & Rating */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: debateResult.messages.length * 0.3 + 0.5 }}
              className="mt-16 p-8 border-2 border-primary/20 bg-card rounded-md shadow-md"
            >
              <h3 className="text-3xl font-cursive text-center mb-6 text-primary">Verdict</h3>
              <p className="font-sans text-lg mb-8 text-center text-foreground/80 max-w-2xl mx-auto">{debateResult.conclusion}</p>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div className="text-center p-4 bg-background rounded border border-border/50">
                  <div className="text-4xl font-serif text-primary mb-1">{debateResult.rating.score}</div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Overall</div>
                </div>
                <div className="text-center p-4 bg-background rounded border border-border/50">
                  <div className="text-3xl font-serif mb-1">{debateResult.rating.originality}</div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Originality</div>
                </div>
                <div className="text-center p-4 bg-background rounded border border-border/50">
                  <div className="text-3xl font-serif mb-1">{debateResult.rating.depth}</div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Depth</div>
                </div>
                <div className="text-center p-4 bg-background rounded border border-border/50">
                  <div className="text-3xl font-serif mb-1">{debateResult.rating.potential}</div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Potential</div>
                </div>
              </div>
              
              <div className="flex flex-col items-center gap-6">
                <p className="font-serif text-xl italic text-center">"{debateResult.rating.verdict}"</p>
                {debateResult.rating.isGeniusLevel && (
                  <Badge variant="genius" className="px-6 py-2 text-base font-cursive text-2xl">Genius Level Postulate</Badge>
                )}
                
                <div className="flex gap-4 pt-4">
                  <Button variant="outline" onClick={() => { setDebateResult(null); setTheoryText(''); }}>
                    Write Another
                  </Button>
                  <Button onClick={handleSaveToVault} disabled={isSaved} className="gap-2">
                    {isSaved ? <Check size={18} /> : <Bookmark size={18} />}
                    {isSaved ? 'Inscribed' : 'Save to Vault'}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </Layout>
  );
}
