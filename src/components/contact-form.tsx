"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { Magnetic } from "@/components/fx";
import type { ContactFormContent } from "@/content/types";

type ContactFormProps = {
  strings: ContactFormContent;
  /** Link da política de privacidade no idioma. */
  privacyHref: string;
};

type Status = "idle" | "sending" | "sent" | "error";
type FieldErrors = { email?: string; message?: string };

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Formulário de contato. Envia para /api/contact (Resend no servidor).
 * Erros de campo ficam ligados ao campo (aria-describedby, aria-invalid) e o
 * foco vai para o primeiro campo inválido; erros de envio saem num role=alert.
 * Visual v2: console escuro, rótulos em mono com prompt, foco em ciano.
 */

const labelClass = "flex items-baseline gap-2 font-mono text-[0.8rem] uppercase tracking-[0.08em] text-text-2";
const inputClass =
  "mt-2 block w-full rounded-xl border border-border bg-bg/70 px-4 py-3 font-mono text-base sm:text-small text-text caret-lime placeholder:text-text-3/80 transition-[border-color,box-shadow,background-color] duration-200 hover:border-border-strong focus:border-cyan focus:bg-bg focus:shadow-glow-cyan focus:outline-none aria-[invalid=true]:border-magenta aria-[invalid=true]:shadow-glow-magenta";
const errorClass = "mt-2 font-mono text-[0.8rem] text-magenta";

function Prompt() {
  return (
    <span aria-hidden="true" className="text-lime">
      ›
    </span>
  );
}
export function ContactForm({ strings, privacyHref }: ContactFormProps) {
  const uid = useId();
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sendError, setSendError] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const f = strings.fields;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    const website = String(data.get("website") ?? "");

    const next: FieldErrors = {};
    if (!emailRegex.test(email)) next.email = strings.errors.invalidEmail;
    if (message.length < 10) next.message = strings.errors.messageTooShort;
    // flushSync: aria-invalid e aria-describedby entram no DOM antes do foco,
    // então o leitor de tela anuncia o erro junto com o campo.
    flushSync(() => {
      setErrors(next);
      setSendError("");
    });
    if (next.email) return emailRef.current?.focus();
    if (next.message) return messageRef.current?.focus();

    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message, website }),
      });
      if (res.ok) {
        setStatus("sent");
        requestAnimationFrame(() => doneRef.current?.focus());
        return;
      }
      setStatus("error");
      setSendError(
        res.status === 429
          ? strings.errors.rateLimited
          : res.status === 400
            ? strings.errors.invalidEmail
            : strings.errors.server,
      );
    } catch {
      setStatus("error");
      setSendError(strings.errors.network);
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="py-6 font-mono">
        <p className="text-small text-lime">
          <span aria-hidden="true">[ok]</span> /api/contact
        </p>
        <h3 ref={doneRef} tabIndex={-1} className="mt-4 font-display text-h2 font-bold text-text outline-none">
          {strings.success.title}
        </h3>
        <p className="mt-3 font-sans text-text-2">{strings.success.body}</p>
        <span className="caret mt-6" aria-hidden="true" />
      </div>
    );
  }

  const sending = status === "sending";

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={sending} className="relative">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`${uid}-name`} className={labelClass}>
            <Prompt />
            {f.name.label} <span className="normal-case tracking-normal text-text-3">({f.name.optional})</span>
          </label>
          <input
            id={`${uid}-name`}
            name="name"
            type="text"
            autoComplete="name"
            maxLength={100}
            placeholder={f.name.placeholder}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor={`${uid}-email`} className={labelClass}>
            <Prompt />
            {f.email.label}
          </label>
          <input
            ref={emailRef}
            id={`${uid}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={200}
            placeholder={f.email.placeholder}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? `${uid}-email-error` : undefined}
            className={inputClass}
          />
          {errors.email ? (
            <p id={`${uid}-email-error`} className={errorClass} aria-live="polite">
              {errors.email}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor={`${uid}-message`} className={labelClass}>
          <Prompt />
          {f.message.label}
        </label>
        <textarea
          ref={messageRef}
          id={`${uid}-message`}
          name="message"
          rows={6}
          required
          minLength={10}
          maxLength={5000}
          placeholder={f.message.placeholder}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={`${uid}-message-hint${errors.message ? ` ${uid}-message-error` : ""}`}
          className={`${inputClass} min-h-40 resize-y leading-relaxed`}
        />
        <p id={`${uid}-message-hint`} className="mt-2 font-mono text-[0.75rem] text-text-3">
          {f.message.hint}
        </p>
        {errors.message ? (
          <p id={`${uid}-message-error`} className={errorClass} aria-live="polite">
            {errors.message}
          </p>
        ) : null}
      </div>

      {/* Isca para robôs: fora da tela, fora da ordem de tabulação e do leitor de tela. */}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor={`${uid}-website`}>{f.honeypot.label}</label>
        <input id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
        <Magnetic>
          <button
            type="submit"
            disabled={sending}
            className="group inline-flex items-center gap-3 rounded-full gradient-bg px-6 py-3 font-semibold text-bg transition-[box-shadow,filter,opacity] duration-200 hover:glow hover:brightness-110 disabled:cursor-progress disabled:opacity-70"
          >
            <span aria-hidden="true" className="font-mono">
              $
            </span>
            {sending ? strings.sending : strings.submit}
            <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
              {sending ? "…" : "↵"}
            </span>
          </button>
        </Magnetic>
        <p className="min-w-0 flex-1 text-small text-text-3">
          {strings.privacyNote.before}
          <a href={privacyHref} className="link-underline text-text-2">
            {strings.privacyNote.linkLabel}
          </a>
          {strings.privacyNote.after}
        </p>
      </div>

      <p role="alert" className={`${errorClass} mt-4 empty:hidden`}>
        {sendError}
      </p>
    </form>
  );
}
