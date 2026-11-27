export type Bilingual = { ar: string; en: string };

export type CategorySlug =
  | 'education' | 'healthcare' | 'environment' | 'transportation'
  | 'public-services' | 'infrastructure' | 'technology' | 'other';

export type NeedStatus = 'pending' | 'approved' | 'rejected' | 'under_review' | 'in_progress' | 'resolved';

export type UserRole = 'user' | 'admin';

/** Row of public.profiles (role is read-only in the UI; it can only be changed server-side). */
export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  governorate: string | null;
  bio: string | null;
  preferred_language: 'ar' | 'en';
  role: UserRole;
  created_at: string;
}

/** Row of public.categories (the columns the app reads). */
export interface Category {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
}

/** A row of public.needs with its category joined in (the columns the app reads in Stage 3). */
export interface Need {
  id: string;
  title: string;
  description: string;
  governorate: string; // stored as a governorate key, e.g. "cairo" (see utils/governorates.ts)
  city: string;
  status: NeedStatus;
  created_at: string;
  created_by: string;
  votes_count: number; // maintained by a database trigger on public.votes
  image_path: string | null; // path inside the public "need-images" storage bucket, e.g. "<user-id>/<file>.jpg"
  /** User-visible "note from the moderators". Only loaded by fetchNeedById (detail pages), never by the lists. */
  admin_note?: string | null;
  categories: Category | null;
}

/** What the "Submit a need" form sends to the database. */
export interface NewNeedInput {
  title: string;
  description: string;
  categoryId: string;
  governorate: string;
  city: string;
  imagePath?: string | null; // set after the optional image was uploaded to storage
}

/** The text fields shared by the "Submit a need" and "Edit a need" forms. */
export interface NeedFormValues {
  title: string;
  description: string;
  categoryId: string;
  governorate: string;
  city: string;
}

/** What to do with the photo when a need is saved: keep the stored one, delete it, or replace it with a new file. */
export type ImageChange = { kind: 'keep' } | { kind: 'remove' } | { kind: 'replace'; file: File };

/** Counters shown on the admin dashboard. */
export interface NeedStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  under_review: number;
  in_progress: number;
  resolved: number;
}

/** A row of public.comments plus the author's name (from the public_profiles view). */
export interface Comment {
  id: string;
  user_id: string;
  body: string;
  is_hidden: boolean; // hidden by an admin: only the author and admins can still see it
  created_at: string;
  updated_at: string;
  author: string | null;
}

// ---------- Stage 7: surveys, initiatives, notifications ----------

export type QuestionType = 'single_choice' | 'multiple_choice' | 'text';

export interface Survey {
  id: string;
  title: string;
  description: string | null;
  is_closed: boolean;
  results_public: boolean;
  ends_at: string | null;
}

export interface SurveyQuestion {
  id: string;
  text: string;
  question_type: QuestionType;
  position: number;
  is_required: boolean;
  survey_options: { id: string; text: string; position: number }[];
}

export type InitiativeStatus = 'planned' | 'active' | 'completed' | 'cancelled';

export interface Initiative {
  id: string;
  title: string;
  description: string;
  governorate: string | null;
  city: string | null;
  image_path: string | null;
  organizer: string;
  status: InitiativeStatus;
  created_at: string;
}

export interface AppNotification {
  id: string;
  type: 'need_approved' | 'need_rejected' | 'status_changed' | 'need_resolved' | 'comment_reply';
  is_read: boolean;
  created_at: string;
  need_id: string | null;
  needs: { id: string; title: string } | null;
}

// ---------- Contact messages (migration 014) ----------

export interface ContactMessage {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: string;
}
