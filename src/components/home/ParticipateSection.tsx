import { ArrowRight, ClipboardList, Megaphone, Sprout, ThumbsUp, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Container from '../ui/Container';
import SectionHeading from '../ui/SectionHeading';

const ways: { key: 'submit' | 'support' | 'initiatives' | 'surveys'; to: string; icon: LucideIcon }[] = [
  { key: 'submit', to: '/submit', icon: Megaphone },
  { key: 'support', to: '/needs', icon: ThumbsUp },
  { key: 'initiatives', to: '/initiatives', icon: Sprout },
  { key: 'surveys', to: '/surveys', icon: ClipboardList },
];

/** Static: the ways a user can take part. */
export default function ParticipateSection() {
  const { t } = useTranslation('home');
  return (
    <section className="bg-cream-200/60 py-20">
      <Container>
        <SectionHeading title={t('participate.title')} subtitle={t('participate.subtitle')} />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ways.map(({ key, to, icon: Icon }) => (
            <li key={key}>
              <Link to={to} className="group flex h-full flex-col rounded-2xl border border-forest-800/10 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-sage-400 hover:shadow-card">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sage-100 text-forest-700 transition-colors group-hover:bg-forest-800 group-hover:text-cream-50"><Icon className="h-5 w-5" aria-hidden /></span>
                <h3 className="mt-4 font-bold text-forest-900">{t(`participate.ways.${key}.title`)}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-forest-800/70">{t(`participate.ways.${key}.text`)}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-forest-800 group-hover:text-accent-700">
                  {t(`participate.ways.${key}.cta`)} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
