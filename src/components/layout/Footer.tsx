import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { mainNav } from '../../utils/navigation';
import Container from '../ui/Container';
import Logo from './Logo';

export default function Footer() {
  const { t } = useTranslation();
  const link = 'text-sm text-cream-100/75 transition-colors hover:text-white';
  return (
    <footer className="mt-24 bg-forest-900 text-cream-100">
      <Container className="grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="max-w-sm space-y-4">
          <Logo light />
          <p className="text-sm leading-relaxed text-cream-100/75">{t('footer.tagline')}</p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-bold text-white">{t('footer.explore')}</h3>
          <ul className="space-y-2">
            {mainNav.map((n) => (
              <li key={n.key}><Link to={n.to} className={link}>{t(`nav.${n.key}`)}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-bold text-white">{t('footer.account')}</h3>
          <ul className="space-y-2">
            <li><Link to="/login" className={link}>{t('nav.login')}</Link></li>
            <li><Link to="/register" className={link}>{t('nav.register')}</Link></li>
          </ul>
        </div>
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-5 text-xs text-cream-100/65 sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer.disclaimer')}</p>
          <p>{t('footer.rights', { year: new Date().getFullYear() })}</p>
        </Container>
      </div>
    </footer>
  );
}
