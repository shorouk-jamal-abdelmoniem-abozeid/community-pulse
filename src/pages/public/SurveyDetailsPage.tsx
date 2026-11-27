import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, FileQuestion, Loader2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Container from '../../components/ui/Container';
import StateMessage from '../../components/ui/StateMessage';
import { useAuth } from '../../hooks/useAuth';
import { useLocalized } from '../../hooks/useLocalized';
import {
  fetchSurvey, fetchSurveyResults, hasParticipated, isSurveyClosed, submitSurvey, type SurveyAnswer,
} from '../../services/surveysService';
import type { Survey, SurveyQuestion } from '../../types';
import { errorDetail, errorKey } from '../../utils/errors';
import { formatDate } from '../../utils/format';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function SurveyDetailsPage() {
  const { t } = useTranslation('community');
  const { t: tn } = useTranslation('needs');
  const { id = '' } = useParams();
  const { configured, user } = useAuth();
  const { lang } = useLocalized();
  const userId = user?.id;

  const [loaded, setLoaded] = useState<{ survey: Survey; questions: SurveyQuestion[] } | null | undefined>(undefined); // undefined = loading
  const [loadError, setLoadError] = useState<string | null>(null);
  const [participated, setParticipated] = useState(false);
  const [results, setResults] = useState<Map<string, number> | null>(null);
  // answers: questionId -> option ids (choice questions) ; texts: questionId -> text
  const [chosen, setChosen] = useState<Record<string, string[]>>({});
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    if (!configured) return;
    if (!UUID.test(id)) return setLoaded(null);
    let active = true;
    (async () => {
      try {
        const found = await fetchSurvey(id);
        if (!active) return;
        setLoaded(found);
        if (found && userId) setParticipated(await hasParticipated(id, userId));
        if (found) setResults(await fetchSurveyResults(id)); // empty until the user took part or the survey closed (database rule)
      } catch (err: unknown) {
        console.error('[Community Pulse] Failed to load survey:', err);
        if (active) setLoadError(errorDetail(err));
      }
    })();
    return () => {
      active = false;
    };
  }, [configured, id, userId]);

  const back = <Link to="/surveys" className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-800 hover:text-accent-700"><ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden /> {t('surveys.back')}</Link>;

  if (loadError !== null) return <Container className="max-w-3xl py-12"><div className="mb-6">{back}</div><Alert variant="error">{t('loadError')}{import.meta.env.DEV && <span dir="ltr" className="mt-1 block font-mono text-xs">{loadError}</span>}</Alert></Container>;
  if (!configured || loaded === undefined) return <Container className="flex min-h-[40vh] items-center justify-center gap-3 text-forest-800/70"><span role="status" className="flex items-center gap-3"><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {configured ? t('loading') : t('setup')}</span></Container>;
  if (loaded === null) return <Container className="max-w-3xl py-12"><div className="mb-6">{back}</div><StateMessage icon={FileQuestion} title={t('surveys.notFound.title')} text={t('surveys.notFound.text')} /></Container>;

  const { survey, questions } = loaded;
  const closed = isSurveyClosed(survey);
  const canAnswer = !closed && !participated;
  const hasResults = results !== null && results.size > 0;

  function toggle(q: SurveyQuestion, optionId: string) {
    setChosen((c) => {
      const current = c[q.id] ?? [];
      if (q.question_type === 'single_choice') return { ...c, [q.id]: [optionId] };
      return { ...c, [q.id]: current.includes(optionId) ? current.filter((x) => x !== optionId) : [...current, optionId] };
    });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setMessage(null);
    const answers: SurveyAnswer[] = [];
    for (const q of questions) {
      if (q.question_type === 'text') {
        const text = (texts[q.id] ?? '').trim();
        if (text.length > 2000) return setMessage({ type: 'error', text: t('surveys.textTooLong') });
        if (text) answers.push({ questionId: q.id, text });
        else if (q.is_required) return setMessage({ type: 'error', text: t('surveys.answerRequired') });
      } else {
        const ids = chosen[q.id] ?? [];
        if (ids.length === 0 && q.is_required) return setMessage({ type: 'error', text: t('surveys.answerRequired') });
        ids.forEach((optionId) => answers.push({ questionId: q.id, optionId }));
      }
    }
    if (answers.length === 0) return setMessage({ type: 'error', text: t('surveys.answerRequired') });

    setBusy(true);
    try {
      await submitSurvey(survey.id, userId, answers);
      setParticipated(true);
      setResults(await fetchSurveyResults(survey.id));
      setMessage({ type: 'success', text: t('surveys.thanks') });
    } catch (err: unknown) {
      console.error('[Community Pulse] Survey submit failed:', err);
      const code = (err as { code?: string } | null)?.code;
      if (code === '23505' || code === '42501') setParticipated(code === '23505'); // already taken (or no longer open)
      setMessage({ type: 'error', text: code === '23505' || code === '42501' ? t('surveys.alreadyRace') : tn(errorKey(err)) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Container className="max-w-3xl py-12 sm:py-16">
      <div className="mb-6">{back}</div>
      <article className="rounded-2xl border border-forest-800/10 bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${closed ? 'bg-cream-200 text-forest-800' : 'bg-accent-100 text-accent-700'}`}>{closed ? t('surveys.closed') : t('surveys.open')}</span>
          <span className="text-forest-800/65">{survey.ends_at ? t('surveys.closesOn', { date: formatDate(survey.ends_at, lang) }) : t('surveys.noEnd')}</span>
        </div>
        <h1 dir="auto" className="mt-4 text-start text-2xl font-extrabold text-forest-900 sm:text-3xl">{survey.title}</h1>
        {survey.description && <p dir="auto" className="mt-3 whitespace-pre-line text-start leading-relaxed text-forest-800/80">{survey.description}</p>}

        {message && <div className="mt-5"><Alert variant={message.type}>{message.text}</Alert></div>}
        {closed && <div className="mt-5"><Alert variant="info">{t('surveys.closedNote')}</Alert></div>}
        {!closed && participated && !message && <div className="mt-5"><Alert variant="info">{t('surveys.already')}</Alert></div>}
        {canAnswer && !user && <p className="mt-5 text-sm text-forest-800/70"><Link to="/login" state={{ from: `/surveys/${survey.id}` }} className="font-bold text-forest-800 underline">{t('login')}</Link> {t('surveys.loginPrompt')}</p>}

        {canAnswer && user ? (
          <form onSubmit={submit} noValidate className="mt-6 space-y-6">
            {questions.map((q) => (
              <fieldset key={q.id} className="space-y-2">
                <legend dir="auto" className="text-start font-bold text-forest-900">{q.text} {q.is_required && <span className="text-xs font-semibold text-danger">({t('surveys.required')})</span>}</legend>
                {q.question_type === 'text' ? (
                  <textarea dir="auto" aria-label={q.text} placeholder={t('surveys.textHint')} maxLength={2000} value={texts[q.id] ?? ''} onChange={(e) => setTexts((x) => ({ ...x, [q.id]: e.target.value }))}
                    className="min-h-24 w-full rounded-xl border border-forest-800/20 bg-white px-3 py-2 text-start focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/20" />
                ) : (
                  <>
                    {q.question_type === 'multiple_choice' && <p className="text-xs text-forest-800/60">{t('surveys.multipleHint')}</p>}
                    {q.survey_options.map((o) => (
                      <label key={o.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-forest-800/15 px-3 py-2.5 hover:bg-forest-800/5">
                        <input type={q.question_type === 'single_choice' ? 'radio' : 'checkbox'} name={q.id} checked={(chosen[q.id] ?? []).includes(o.id)} onChange={() => toggle(q, o.id)} className="h-4 w-4 accent-forest-800" />
                        <span dir="auto" className="text-start">{o.text}</span>
                      </label>
                    ))}
                  </>
                )}
              </fieldset>
            ))}
            <Button type="submit" disabled={busy}>{busy ? t('surveys.submitting') : t('surveys.submit')}</Button>
          </form>
        ) : null}

        {(participated || closed) && (
          <section className="mt-8 border-t border-forest-800/10 pt-6" aria-labelledby="results-title">
            <h2 id="results-title" className="text-xl font-extrabold text-forest-900">{t('surveys.results')}</h2>
            {!survey.results_public ? (
              <p className="mt-3 text-sm text-forest-800/70">{t('surveys.resultsHidden')}</p>
            ) : (
              <div className="mt-4 space-y-6">
                {questions.map((q) => {
                  if (q.question_type === 'text') return <div key={q.id}><h3 dir="auto" className="text-start font-bold text-forest-900">{q.text}</h3><p className="mt-1 text-sm text-forest-800/60">{t('surveys.textNotShown')}</p></div>;
                  const total = q.survey_options.reduce((sum, o) => sum + (results?.get(o.id) ?? 0), 0);
                  return (
                    <div key={q.id}>
                      <h3 dir="auto" className="text-start font-bold text-forest-900">{q.text}</h3>
                      <ul className="mt-2 space-y-2">
                        {q.survey_options.map((o) => {
                          const n = results?.get(o.id) ?? 0;
                          const pct = total ? Math.round((n / total) * 100) : 0;
                          return (
                            <li key={o.id}>
                              <div className="flex justify-between gap-3 text-sm"><span dir="auto" className="text-start">{o.text}</span><span className="shrink-0 text-forest-800/65">{pct}% · {t('surveys.votes', { count: n })}</span></div>
                              <div className="mt-1 h-2 overflow-hidden rounded-full bg-sage-100"><div className="h-full rounded-full bg-forest-700" style={{ width: `${pct}%` }} /></div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
                {!hasResults && <p className="text-sm text-forest-800/60">{t('surveys.resultsLocked')}</p>}
              </div>
            )}
          </section>
        )}
        {!canAnswer ? null : <p className="mt-6 text-xs text-forest-800/60">{t('surveys.resultsLocked')}</p>}
      </article>
    </Container>
  );
}
