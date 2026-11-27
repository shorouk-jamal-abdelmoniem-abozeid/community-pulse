import { Eye, ShieldCheck, Users, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Container from '../ui/Container';

const points: { key: 'transparent' | 'reviewed' | 'community'; icon: LucideIcon }[] = [
  { key: 'transparent', icon: Eye },
  { key: 'reviewed', icon: ShieldCheck },
  { key: 'community', icon: Users },
];

/** Static: what Community Pulse is. */
export default function AboutSection() {
  const { t } = useTranslation('home');
  return (
    <section className="py-20">
      <Container className="grid items-start gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <div>
          <h2 className="text-2xl font-bold text-forest-900 sm:text-3xl">{t('about.title')}</h2>
          <p className="mt-4 leading-relaxed text-forest-800/75">{t('about.text')}</p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          {points.map(({ key, icon: Icon }) => (
            <li key={key} className="flex gap-4 rounded-2xl border border-forest-800/10 bg-white p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-forest-700"><Icon className="h-5 w-5" aria-hidden /></span>
              <div>
                <h3 className="font-bold text-forest-900">{t(`about.points.${key}.title`)}</h3>
                <p className="mt-1 text-sm leading-relaxed text-forest-800/70">{t(`about.points.${key}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
