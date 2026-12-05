"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ArrowIcon } from "@/components/ui/Icons";
import { initEmailJS, sendAutoReply, sendContactEmail } from "@/lib/emailjs";
import { LINKS } from "@/lib/links";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name."),
  email: z.email("That email doesn't look right. Check it and try again."),
  subject: z.string().trim().min(3, "Add a short subject so we know what it's about."),
  message: z.string().trim().min(10, "Write a little more, at least a sentence."),
});

type ContactValues = z.infer<typeof contactSchema>;

const EMPTY: ContactValues = { name: "", email: "", subject: "", message: "" };

const FIELDS = [
  { name: "name", label: "Your name", type: "text", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "subject", label: "What it's about", type: "text", autoComplete: "off" },
] as const;

export default function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sent" | "failed">("idle");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({ resolver: zodResolver(contactSchema), defaultValues: EMPTY });

  const submit = async (values: ContactValues) => {
    setStatus("idle");
    initEmailJS();
    const result = await sendContactEmail(values);
    if (!result.success) {
      setStatus("failed");
      return;
    }
    await sendAutoReply(values.email, values.name);
    reset(EMPTY);
    setStatus("sent");
  };

  return (
    <form
      className="contact-form"
      noValidate
      onSubmit={(event) => void handleSubmit(submit)(event)}
    >
      {FIELDS.map((field) => (
        <div key={field.name} className="field">
          <label htmlFor={`contact-${field.name}`}>{field.label}</label>
          <input
            id={`contact-${field.name}`}
            type={field.type}
            autoComplete={field.autoComplete}
            aria-invalid={errors[field.name] ? true : undefined}
            aria-describedby={errors[field.name] ? `contact-${field.name}-error` : undefined}
            {...register(field.name)}
          />
          {errors[field.name] && (
            <p id={`contact-${field.name}-error`} className="field-error">
              {errors[field.name]?.message}
            </p>
          )}
        </div>
      ))}
      <div className="field">
        <label htmlFor="contact-message">Message</label>
        <textarea
          id="contact-message"
          rows={6}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
          {...register("message")}
        />
        {errors.message && (
          <p id="contact-message-error" className="field-error">
            {errors.message.message}
          </p>
        )}
      </div>

      <div className="contact-submit">
        <button className="btn" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Sending…" : "Send message"} <ArrowIcon className="btn-arrow" />
        </button>
        <p role="status" className="contact-status">
          {status === "sent" &&
            "Sent. We'll reply to your email, and a confirmation is on its way to you now."}
          {status === "failed" && (
            <>
              That didn&rsquo;t go through. Try again in a minute, or email us directly at{" "}
              <a className="link-underline" href={`mailto:${LINKS.email}`}>
                {LINKS.email}
              </a>
              .
            </>
          )}
        </p>
      </div>
    </form>
  );
}
