import { CheckCircle2, Megaphone, ThumbsUp, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Container from '../ui/Container';
import SectionHeading from '../ui/SectionHeading';

const steps: { n: '1' | '2' | '3'; icon: LucideIcon }[] = [
  { n: '1', icon: Megaphone },
  { n: '2', icon: ThumbsUp },
  { n: '3', icon: CheckCircle2 },
];

export default function HowItWorks() {
  const { t } = useTranslation('home');
  return (
    <section className="py-20">
      <Container>
        <SectionHeading title={t('how.title')} subtitle={t('how.subtitle')} />
        <ol className="grid gap-6 md:grid-cols-3">
          {steps.map(({ n, icon: Icon }) => (
            <li key={n} className="relative rounded-2xl border border-forest-800/10 bg-white p-7">
              <span className="absolute end-6 top-5 text-5xl font-extrabold text-sage-200" aria-hidden>{n}</span>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-800 text-cream-50"><Icon className="h-6 w-6" aria-hidden /></span>
              <h3 className="mt-5 text-xl font-bold text-forest-900">{t(`how.steps.${n}.title`)}</h3>
              <p className="mt-2 leading-relaxed text-forest-800/70">{t(`how.steps.${n}.text`)}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
