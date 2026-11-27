import type { ReactNode } from 'react';
import Container from '../ui/Container';

export default function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <Container className="flex justify-center py-12 sm:py-16">
      <div className="w-full max-w-md animate-fade-up">
        <div className="rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card sm:p-8">
          <h1 className="text-2xl font-extrabold text-forest-900">{title}</h1>
          {subtitle && <p className="mt-2 text-forest-800/70">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <p className="mt-5 text-center text-sm text-forest-800/75">{footer}</p>}
      </div>
    </Container>
  );
}
