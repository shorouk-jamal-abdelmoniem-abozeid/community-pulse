import { ArrowRight, Compass, Eye, FileText, ListChecks, Megaphone, ShieldCheck, Target, TrendingUp, Users, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import SectionHeading from '../../components/ui/SectionHeading';

const goals: { key: 'voice' | 'participation' | 'tracking' | 'decisions'; icon: LucideIcon }[] = [
  { key: 'voice', icon: Megaphone },
  { key: 'participation', icon: Users },
  { key: 'tracking', icon: ListChecks },
  { key: 'decisions', icon: TrendingUp },
];
const steps: { key: 'submit' | 'review' | 'participate' | 'track'; icon: LucideIcon }[] = [
  { key: 'submit', icon: FileText },
  { key: 'review', icon: ShieldCheck },
  { key: 'participate', icon: Users },
  { key: 'track', icon: Compass },
];

/** /about: static page explaining the platform. */
export default function AboutPage() {
  const { t } = useTranslation('about');
  return (
    <>
      <section className="bg-cream-200/60">
        <Container className="max-w-4xl py-14 text-center sm:py-20">
          <span className="inline-flex items-center gap-2 rounded-full bg-sage-100 px-3 py-1 text-sm font-semibold text-forest-700">
            <span className="h-2 w-2 rounded-full bg-accent-500" aria-hidden /> {t('eyebrow')}
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.3] text-forest-900 sm:text-5xl">{t('title')}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-forest-800/75">{t('idea')}</p>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container className="grid gap-6 md:grid-cols-2">
          {([['vision', Eye], ['mission', Target]] as const).map(([key, Icon]) => (
            <div key={key} className="rounded-2xl border border-forest-800/10 bg-white p-7 shadow-card">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-800 text-cream-50"><Icon className="h-6 w-6" aria-hidden /></span>
              <h2 className="mt-5 text-2xl font-bold text-forest-900">{t(`${key}.title`)}</h2>
              <p className="mt-3 leading-relaxed text-forest-800/75">{t(`${key}.text`)}</p>
            </div>
          ))}
        </Container>
      </section>

      <section className="bg-cream-200/60 py-16 sm:py-20">
        <Container>
          <SectionHeading title={t('goals.title')} subtitle={t('goals.subtitle')} />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {goals.map(({ key, icon: Icon }) => (
              <li key={key} className="rounded-2xl border border-forest-800/10 bg-white p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sage-100 text-forest-700"><Icon className="h-5 w-5" aria-hidden /></span>
                <h3 className="mt-4 font-bold text-forest-900">{t(`goals.items.${key}.title`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-forest-800/70">{t(`goals.items.${key}.text`)}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <SectionHeading title={t('how.title')} subtitle={t('how.subtitle')} />
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ key, icon: Icon }, i) => (
              <li key={key} className="relative rounded-2xl border border-forest-800/10 bg-white p-6">
                <span className="absolute end-5 top-4 text-4xl font-extrabold text-sage-200" aria-hidden>{(i + 1).toLocaleString(t('numberLocale'))}</span>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-800 text-cream-50"><Icon className="h-5 w-5" aria-hidden /></span>
                <h3 className="mt-4 font-bold text-forest-900">{t(`how.steps.${key}.title`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-forest-800/70">{t(`how.steps.${key}.text`)}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-forest-800/60">{t('independent')}</p>
        </Container>
      </section>

      <section className="pb-4">
        <Container>
          <div className="rounded-3xl bg-forest-800 px-6 py-12 text-center text-cream-50 sm:px-12">
            <h2 className="text-2xl font-extrabold sm:text-3xl">{t('cta.title')}</h2>
            <p className="mx-auto mt-3 max-w-xl text-cream-100/80">{t('cta.text')}</p>
            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Button to="/submit" variant="accent" size="lg">{t('cta.primary')}</Button>
              <Button to="/needs" variant="light" size="lg">{t('cta.secondary')} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden /></Button>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
