"use client";

import Link from "next/link";
import { type ReactNode, useId, useState } from "react";
import type { Command } from "@/lib/commands";
import type { Answers, Question } from "@/lib/model";
import { usePlatform } from "./platform-context";

export const field = (data: FormData, key: string) =>
  String(data.get(key) ?? "");
export const number = (data: FormData, key: string) => Number(field(data, key));
export const checked = (data: FormData, key: string) => data.get(key) === "on";
export const lines = (value: string) =>
  value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
export const localDateInput = (value: string) => {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
export const instant = (data: FormData, key: string) =>
  new Date(field(data, key)).toISOString();
export function SectionLinks({
  items,
}: {
  items: readonly (readonly [string, string])[];
}) {
  return (
    <nav className="section-links" aria-label="On this page">
      {items.map(([id, label]) => (
        <a href={`#${id}`} key={id}>
          {label}
        </a>
      ))}
    </nav>
  );
}
export function DateLabel({
  value,
  timezone,
}: {
  value: string;
  timezone?: string;
}) {
  const [local, setLocal] = useState(false);
  const date = new Date(value);
  return (
    <time dateTime={value} title={value} suppressHydrationWarning>
      {date.toLocaleString("en-GB", {
        timeZone: local ? undefined : (timezone ?? "UTC"),
        dateStyle: "medium",
        timeStyle: "short",
      })}{" "}
      {local ? "(your time)" : (timezone ?? "UTC")}
      {timezone && (
        <button
          className="text-button date-toggle"
          type="button"
          onClick={() => setLocal(!local)}
        >
          {local ? "Event time" : "Your time"}
        </button>
      )}
    </time>
  );
}
export function Badge({
  children,
  tone = "",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function Empty({
  title,
  children,
  href,
  action,
}: {
  title: string;
  children?: ReactNode;
  href?: string;
  action?: string;
}) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {href && (
        <Link className="button secondary" href={href}>
          {action}
        </Link>
      )}
    </div>
  );
}
export function Form({
  children,
  submit,
  onSubmit,
  className = "",
  disabled = false,
}: {
  children: ReactNode;
  submit: string;
  onSubmit: (data: FormData) => Promise<unknown>;
  className?: string;
  disabled?: boolean;
}) {
  const { busy } = usePlatform();
  const [error, setError] = useState("");
  return (
    <form
      className={`form ${className}`}
      onSubmit={async (event) => {
        event.preventDefault();
        setError("");
        const data = new FormData(event.currentTarget);
        try {
          await onSubmit(data);
        } catch (e) {
          setError(
            e instanceof Error ? e.message : "This action failed. Retry.",
          );
        }
      }}
    >
      <fieldset disabled={busy || disabled}>{children}</fieldset>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button className="button" disabled={busy || disabled} type="submit">
        {busy ? "Saving..." : submit}
      </button>
    </form>
  );
}
export function Action({
  command,
  children,
  secondary = false,
  confirm,
}: {
  command: Command;
  children: ReactNode;
  secondary?: boolean;
  confirm?: string;
}) {
  const { run, busy } = usePlatform();
  return (
    <button
      type="button"
      className={`button ${secondary ? "secondary" : ""}`}
      disabled={busy}
      onClick={async () => {
        if (confirm && !window.confirm(confirm)) return;
        try {
          await run(command);
        } catch {
          /* The shared alert contains the actionable error. */
        }
      }}
    >
      {children}
    </button>
  );
}
export function Input({
  name,
  label,
  value = "",
  required = false,
  type = "text",
  maxLength = 500,
  help,
}: {
  name: string;
  label: string;
  value?: string | number;
  required?: boolean;
  type?: string;
  maxLength?: number;
  help?: string;
}) {
  const helpId = useId();
  return (
    <label className="field">
      <span className="field-label">
        {label}
        {required && (
          <span className="required" aria-hidden="true">
            Required
          </span>
        )}
      </span>
      <input
        name={name}
        type={type}
        defaultValue={value}
        required={required}
        maxLength={maxLength}
        aria-describedby={help ? helpId : undefined}
      />
      {help && <small id={helpId}>{help}</small>}
    </label>
  );
}
export function Textarea({
  name,
  label,
  value = "",
  required = false,
  maxLength = 20000,
  rows = 5,
}: {
  name: string;
  label: string;
  value?: string;
  required?: boolean;
  maxLength?: number;
  rows?: number;
}) {
  return (
    <label className="field">
      <span className="field-label">
        {label}
        {required && (
          <span className="required" aria-hidden="true">
            Required
          </span>
        )}
      </span>
      <textarea
        name={name}
        defaultValue={value}
        required={required}
        maxLength={maxLength}
        rows={rows}
      />
    </label>
  );
}
export function Check({
  name,
  children,
  value = false,
  required = false,
}: {
  name: string;
  children: ReactNode;
  value?: boolean;
  required?: boolean;
}) {
  return (
    <label className="check">
      <input
        type="checkbox"
        name={name}
        defaultChecked={value}
        required={required}
      />
      <span>{children}</span>
    </label>
  );
}
export function Questions({
  questions,
  answers = {},
}: {
  questions: Question[];
  answers?: Answers;
}) {
  return questions.map((q) => {
    const name = `answer-${q.id}`;
    const value = answers[q.id];
    if (q.kind === "checkbox")
      return (
        <Check
          key={q.id}
          name={name}
          value={value === true}
          required={q.required}
        >
          {q.label}
        </Check>
      );
    if (q.kind === "multiselect")
      return (
        <fieldset key={q.id} className="question">
          <legend>
            {q.label}
            {q.required ? " (required)" : ""}
          </legend>
          {q.options.map((option) => (
            <label key={option} className="check">
              <input
                type="checkbox"
                name={name}
                value={option}
                defaultChecked={Array.isArray(value) && value.includes(option)}
              />
              {option}
            </label>
          ))}
        </fieldset>
      );
    if (q.kind === "select")
      return (
        <label className="field" key={q.id}>
          {q.label}
          <select
            name={name}
            defaultValue={typeof value === "string" ? value : ""}
            required={q.required}
          >
            <option value="">Choose an option</option>
            {q.options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      );
    if (q.kind === "longtext")
      return (
        <Textarea
          key={q.id}
          name={name}
          label={q.label}
          value={typeof value === "string" ? value : ""}
          required={q.required}
          maxLength={10000}
        />
      );
    return (
      <Input
        key={q.id}
        name={name}
        label={q.label}
        value={typeof value === "string" ? value : ""}
        required={q.required}
        type={q.kind === "url" ? "url" : "text"}
      />
    );
  });
}
export function readAnswers(data: FormData, questions: Question[]): Answers {
  return Object.fromEntries(
    questions.map((q) => [
      q.id,
      q.kind === "checkbox"
        ? checked(data, `answer-${q.id}`)
        : q.kind === "multiselect"
          ? data.getAll(`answer-${q.id}`).map(String)
          : field(data, `answer-${q.id}`),
    ]),
  );
}
export function QuestionBuilder({
  name,
  initial,
}: {
  name: string;
  initial: Question[];
}) {
  const [questions, setQuestions] = useState(initial);
  const edit = (i: number, patch: Partial<Question>) =>
    setQuestions(
      questions.map((q, index) => (index === i ? { ...q, ...patch } : q)),
    );
  return (
    <div className="question-builder">
      <input type="hidden" name={name} value={JSON.stringify(questions)} />
      {questions.map((q, i) => (
        <div className="question-row" key={q.id}>
          <label className="field">
            Question label
            <input
              value={q.label}
              maxLength={120}
              onChange={(e) => edit(i, { label: e.target.value })}
              required
            />
          </label>
          <label className="field">
            Answer type
            <select
              value={q.kind}
              onChange={(e) =>
                edit(i, { kind: e.target.value as Question["kind"] })
              }
            >
              <option value="text">Short text</option>
              <option value="longtext">Long text</option>
              <option value="select">Single choice</option>
              <option value="multiselect">Multiple choices</option>
              <option value="checkbox">Acknowledgement</option>
              <option value="url">HTTPS link</option>
            </select>
          </label>
          {["select", "multiselect"].includes(q.kind) && (
            <label className="field">
              Options, comma separated
              <input
                value={q.options.join(", ")}
                onChange={(e) =>
                  edit(i, {
                    options: e.target.value.split(",").map((v) => v.trim()),
                  })
                }
              />
            </label>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={q.required}
              onChange={(e) => edit(i, { required: e.target.checked })}
            />
            Required answer
          </label>
          <button
            type="button"
            className="text-button danger"
            onClick={() =>
              setQuestions(questions.filter((_, index) => index !== i))
            }
          >
            Remove question
          </button>
        </div>
      ))}
      <button
        type="button"
        className="button secondary"
        onClick={() =>
          setQuestions([
            ...questions,
            {
              id: `q${crypto.randomUUID().slice(0, 8)}`,
              label: "",
              kind: "text",
              required: false,
              options: [],
            },
          ])
        }
      >
        Add question
      </button>
    </div>
  );
}
