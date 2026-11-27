import { Bus, Building2, Construction, Cpu, GraduationCap, HeartPulse, Leaf, Shapes, type LucideIcon } from 'lucide-react';
import type { CategorySlug } from '../types';

export const categoryIcons: Record<CategorySlug, LucideIcon> = {
  education: GraduationCap,
  healthcare: HeartPulse,
  environment: Leaf,
  transportation: Bus,
  'public-services': Building2,
  infrastructure: Construction,
  technology: Cpu,
  other: Shapes,
};

export const categorySlugs = Object.keys(categoryIcons) as CategorySlug[];
