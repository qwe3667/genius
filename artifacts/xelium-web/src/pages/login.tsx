import React, { useState } from 'react';
import { useAuth } from '../contexts/auth';
import { useLoginUser, useRegisterUser } from '@workspace/api-client-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Feather } from 'lucide-react';
import { updateProfileActivity } from '@/lib/firebase-queries';

const loginSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(5, "Password must be at least 5 characters"),
});

const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  displayName: z.string().min(2, "Display name must be at least 2 characters"),
});

export default function Login() {
  const [isRegistering, setIsRegistering] = useState(false);
  const { login: setAuthUser } = useAuth();
  const { toast } = useToast();

  const loginMutation = useLoginUser();
  const registerMutation = useRegisterUser();

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: '', password: '', displayName: '' },
  });

  const ADMIN_PASS = 'xelium_admin_2025';

  const onLoginSubmit = (data: z.infer<typeof loginSchema>) => {
    // Hidden admin shortcut — bypasses the API
    if (data.username === 'admin' && data.password === ADMIN_PASS) {
      setAuthUser({ userId: 'admin', username: 'admin', displayName: 'Administrator', token: 'admin' });
      return;
    }
    loginMutation.mutate(
      { data },
      {
        onSuccess: (res) => {
          setAuthUser(res);
          toast({ title: 'Welcome back, scholar.' });
        },
        onError: () => {
          toast({ title: 'Invalid credentials.', variant: 'destructive' });
        },
      }
    );
  };

  const onRegisterSubmit = (data: z.infer<typeof registerSchema>) => {
    registerMutation.mutate(
      { data },
      {
        onSuccess: async (res) => {
          // Init profile in Firebase
          await updateProfileActivity(res.userId, res.displayName);
          setAuthUser(res);
          toast({ title: 'Your intellectual journey begins.' });
        },
        onError: () => {
          toast({ title: 'Registration failed.', variant: 'destructive' });
        },
      }
    );
  };

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background selection:bg-primary/20 relative p-4">
      <div className="fixed inset-0 pointer-events-none opacity-[0.03] mix-blend-multiply" 
           style={{ backgroundImage: 'url("https://www.transparenttextures.com/patterns/paper.png")' }}></div>
      
      <div className="w-full max-w-md bg-card/60 backdrop-blur-sm p-8 md:p-12 rounded-lg border border-border shadow-xl relative z-10">
        <div className="flex justify-center mb-6 text-primary">
          <Feather size={48} strokeWidth={1} />
        </div>
        <h1 className="text-5xl font-cursive text-center text-foreground mb-2">Xelium</h1>
        <p className="text-center font-serif text-muted-foreground mb-8">The private training ground for brilliant minds.</p>

        <div className="flex gap-4 mb-8 justify-center border-b border-border/50 pb-4">
          <button 
            className={`font-serif text-lg transition-colors ${!isRegistering ? 'text-primary font-bold' : 'text-muted-foreground'}`}
            onClick={() => setIsRegistering(false)}
          >
            Enter Vault
          </button>
          <span className="text-border">|</span>
          <button 
            className={`font-serif text-lg transition-colors ${isRegistering ? 'text-primary font-bold' : 'text-muted-foreground'}`}
            onClick={() => setIsRegistering(true)}
          >
            Begin Journey
          </button>
        </div>

        <div className="relative min-h-[300px]">
          <AnimatePresence mode="wait">
            {!isRegistering ? (
              <motion.div
                key="login"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0"
              >
                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-6">
                    <FormField
                      control={loginForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-serif">Scholar ID (Username)</FormLabel>
                          <FormControl>
                            <Input placeholder="username" {...field} className="bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={loginForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-serif">Passphrase</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="••••••" {...field} className="bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full text-lg" disabled={loginMutation.isPending}>
                      {loginMutation.isPending ? 'Authenticating...' : 'Enter'}
                    </Button>
                  </form>
                </Form>
              </motion.div>
            ) : (
              <motion.div
                key="register"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0"
              >
                <Form {...registerForm}>
                  <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-6">
                    <FormField
                      control={registerForm.control}
                      name="displayName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-serif">Moniker (Display Name)</FormLabel>
                          <FormControl>
                            <Input placeholder="Aristotle" {...field} className="bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={registerForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-serif">Scholar ID (Username)</FormLabel>
                          <FormControl>
                            <Input placeholder="aristotle_384" {...field} className="bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={registerForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="font-serif">Passphrase</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="••••••" {...field} className="bg-background" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full text-lg" disabled={registerMutation.isPending}>
                      {registerMutation.isPending ? 'Inscribing...' : 'Register'}
                    </Button>
                  </form>
                </Form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
