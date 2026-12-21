import { useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle, PaperPlaneTilt, WarningCircle } from '@phosphor-icons/react';
import { api, ApiError } from '../../lib/api';

const ORG_TYPES = [
  'College / University',
  'Student Club / Council',
  'Academic Department',
  'Non-Profit / Committee',
  'Enterprise / Corporate Team',
  'Other',
];

const SUBJECT_CATEGORIES = [
  'Custom Workflow Setup',
  'Institutional Onboarding',
  'Security & Compliance',
  'Pricing & Volume Plans',
  'Technical Support',
  'General Inquiry',
];

export function ContactSection() {
  const [fullName, setFullName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [organizationType, setOrganizationType] = useState(ORG_TYPES[0]);
  const [subjectCategory, setSubjectCategory] = useState(SUBJECT_CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedMsg(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!workEmail.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (organizationName.trim().length < 2) {
      setError('Please enter your organization name.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please share at least 10 characters describing your requirement.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.contact.submit({
        full_name: fullName.trim(),
        work_email: workEmail.trim(),
        organization_name: organizationName.trim(),
        organization_type: organizationType,
        subject_category: subjectCategory,
        message: message.trim(),
        website: honeypot,
      });
      setSubmittedMsg(res.message);
      setFullName('');
      setWorkEmail('');
      setOrganizationName('');
      setMessage('');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to send your message right now. Please try again shortly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'h-11 w-full rounded-xl border border-white/15 bg-[#080719]/70 px-3.5 text-sm text-white placeholder:text-slate-400 focus:border-[#28C5E8] focus:outline-none focus:ring-2 focus:ring-[#28C5E8]/25 transition';

  return (
    <section
      id="contact"
      className="relative overflow-hidden bg-[#0B0920] py-20 sm:py-28 text-white"
    >
      {/* Localized ambient gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 55% at 50% 50%, rgba(84, 37, 199, 0.25), rgba(40, 197, 232, 0.08) 45%, transparent 72%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3">
          <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Have Something Specific in Mind?
          </h2>
          <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-300">
            Every organization works differently. Tell us what you need, and let's explore how Magic Approvals can help streamline your processes.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 rounded-3xl border border-white/15 bg-[#0E0B29]/75 p-6 sm:p-8 shadow-[0_28px_80px_rgba(8,7,25,0.65),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl"
        >
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Honeypot field for spam bots */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input
                id="contact-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="contact-name" className="block text-xs font-medium text-slate-200">
                  Full Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-email" className="block text-xs font-medium text-slate-200">
                  Work Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={workEmail}
                  onChange={(e) => setWorkEmail(e.target.value)}
                  placeholder="aarav@institute.edu"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="contact-org" className="block text-xs font-medium text-slate-200">
                  Organization Name
                </label>
                <input
                  id="contact-org"
                  type="text"
                  required
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="Student Activity Council"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-org-type" className="block text-xs font-medium text-slate-200">
                  Organization Type
                </label>
                <select
                  id="contact-org-type"
                  value={organizationType}
                  onChange={(e) => setOrganizationType(e.target.value)}
                  className={inputClass}
                >
                  {ORG_TYPES.map((t) => (
                    <option key={t} value={t} className="bg-[#0E0B29] text-white">
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-subject" className="block text-xs font-medium text-slate-200">
                Subject / Requirement Category
              </label>
              <select
                id="contact-subject"
                value={subjectCategory}
                onChange={(e) => setSubjectCategory(e.target.value)}
                className={inputClass}
              >
                {SUBJECT_CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-[#0E0B29] text-white">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-message" className="block text-xs font-medium text-slate-200">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your approval layers, expected monthly volume, or custom requirements..."
                className="w-full rounded-xl border border-white/15 bg-[#080719]/70 p-3.5 text-sm text-white placeholder:text-slate-400 focus:border-[#28C5E8] focus:outline-none focus:ring-2 focus:ring-[#28C5E8]/25 transition"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200"
              >
                <WarningCircle size={16} className="shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {submittedMsg && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-200"
              >
                <CheckCircle size={16} className="shrink-0 text-emerald-400" />
                <span>{submittedMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-end pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#8247FF] px-6 text-sm font-semibold text-white shadow-[0_0_28px_rgba(130,71,255,0.45)] transition hover:bg-[#6E34F2] active:scale-[0.98] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <span>Let's Talk</span>
                    <PaperPlaneTilt size={16} weight="bold" />
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </section>
  );
}
