'use client';
import { useEffect, useRef, useState } from 'react';
import {
  assistantResponseSchema,
  type AssistantResponse,
} from '@scholara/shared';
type Turn = { question: string; response: AssistantResponse };
const starters = [
  'How do you verify listings?',
  'Show scholarships open worldwide',
  'What costs are covered?',
];
export default function AssistantDrawer({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const controller = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    dialog.current?.showModal();
    input.current?.focus();
    return () => controller.current?.abort();
  }, []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [turns, pending, error]);
  async function send(question: string) {
    if (controller.current || !question.trim()) return;
    const text = question.trim();
    const abort = new AbortController();
    controller.current = abort;
    setPending(text);
    setError('');
    const previousSlugs = [...turns]
      .reverse()
      .find((turn) =>
        turn.response.sources.some((s) =>
          /^\/scholarships\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.href),
        ),
      )
      ?.response.sources.flatMap((s) =>
        /^\/scholarships\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.href)
          ? [s.href.slice('/scholarships/'.length)]
          : [],
      )
      .slice(0, 3);
    const currentSlug = window.location.pathname.match(
      /^\/scholarships\/([a-z0-9]+(?:-[a-z0-9]+)*)$/,
    )?.[1];
    const pageSlugs =
      currentSlug && currentSlug !== 'africa' ? [currentSlug] : [];
    try {
      const response = await fetch('/api/v1/assistant', {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          previousQuestions: turns.slice(-3).map((t) => t.question),
          previousScholarshipSlugs: previousSlugs ?? pageSlugs,
        }),
        signal: AbortSignal.any([abort.signal, AbortSignal.timeout(40000)]),
      });
      if (!response.ok)
        throw new Error(
          response.status === 429
            ? 'Too many questions. Please wait before trying again.'
            : response.status === 503
              ? 'The assistant is busy. Please try again shortly.'
              : 'The assistant could not connect. Please try again or browse scholarships.',
        );
      const data = assistantResponseSchema.parse(await response.json());
      setTurns((t) => [...t.slice(-9), { question: text, response: data }]);
      setMessage('');
    } catch (error) {
      if (!abort.signal.aborted)
        setError(
          error instanceof Error && !('issues' in error)
            ? error.message
            : 'The assistant returned an unreadable answer. Please try again.',
        );
    } finally {
      controller.current = null;
      setPending('');
      input.current?.focus();
    }
  }
  return (
    <dialog
      ref={dialog}
      className="assistant-drawer"
      aria-labelledby="assistant-title"
      aria-describedby="assistant-disclosure"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="assistant-inner">
        <header className="assistant-header">
          <div>
            <span className="assistant-eyebrow">
              <span className="assistant-dot" aria-hidden="true" />
              Your scholarship guide
            </span>
            <h2 id="assistant-title">Ask Scholara AI</h2>
          </div>
          <button
            type="button"
            className="assistant-close"
            aria-label="Close assistant"
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <p id="assistant-disclosure" className="assistant-disclosure">
          Questions may be sent to Google Gemini or Groq. Don’t share personal
          details or documents. Replies use published listings and FAQs; confirm
          requirements on the official site. <a href="/privacy">Privacy</a>
        </p>
        <div
          className="assistant-conversation"
          role="log"
          aria-label="Conversation"
          aria-live="polite"
          aria-relevant="additions"
        >
          {!turns.length && (
            <div className="assistant-welcome">
              <h3>A clearer path to your next chapter.</h3>
              <p>
                Ask about eligibility, real costs or how Scholara works. Preview
                samples are excluded.
              </p>
            </div>
          )}
          {turns.map((turn, index) => (
            <div className="assistant-turn" key={index}>
              <p className="assistant-question">
                <span className="sr-only">You: </span>
                {turn.question}
              </p>
              <div className="assistant-answer">
                <span className="assistant-speaker">Scholara</span>
                {turn.response.mode === 'AI' && (
                  <p className="assistant-mode">
                    AI answer · based on current listings and site guidance
                  </p>
                )}
                {turn.response.mode === 'GUIDE' && (
                  <p className="assistant-mode">Scholara guide</p>
                )}
                {turn.response.mode === 'BASIC' && (
                  <p className="assistant-mode">
                    Basic mode · AI replies temporarily unavailable
                  </p>
                )}
                {turn.response.answer.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
                <nav aria-label={'Sources for answer ' + (index + 1)}>
                  {turn.response.sources.map((source) => (
                    <a key={source.href} href={source.href}>
                      {source.title} <span aria-hidden="true">↗</span>
                    </a>
                  ))}
                </nav>
              </div>
            </div>
          ))}
          {pending && (
            <p role="status" className="assistant-thinking">
              <span className="loading-spinner" aria-hidden="true" />
              Finding information and writing a reply…
            </p>
          )}
          <div ref={bottom} />
        </div>
        {error && (
          <p className="assistant-error" role="alert">
            {error}
          </p>
        )}
        <div className="assistant-starters" aria-label="Starter questions">
          {starters.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={!!pending}
              onClick={() => void send(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
        <form
          className="assistant-form"
          aria-busy={!!pending}
          onSubmit={(e) => {
            e.preventDefault();
            void send(message);
          }}
        >
          <label htmlFor="assistant-message">Your question</label>
          <div>
            <textarea
              ref={input}
              autoFocus
              id="assistant-message"
              value={message}
              maxLength={800}
              rows={2}
              required
              disabled={!!pending}
              placeholder="Which scholarships are open worldwide without IELTS?"
              onChange={(e) => setMessage(e.target.value)}
            />
            <button
              disabled={!!pending || !message.trim()}
              type="submit"
              aria-label="Send question"
            >
              Send ↗
            </button>
          </div>
          <div className="assistant-form-bottom">
            <span>{message.length}/800</span>
            <button
              className="assistant-clear"
              type="button"
              disabled={!!pending || !turns.length}
              onClick={() => {
                setTurns([]);
                setError('');
                setMessage('');
                input.current?.focus();
              }}
            >
              Clear conversation
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
