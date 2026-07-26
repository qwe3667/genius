import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/auth';
import { useRateStory } from '@workspace/api-client-react';
import { Layout } from '@/components/layout';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { saveStory, updateStory } from '@/lib/firebase-queries';
import { useUpdateActivity, useUserStories } from '@/hooks/use-firebase';
import { Feather, Check, Bookmark, BookOpen } from 'lucide-react';
import type { StoryRating } from '@workspace/api-client-react';

export default function Stories() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [storyId, setStoryId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [ratingResult, setRatingResult] = useState<StoryRating | null>(null);
  const [isSaved, setIsSaved] = useState(false);

  const rateMutation = useRateStory();
  const updateActivity = useUpdateActivity();
  const { data: userStories } = useUserStories(user?.userId);

  const unratedStories = userStories?.filter(s => !s.completed) || [];

  const handleRateStory = () => {
    if (!title.trim() || !content.trim() || !user) return;
    setIsSaved(false);
    setRatingResult(null);

    rateMutation.mutate(
      { data: { userId: user.userId, storyId: storyId || 'new', title, content } },
      {
        onSuccess: (res) => {
          setRatingResult(res);
          updateActivity.mutate({ userId: user.userId, displayName: user.displayName });
        },
        onError: () => {
          toast({ title: 'The critics are unavailable.', description: 'Failed to rate story.', variant: 'destructive' });
        }
      }
    );
  };

  const handleSaveDraft = async () => {
    if (!title.trim() || !content.trim() || !user) return;
    try {
      if (storyId) {
        await updateStory(storyId, { title, content, updatedAt: new Date().toISOString() });
      } else {
        const newId = await saveStory({
          userId: user.userId,
          title,
          content,
          completed: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        setStoryId(newId);
      }
      toast({ title: 'Draft inscribed.' });
    } catch (err) {
      toast({ title: 'Failed to save draft.', variant: 'destructive' });
    }
  };

  const handleSaveCompleted = async () => {
    if (!ratingResult || !user) return;
    try {
      const data = {
        title,
        content,
        completed: true,
        rating: ratingResult,
        updatedAt: new Date().toISOString()
      };
      
      if (storyId) {
        await updateStory(storyId, data);
      } else {
        await saveStory({
          userId: user.userId,
          createdAt: new Date().toISOString(),
          ...data
        });
      }
      setIsSaved(true);
      toast({ title: 'Masterpiece inscribed to the vault.' });
    } catch (err) {
      toast({ title: 'Failed to save masterpiece.', variant: 'destructive' });
    }
  };

  const loadDraft = (id: string) => {
    const draft = unratedStories.find(s => s.id === id);
    if (draft) {
      setStoryId(draft.id!);
      setTitle(draft.title);
      setContent(draft.content);
      setRatingResult(null);
    }
  };

  const startNew = () => {
    setStoryId(null);
    setTitle('');
    setContent('');
    setRatingResult(null);
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <header className="mb-10 text-center">
          <h2 className="text-5xl font-cursive text-secondary mb-4">Creative Works</h2>
          <p className="font-serif text-muted-foreground text-lg italic">Weave narratives that challenge the intellect.</p>
        </header>

        <div className="flex gap-4 mb-8">
          <Button variant="outline" size="sm" onClick={startNew}>+ New Story</Button>
          {unratedStories.length > 0 && (
            <div className="flex gap-2 items-center overflow-x-auto pb-2">
              <span className="text-sm font-serif text-muted-foreground whitespace-nowrap">Load Draft:</span>
              {unratedStories.map(draft => (
                <Button key={draft.id} variant="ghost" size="sm" onClick={() => loadDraft(draft.id!)} className="font-serif italic border border-border/50">
                  {draft.title || 'Untitled'}
                </Button>
              ))}
            </div>
          )}
        </div>

        {!ratingResult && !rateMutation.isPending && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <Input 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title of your masterpiece..."
              className="text-3xl font-serif h-16 bg-transparent border-0 border-b-2 border-border/50 rounded-none px-0 focus-visible:ring-0 focus-visible:border-secondary"
            />
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="The midnight oil burns. Begin your narrative..."
              className="min-h-[400px] text-xl font-serif leading-relaxed bg-card/80 border-border/60 shadow-inner"
            />
            <div className="flex justify-between items-center">
              <Button variant="ghost" onClick={handleSaveDraft} disabled={!title.trim() && !content.trim()}>
                Save Draft
              </Button>
              <Button onClick={handleRateStory} size="lg" className="gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/90" disabled={!title.trim() || !content.trim()}>
                <BookOpen size={20} />
                Submit for Critique
              </Button>
            </div>
          </motion.div>
        )}

        {rateMutation.isPending && (
          <div className="flex flex-col items-center justify-center py-32 space-y-6">
            <div className="w-16 h-16 border-4 border-secondary border-t-transparent rounded-full animate-spin"></div>
            <p className="font-serif text-xl text-muted-foreground animate-pulse">The critics are reading...</p>
          </div>
        )}

        {ratingResult && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-10">
            <div className="p-8 bg-card border border-border/50 rounded-md shadow-sm">
              <h1 className="text-4xl font-serif mb-6 text-center">{title}</h1>
              <div className="font-serif text-lg leading-relaxed text-foreground whitespace-pre-wrap columns-1 md:columns-2 gap-8">
                {content}
              </div>
            </div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: 0.5 }}
              className="mt-12 p-8 border-2 border-secondary/20 bg-card rounded-md shadow-md"
            >
              <h3 className="text-3xl font-cursive text-center mb-6 text-secondary">Critique</h3>
              <p className="font-sans text-lg mb-8 text-center text-foreground/80 max-w-2xl mx-auto">{ratingResult.feedback}</p>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div className="text-center p-4 bg-background rounded border border-border/50">
                  <div className="text-4xl font-serif text-secondary mb-1">{ratingResult.score}</div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Overall</div>
                </div>
                <div className="text-center p-4 bg-background rounded border border-border/50">
                  <div className="text-3xl font-serif mb-1">{ratingResult.creativity}</div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Creativity</div>
                </div>
                <div className="text-center p-4 bg-background rounded border border-border/50">
                  <div className="text-3xl font-serif mb-1">{ratingResult.narrative}</div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Narrative</div>
                </div>
                <div className="text-center p-4 bg-background rounded border border-border/50">
                  <div className="text-3xl font-serif mb-1">{ratingResult.originality}</div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Originality</div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-8 mb-8 text-sm font-sans">
                <div className="bg-emerald-900/5 p-4 rounded border border-emerald-900/10">
                  <h4 className="font-bold text-emerald-900 mb-2 uppercase tracking-wide">Strengths</h4>
                  <ul className="list-disc pl-4 space-y-1 text-emerald-900/80">
                    {ratingResult.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div className="bg-amber-900/5 p-4 rounded border border-amber-900/10">
                  <h4 className="font-bold text-amber-900 mb-2 uppercase tracking-wide">Areas to Refine</h4>
                  <ul className="list-disc pl-4 space-y-1 text-amber-900/80">
                    {ratingResult.improvements.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              </div>
              
              <div className="flex flex-col items-center gap-6">
                {ratingResult.isGeniusLevel && (
                  <Badge variant="genius" className="px-6 py-2 text-base font-cursive text-2xl">Genius Narrative</Badge>
                )}
                
                <div className="flex gap-4 pt-4">
                  <Button variant="outline" onClick={() => { setRatingResult(null); }}>
                    Revise Story
                  </Button>
                  <Button onClick={handleSaveCompleted} disabled={isSaved} className="gap-2 bg-secondary hover:bg-secondary/90 text-white">
                    {isSaved ? <Check size={18} /> : <Bookmark size={18} />}
                    {isSaved ? 'Inscribed' : 'Mark Complete'}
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
