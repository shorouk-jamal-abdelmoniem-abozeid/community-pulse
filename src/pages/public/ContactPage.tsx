import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Clock, Loader2, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import FormField from '../../components/ui/FormField';
import TextAreaField from '../../components/ui/TextAreaField';
import { useAuth } from '../../hooks/useAuth';
import { sendContactMessage } from '../../services/contactService';
import { errorDetail } from '../../utils/errors';

// Limits match the CHECK constraints of migration 014. Messages are translation keys (namespace "contact").
const schema = z.object({
  name: z.string().trim().min(1, 'errors.nameRequired').min(2, 'errors.nameShort').max(100, 'errors.nameLong'),
  email: z.string().trim().min(1, 'errors.emailRequired').email('errors.emailInvalid').max(254, 'errors.emailInvalid'),
  subject: z.string().trim().min(1, 'errors.subjectRequired').min(3, 'errors.subjectShort').max(150, 'errors.subjectLong'),
  message: z.string().trim().min(1, 'errors.messageRequired').min(10, 'errors.messageShort').max(3000, 'errors.messageLong'),
});
type FormValues = z.infer<typeof schema>;

/** Maps a failed request to a friendly translation key. */
function failureKey(err: unknown): string {
  const { code, message } = (err ?? {}) as { code?: string; message?: string };
  if (code === '42501') return 'errors.permission';
  if (code === '23514') return 'errors.invalid';
  if (/failed to fetch|network/i.test(message ?? '')) return 'errors.network';
  return 'errors.generic';
}

export default function ContactPage() {
  const { t } = useTranslation('contact');
  const { configured, user, profile } = useAuth();
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    // Logged-in users get their details pre-filled (they can still edit them).
    defaultValues: { name: profile?.full_name ?? '', email: user?.email ?? '', subject: '', message: '' },
  });
  const msg = (key?: string) => (key ? t(key) : undefined);

  const onSubmit = async (values: FormValues) => {
    setFormError(null);
    setSent(false);
    try {
      await sendContactMessage(values);
      setSent(true);
      reset({ ...values, subject: '', message: '' }); // keep name and email for a follow-up message
    } catch (err: unknown) {
      console.error('[Community Pulse] Failed to send the contact message:', err);
      setFormError(failureKey(err));
      if (import.meta.env.DEV) console.error(errorDetail(err));
    }
  };

  return (
    <Container className="py-12 sm:py-16">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
        <div>
          <h1 className="text-3xl font-extrabold text-forest-900 sm:text-4xl">{t('title')}</h1>
          <p className="mt-4 text-lg leading-relaxed text-forest-800/75">{t('welcome')}</p>
          <ul className="mt-8 space-y-4">
            <li className="flex gap-4 rounded-2xl border border-forest-800/10 bg-white p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-forest-700"><Mail className="h-5 w-5" aria-hidden /></span>
              <div><h2 className="font-bold text-forest-900">{t('info.write.title')}</h2><p className="mt-1 text-sm leading-relaxed text-forest-800/70">{t('info.write.text')}</p></div>
            </li>
            <li className="flex gap-4 rounded-2xl border border-forest-800/10 bg-white p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-forest-700"><Clock className="h-5 w-5" aria-hidden /></span>
              <div><h2 className="font-bold text-forest-900">{t('info.reply.title')}</h2><p className="mt-1 text-sm leading-relaxed text-forest-800/70">{t('info.reply.text')}</p></div>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card sm:p-8">
          {!configured ? (
            <Alert variant="info">{t('setup')}</Alert>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
              {sent && <Alert variant="success">{t('success')}</Alert>}
              {formError && <Alert variant="error">{t(formError)}</Alert>}
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label={t('fields.name')} autoComplete="name" error={msg(errors.name?.message)} {...register('name')} />
                <FormField label={t('fields.email')} type="email" autoComplete="email" placeholder="name@example.com" error={msg(errors.email?.message)} {...register('email')} />
              </div>
              <FormField label={t('fields.subject')} error={msg(errors.subject?.message)} {...register('subject')} />
              <TextAreaField label={t('fields.message')} rows={6} error={msg(errors.message?.message)} {...register('message')} />
              <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={isSubmitting}>
                {isSubmitting ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {t('sending')}</> : t('send')}
              </Button>
            </form>
          )}
        </div>
      </div>
    </Container>
  );
}
