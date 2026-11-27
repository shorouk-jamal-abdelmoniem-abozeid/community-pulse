import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, MailCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import AuthCard from '../../components/auth/AuthCard';
import SupabaseSetupNotice from '../../components/auth/SupabaseSetupNotice';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import FormField from '../../components/ui/FormField';
import { useAuth } from '../../hooks/useAuth';
import { signUp } from '../../services/authService';

const schema = z
  .object({
    fullName: z.string().trim().min(1, 'errors.nameRequired').min(2, 'errors.nameShort').max(100, 'errors.nameLong'),
    email: z.string().trim().min(1, 'errors.emailRequired').email('errors.emailInvalid'),
    password: z.string().min(8, 'errors.passwordShort').max(72, 'errors.passwordLong')
      .regex(/\p{L}/u, 'errors.passwordWeak').regex(/\d/, 'errors.passwordWeak'),
    confirmPassword: z.string().min(1, 'errors.confirmRequired'),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'errors.passwordMismatch' });
type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const { t, i18n } = useTranslation('auth');
  const { configured, user } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
  });

  if (!configured) return <SupabaseSetupNotice />;
  if (user) return <Navigate to="/profile" replace />;

  const onSubmit = async ({ fullName, email, password }: FormValues) => {
    setFormError(null);
    try {
      const result = await signUp({ fullName, email, password, language: i18n.language === 'en' ? 'en' : 'ar' });
      if (result.error) setFormError(result.error);
      else if (result.needsEmailConfirmation) setConfirmEmail(email);
      // otherwise a session now exists and this component redirects to /profile via the `user` check above
    } catch {
      setFormError('errors.generic');
    }
  };
  const msg = (key?: string) => (key ? t(key) : undefined);

  if (confirmEmail) {
    return (
      <AuthCard title={t('register.checkEmail.title')}>
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-100 text-forest-700"><MailCheck className="h-7 w-7" aria-hidden /></span>
          <p className="text-forest-800/80">{t('register.checkEmail.text', { email: confirmEmail })}</p>
          <Button to="/login" variant="outline" className="w-full">{t('register.checkEmail.toLogin')}</Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={t('register.title')}
      subtitle={t('register.subtitle')}
      footer={<>{t('register.haveAccount')} <Link to="/login" className="font-bold text-forest-800 underline-offset-4 hover:text-accent-700 hover:underline">{t('register.loginLink')}</Link></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {formError && <Alert variant="error">{t(formError)}</Alert>}
        <FormField label={t('fields.fullName')} autoComplete="name" error={msg(errors.fullName?.message)} {...register('fullName')} />
        <FormField label={t('fields.email')} type="email" autoComplete="email" placeholder="name@example.com" error={msg(errors.email?.message)} {...register('email')} />
        <FormField label={t('fields.password')} type="password" autoComplete="new-password" hint={t('register.passwordHint')} showLabel={t('fields.showPassword')} hideLabel={t('fields.hidePassword')} error={msg(errors.password?.message)} {...register('password')} />
        <FormField label={t('fields.confirmPassword')} type="password" autoComplete="new-password" showLabel={t('fields.showPassword')} hideLabel={t('fields.hidePassword')} error={msg(errors.confirmPassword?.message)} {...register('confirmPassword')} />
        <Button type="submit" size="lg" className="w-full">
          {isSubmitting ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('register.submitting')}</> : t('register.submit')}
        </Button>
      </form>
    </AuthCard>
  );
}
