import type { Survey, SurveyQuestion } from '../types';
import { client } from './needsService';

// RLS + triggers (migrations 002, 003, 008) decide who may see and answer a survey; this file only calls the API.

const SURVEY_COLUMNS = 'id, title, description, is_closed, results_public, ends_at';

/** A survey is closed when an admin closed it or its closing date has passed. */
export function isSurveyClosed(s: Pick<Survey, 'is_closed' | 'ends_at'>): boolean {
  return s.is_closed || (s.ends_at !== null && new Date(s.ends_at) < new Date());
}

export async function fetchSurveys(): Promise<Survey[]> {
  const { data, error } = await client().from('surveys').select(SURVEY_COLUMNS).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Survey[];
}

export async function fetchSurvey(id: string): Promise<{ survey: Survey; questions: SurveyQuestion[] } | null> {
  const { data, error } = await client().from('surveys').select(SURVEY_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { data: qs, error: qError } = await client()
    .from('survey_questions')
    .select('id, text, question_type, position, is_required, survey_options(id, text, position)')
    .eq('survey_id', id)
    .order('position');
  if (qError) throw qError;
  const questions = ((qs ?? []) as unknown as SurveyQuestion[]).map((q) => ({
    ...q,
    survey_options: [...q.survey_options].sort((a, b) => a.position - b.position),
  }));
  return { survey: data as unknown as Survey, questions };
}

/** RLS only lets users read their own responses, so this answers "did *I* already take this survey?". */
export async function hasParticipated(surveyId: string, userId: string): Promise<boolean> {
  const { count, error } = await client()
    .from('survey_responses')
    .select('id', { count: 'exact', head: true })
    .eq('survey_id', surveyId)
    .eq('user_id', userId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

export interface SurveyAnswer {
  questionId: string;
  optionId?: string;
  text?: string;
}

/** Saves all answers in ONE request (one transaction): either everything is saved or nothing. */
export async function submitSurvey(surveyId: string, userId: string, answers: SurveyAnswer[]): Promise<void> {
  const rows = answers.map((a) => ({
    survey_id: surveyId,
    question_id: a.questionId,
    option_id: a.optionId ?? null,
    text_answer: a.text ?? null,
    user_id: userId,
  }));
  const { error } = await client().from('survey_responses').insert(rows);
  if (error) throw error;
}

/** Votes per option. The database function returns nothing until the user took part or the survey is closed. */
export async function fetchSurveyResults(surveyId: string): Promise<Map<string, number>> {
  const { data, error } = await client().rpc('get_survey_results', { p_survey_id: surveyId });
  if (error) throw error;
  const counts = new Map<string, number>();
  for (const r of (data ?? []) as unknown as { option_id: string; response_count: number }[]) counts.set(r.option_id, Number(r.response_count));
  return counts;
}
