"use client";

import { useId, useRef, useState, type FormEvent } from "react";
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
 */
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
    setErrors(next);
    setSendError("");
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
      <div role="status" className="contact-done">
        <h3 ref={doneRef} tabIndex={-1} className="text-h3 outline-none">
          {strings.success.title}
        </h3>
        <p className="mt-2">{strings.success.body}</p>
      </div>
    );
  }

  const sending = status === "sending";

  return (
    <form onSubmit={onSubmit} noValidate className="contact-form" aria-busy={sending}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field">
          <label htmlFor={`${uid}-name`}>
            {f.name.label} <span className="text-annotation">({f.name.optional})</span>
          </label>
          <input id={`${uid}-name`} name="name" type="text" autoComplete="name" maxLength={100} placeholder={f.name.placeholder} />
        </div>

        <div className="field">
          <label htmlFor={`${uid}-email`}>{f.email.label}</label>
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
          />
          {errors.email ? (
            <p id={`${uid}-email-error`} className="field-error">
              {errors.email}
            </p>
          ) : null}
        </div>
      </div>

      <div className="field mt-5">
        <label htmlFor={`${uid}-message`}>{f.message.label}</label>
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
        />
        <p id={`${uid}-message-hint`} className="field-hint">
          {f.message.hint}
        </p>
        {errors.message ? (
          <p id={`${uid}-message-error`} className="field-error">
            {errors.message}
          </p>
        ) : null}
      </div>

      {/* Isca para robôs: fora da tela, fora da ordem de tabulação e do leitor de tela. */}
      <div className="honeypot" aria-hidden="true">
        <label htmlFor={`${uid}-website`}>{f.honeypot.label}</label>
        <input id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="submit" className="button-primary" disabled={sending}>
          {sending ? strings.sending : strings.submit}
        </button>
        <p className="text-small text-annotation">
          {strings.privacyNote.before}
          <a href={privacyHref}>{strings.privacyNote.linkLabel}</a>
          {strings.privacyNote.after}
        </p>
      </div>

      <p role="alert" className="field-error mt-4 empty:hidden">
        {sendError}
      </p>
    </form>
  );
}
