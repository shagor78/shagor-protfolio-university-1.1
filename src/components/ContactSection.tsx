import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { submitContactMessage } from '../services/portfolioService';
import {
  ContactFormErrors,
  validateContactForm,
} from '../utils/portfolioLogic';
import { downloadFileSafely } from '../utils/mediaUtils';

export function ContactSection() {
  const { publicContent } = usePortfolio();
  const { settings } = publicContent;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedData, setSubmittedData] = useState<{
    name: string;
    email: string;
    subject: string;
  } | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(settings.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      setCopiedEmail(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const result = validateContactForm({ name, email, subject, message });
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubmittedData({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setSubmitError('Unable to deliver your message right now. Please try emailing directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="border-t border-white/10 bg-[#09153f] py-9 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="w-full">
          <p className="text-sm font-semibold tracking-wide text-sky-400">
            {settings.contactEyebrow}
          </p>
          <h2 className="mt-2 text-[17px] font-bold tracking-tight text-white leading-snug sm:text-2xl lg:text-[25px] xl:text-[32px] lg:whitespace-nowrap text-balance">
            {settings.contactTitle}
          </h2>
          <p className="mt-2 text-sm text-slate-300 sm:mt-3 sm:text-base">
            {settings.contactSubtitle}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 items-stretch gap-6 sm:mt-10 sm:gap-8 lg:grid-cols-2">
          {/* Direct Contact Details */}
          <div className="flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-[#0b1947]/85 p-6 sm:p-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#071133]/75 px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/15">
                    <Mail className="h-5 w-5 text-sky-400" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-400">Email</div>
                    <a
                      href={`mailto:${settings.email}`}
                      className="mt-0.5 block truncate text-sm font-semibold text-white hover:text-sky-300"
                    >
                      {settings.email}
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy email address"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/15 cursor-pointer"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-[#071133]/75 px-4 py-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-400/25 bg-indigo-500/15">
                  <Phone className="h-5 w-5 text-indigo-300" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-400">Phone</div>
                  <a
                    href={`tel:${settings.phone}`}
                    className="mt-0.5 block text-sm font-semibold text-white tabular-nums hover:text-sky-300"
                  >
                    {settings.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-[#071133]/75 px-4 py-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/15">
                  <MapPin className="h-5 w-5 text-violet-300" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-400">Location</div>
                  <div className="mt-0.5 text-sm font-semibold text-white">
                    {settings.location}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-6">
              {settings.linkedin && (
                <a
                  href={settings.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-sky-400/50 hover:bg-white/10"
                >
                  <span>LinkedIn</span>
                  <ExternalLink className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                </a>
              )}
              {settings.github && (
                <a
                  href={settings.github}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-sky-400/50 hover:bg-white/10"
                >
                  <span>GitHub</span>
                  <ExternalLink className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={() =>
                  void downloadFileSafely(
                    settings.resumePdfUrl,
                    settings.resumeFileName || 'MD_Shagor_Islam_DevOps_Resume_2026.pdf',
                    '.pdf',
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-sky-400/50 hover:bg-white/10 cursor-pointer"
              >
                <span>Download CV</span>
                <Download className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Interactive Contact Form */}
          <div className="flex h-full flex-col justify-center rounded-2xl border border-white/10 bg-[#0b1947]/85 p-6 sm:p-8">
            {submittedData ? (
              <div
                data-testid="contact-success"
                className="flex flex-col items-start gap-4 py-6"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-400/30">
                  <CheckCircle2 className="h-6 w-6 text-emerald-400" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">
                    Message Sent &amp; Saved
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    Thanks, <span className="font-semibold text-white">{submittedData.name}</span>. Your inquiry regarding{' '}
                    <span className="font-semibold text-sky-300">&ldquo;{submittedData.subject}&rdquo;</span> from{' '}
                    <span className="font-semibold text-white">{submittedData.email}</span> has been delivered to the inbox. You can also open your mail client directly to reach {settings.email}.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href={`mailto:${settings.email}?subject=${encodeURIComponent(submittedData.subject)}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-400 transition-colors"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    <span>Open Email Client</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmittedData(null)}
                    className="rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {submitError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-400/30 bg-rose-950/40 px-4 py-3 text-xs text-rose-200"
                  >
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Tariq Hasan"
                      aria-invalid={Boolean(errors.name)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071133] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
                    />
                    {errors.name && (
                      <p role="alert" className="mt-1.5 text-xs text-rose-300">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      aria-invalid={Boolean(errors.email)}
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071133] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
                    />
                    {errors.email && (
                      <p role="alert" className="mt-1.5 text-xs text-rose-300">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-semibold text-slate-200"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="DevOps Engineer Role / Infrastructure Consultation"
                    aria-invalid={Boolean(errors.subject)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071133] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
                  />
                  {errors.subject && (
                    <p role="alert" className="mt-1.5 text-xs text-rose-300">
                      {errors.subject}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold text-slate-200"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share details about your infrastructure, cloud team, or opportunity..."
                    aria-invalid={Boolean(errors.message)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071133] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
                  />
                  {errors.message && (
                    <p role="alert" className="mt-1.5 text-xs text-rose-300">
                      {errors.message}
                    </p>
                  )}
                </div>

                <div className="flex justify-center pt-1">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="cta-primary-glow inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 cursor-pointer"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>{isSubmitting ? 'Sending...' : settings.contactSubmitLabel}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
