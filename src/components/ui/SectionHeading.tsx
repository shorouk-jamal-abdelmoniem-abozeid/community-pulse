import type { ReactNode } from 'react';

interface Props { title: string; subtitle?: string; action?: ReactNode }

export default function SectionHeading({ title, subtitle, action }: Props) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h2 className="text-2xl font-bold text-forest-900 sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-2 text-forest-800/70">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
