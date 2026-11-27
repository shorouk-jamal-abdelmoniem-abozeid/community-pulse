import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import AuthCard from '../../components/auth/AuthCard';
import SupabaseSetupNotice from '../../components/auth/SupabaseSetupNotice';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import FormField from '../../components/ui/FormField';
import { useAuth } from '../../hooks/useAuth';
import { signIn } from '../../services/authService';

// Messages are translation keys (namespace "auth") resolved at render time so they follow the active language.
const schema = z.object({
  email: z.string().trim().min(1, 'errors.emailRequired').email('errors.emailInvalid'),
  password: z.string().min(1, 'errors.passwordRequired'),
});
type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const { t } = useTranslation('auth');
  const { configured, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/profile';
  const [formError, setFormError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
  });

  if (!configured) return <SupabaseSetupNotice />;
  if (user) return <Navigate to={from} replace />;

  const onSubmit = async ({ email, password }: FormValues) => {
    setFormError(null);
    try {
      const { error } = await signIn(email, password);
      if (error) setFormError(error);
      else navigate(from, { replace: true });
    } catch {
      setFormError('errors.generic');
    }
  };
  const msg = (key?: string) => (key ? t(key) : undefined);

  return (
    <AuthCard
      title={t('login.title')}
      subtitle={t('login.subtitle')}
      footer={<>{t('login.noAccount')} <Link to="/register" className="font-bold text-forest-800 underline-offset-4 hover:text-accent-700 hover:underline">{t('login.registerLink')}</Link></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {formError && <Alert variant="error">{t(formError)}</Alert>}
        <FormField label={t('fields.email')} type="email" autoComplete="email" placeholder="name@example.com" error={msg(errors.email?.message)} {...register('email')} />
        <FormField label={t('fields.password')} type="password" autoComplete="current-password" showLabel={t('fields.showPassword')} hideLabel={t('fields.hidePassword')} error={msg(errors.password?.message)} {...register('password')} />
        <div className="text-end">
          <Link to="/forgot-password" className="text-sm font-semibold text-forest-800 hover:text-accent-700">{t('login.forgot')}</Link>
        </div>
        <Button type="submit" size="lg" className="w-full">
          {isSubmitting ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('login.submitting')}</> : t('login.submit')}
        </Button>
      </form>
    </AuthCard>
  );
}
