import React, { useState } from 'react';
import { useAuth } from '../contexts/auth';
import { Layout } from '@/components/layout';
import { useUserTheories, useUserStories } from '@/hooks/use-firebase';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { BookOpen, Feather } from 'lucide-react';

export default function Vault() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'theories'|'stories'>('theories');
  
  const { data: theories, isLoading: theoriesLoading } = useUserTheories(user?.userId);
  const { data: stories, isLoading: storiesLoading } = useUserStories(user?.userId);

  const completedStories = stories?.filter(s => s.completed) || [];

  return (
    <Layout>
      <div className="max-w-5xl mx-auto">
        <header className="mb-10 text-center">
          <h2 className="text-5xl font-cursive text-foreground mb-4">The Grand Vault</h2>
          <p className="font-serif text-muted-foreground text-lg italic">An archive of your intellectual lineage.</p>
        </header>

        <div className="flex justify-center mb-10 border-b border-border/50">
          <button 
            className={`flex items-center gap-2 px-8 py-4 font-serif text-lg transition-colors border-b-2 ${tab === 'theories' ? 'border-primary text-primary font-bold bg-primary/5' : 'border-transparent text-muted-foreground hover:bg-muted/30'}`}
            onClick={() => setTab('theories')}
          >
            <BookOpen size={18} />
            Postulates ({theories?.length || 0})
          </button>
          <button 
            className={`flex items-center gap-2 px-8 py-4 font-serif text-lg transition-colors border-b-2 ${tab === 'stories' ? 'border-secondary text-secondary font-bold bg-secondary/5' : 'border-transparent text-muted-foreground hover:bg-muted/30'}`}
            onClick={() => setTab('stories')}
          >
            <Feather size={18} />
            Narratives ({completedStories.length})
          </button>
        </div>

        {tab === 'theories' && (
          <div className="space-y-6">
            {theoriesLoading && <p className="text-center font-serif text-muted-foreground animate-pulse">Dusting off the archives...</p>}
            
            {!theoriesLoading && theories?.length === 0 && (
              <div className="text-center py-24 bg-card/50 rounded border border-border/50">
                <p className="font-serif text-xl text-muted-foreground mb-4">The vault is empty.</p>
                <p className="font-sans text-sm text-muted-foreground">Return to the Theory chamber and begin your work.</p>
              </div>
            )}

            <div className="grid gap-6 columns-1">
              {theories?.map(theory => (
                <div key={theory.id} className="bg-card border border-border/60 p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="text-4xl font-serif text-primary">{theory.rating.score}</div>
                      <div>
                        {theory.rating.isGeniusLevel && <Badge variant="genius" className="mb-1">Genius Level</Badge>}
                        <div className="text-xs font-sans text-muted-foreground uppercase tracking-wider">
                          {format(new Date(theory.createdAt), 'MMM d, yyyy')}
                        </div>
                      </div>
                    </div>
                    {theory.subject && <Badge variant="outline">{theory.subject}</Badge>}
                  </div>
                  
                  <p className="font-serif text-lg mb-6 line-clamp-3 leading-relaxed border-l-2 border-primary/20 pl-4">{theory.theory}</p>
                  
                  <div className="bg-background p-4 rounded border border-border/40 font-sans text-sm text-foreground/80 italic">
                    <span className="font-bold not-italic mr-2">Verdict:</span> {theory.conclusion}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'stories' && (
          <div className="space-y-6">
            {storiesLoading && <p className="text-center font-serif text-muted-foreground animate-pulse">Unfurling scrolls...</p>}
            
            {!storiesLoading && completedStories.length === 0 && (
              <div className="text-center py-24 bg-card/50 rounded border border-border/50">
                <p className="font-serif text-xl text-muted-foreground mb-4">No narratives lie here.</p>
                <p className="font-sans text-sm text-muted-foreground">Weave a story to fill these halls.</p>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-6">
              {completedStories.map(story => (
                <div key={story.id} className="bg-card border border-border/60 p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-serif text-2xl font-bold line-clamp-2 pr-4">{story.title}</h3>
                    <div className="text-3xl font-serif text-secondary shrink-0">{story.rating?.score}</div>
                  </div>
                  
                  {story.rating?.isGeniusLevel && <Badge variant="genius" className="w-max mb-4">Genius Narrative</Badge>}
                  
                  <p className="font-serif text-base mb-6 line-clamp-4 leading-relaxed text-foreground/80 flex-1">
                    {story.content}
                  </p>
                  
                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-border/40">
                    <div className="text-xs font-sans text-muted-foreground uppercase tracking-wider">
                      {format(new Date(story.updatedAt), 'MMM d, yyyy')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
