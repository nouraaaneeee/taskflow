import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { isSupabaseConfigured } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LayoutGrid, Loader2, Mail, Lock, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { z } from 'zod';

const authSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
});

function getNetworkErrorMessage(): string {
  if (!isSupabaseConfigured) {
    return 'Configuration Supabase manquante. Ajoutez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY (ou VITE_SUPABASE_PUBLISHABLE_KEY) dans le fichier .env à la racine, puis redémarrez le serveur (npm run dev).';
  }
  return 'Impossible de joindre Supabase. Vérifiez votre connexion internet et que le projet n\'est pas en pause : supabase.com/dashboard → votre projet → Restore project.';
}

export default function Auth() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const { user, signIn, signUp, resendConfirmation } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const validate = () => {
    const result = authSchema.safeParse({ email, password });
    if (!result.success) {
      const fieldErrors: { email?: string; password?: string } = {};
      result.error.errors.forEach((err) => {
        if (err.path[0] === 'email') fieldErrors.email = err.message;
        if (err.path[0] === 'password') fieldErrors.password = err.message;
      });
      setErrors(fieldErrors);
      return false;
    }
    setErrors({});
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;

    setLoading(true);

    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password);
        if (error) {
          if (error.message.includes('Email not confirmed')) {
            const { error: resendError } = await resendConfirmation(email);
            if (resendError && !resendError.message.toLowerCase().includes('rate limit')) {
              toast.error(`Votre email n'est pas confirmé et le renvoi a échoué: ${resendError.message}`);
            } else {
              toast.error(
                "Votre email n'est pas encore confirmé. Un nouveau lien de confirmation vient d'être envoyé (vérifiez aussi les spams)."
              );
            }
          } else if (error.message.includes('Invalid login credentials')) {
            toast.error(
              'Email ou mot de passe incorrect. Si vous venez de créer le compte, vérifiez votre boîte mail (et les spams) et cliquez sur le lien de confirmation avant de vous connecter.'
            );
          } else if (error.message === 'Failed to fetch' || error.message.includes('fetch')) {
            toast.error(getNetworkErrorMessage());
          } else {
            toast.error(error.message);
          }
        } else {
          toast.success('Connexion réussie !');
        }
      } else {
        const { error, needsEmailConfirmation } = await signUp(email, password);
        if (error) {
          if (error.message.includes('already registered')) {
            toast.error('Cet email est déjà utilisé');
          } else if (error.message === 'Failed to fetch' || error.message.includes('fetch')) {
            toast.error(getNetworkErrorMessage());
          } else {
            toast.error(error.message);
          }
        } else {
          if (needsEmailConfirmation) {
            const { error: resendError } = await resendConfirmation(email);
            if (resendError && !resendError.message.toLowerCase().includes('rate limit')) {
              toast.error(
                `Compte créé mais le renvoi de l'email de confirmation a échoué: ${resendError.message}`
              );
            } else {
              toast.success(
                'Compte créé ! Un email de confirmation a été envoyé (et renvoyé). Vérifiez votre boîte de réception et les spams.'
              );
            }
          } else {
            toast.success('Compte créé et connecté !');
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inattendue';
      if (message === 'Failed to fetch' || message.includes('fetch')) {
        toast.error(getNetworkErrorMessage());
      } else {
        toast.error(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary p-12 flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary-foreground/20 backdrop-blur">
              <LayoutGrid className="h-7 w-7 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-2xl text-primary-foreground">TaskFlow</span>
          </div>
        </div>

        <div className="space-y-6">
          <h1 className="font-display text-4xl font-bold text-primary-foreground leading-tight">
            Organisez vos projets avec simplicité et élégance
          </h1>
          <p className="text-lg text-primary-foreground/80">
            Un tableau Kanban minimaliste pour gérer vos tâches efficacement.
          </p>
        </div>

        <div className="flex items-center gap-4">
          
          <p className="text-sm text-primary-foreground/70">
            Rejoignez des milliers d'utilisateurs
          </p>
        </div>
      </div>

      {/* Right Panel - Auth Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
              <LayoutGrid className="h-6 w-6" />
            </div>
            <span className="font-display font-bold text-xl">TaskFlow</span>
          </div>

          <div className="text-center">
            <h2 className="font-display text-2xl font-bold text-foreground">
              {mode === 'login' ? 'Bon retour !' : 'Créer un compte'}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {mode === 'login'
                ? 'Connectez-vous pour accéder à vos tâches'
                : 'Inscrivez-vous pour commencer à organiser vos projets'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="vous@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={cn('pl-9', errors.email && 'border-destructive')}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cn('pl-9', errors.password && 'border-destructive')}
                />
              </div>
              {errors.password && (
                <p className="text-xs text-destructive">{errors.password}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  {mode === 'login' ? 'Se connecter' : "S'inscrire"}
                  <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </form>

          <div className="text-center">
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              className="text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              {mode === 'login'
                ? "Pas encore de compte ? S'inscrire"
                : 'Déjà un compte ? Se connecter'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
