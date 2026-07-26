import { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Package, CheckCircle, AlertCircle, Loader2, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/auth';

const ADMIN_TOKEN = 'xelium_admin_2025';

export default function Admin() {
  const { logout } = useAuth();
  const [status, setStatus] = useState<'idle' | 'building' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleBuildAndDownload = async () => {
    setStatus('building');
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/build-and-download', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': ADMIN_TOKEN,
        },
        body: JSON.stringify({ token: ADMIN_TOKEN }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.details ?? data.error ?? 'Build failed');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'xelium-web.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus('success');
    } catch (err: any) {
      setErrorMsg(err.message ?? 'Unknown error');
      setStatus('error');
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-card border border-border rounded-lg shadow-xl p-8 space-y-6"
      >
        {/* Header */}
        <div className="text-center space-y-2">
          <Package size={40} className="mx-auto text-primary" strokeWidth={1.2} />
          <h1 className="font-cursive text-4xl text-foreground">Admin Vault</h1>
          <p className="font-serif text-sm text-muted-foreground">Xelium internal controls</p>
        </div>

        <div className="border-t border-border/50" />

        {/* Build & Download */}
        <div className="space-y-3">
          <h2 className="font-serif text-lg text-foreground font-semibold">Export Website</h2>
          <p className="font-serif text-sm text-muted-foreground">
            Builds the Xelium web app as a static site and downloads a ZIP ready for Netlify deployment.
          </p>

          <button
            onClick={handleBuildAndDownload}
            disabled={status === 'building'}
            className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-primary text-primary-foreground rounded-md font-serif text-base hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {status === 'building' ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Building… this may take ~30 seconds
              </>
            ) : (
              <>
                <Download size={18} />
                Build & Download xelium-web.zip
              </>
            )}
          </button>

          {status === 'success' && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 text-green-700 font-serif text-sm bg-green-50 border border-green-200 rounded-md px-4 py-3"
            >
              <CheckCircle size={16} />
              ZIP downloaded. Drag the file into Netlify to deploy.
            </motion.div>
          )}

          {status === 'error' && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-2 text-red-700 font-serif text-sm bg-red-50 border border-red-200 rounded-md px-4 py-3"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </motion.div>
          )}
        </div>

        <div className="border-t border-border/50" />

        {/* Netlify instructions */}
        <div className="space-y-2">
          <h2 className="font-serif text-sm font-semibold text-muted-foreground uppercase tracking-wider">Deploy to Netlify</h2>
          <ol className="font-serif text-sm text-muted-foreground space-y-1 list-decimal list-inside">
            <li>Download the ZIP above</li>
            <li>Go to <span className="text-primary">netlify.com</span> → Sites</li>
            <li>Drag the ZIP onto the deploy drop zone</li>
            <li>Your site is live</li>
          </ol>
        </div>

        <div className="border-t border-border/50" />

        <button
          onClick={logout}
          className="flex items-center gap-2 text-muted-foreground hover:text-destructive transition-colors font-serif text-sm w-full"
        >
          <LogOut size={14} />
          Sign out
        </button>
      </motion.div>
    </div>
  );
}
