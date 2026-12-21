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
    'h-11 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/20 transition';

  return (
    <section
      id="contact"
      className="relative overflow-hidden bg-gradient-to-b from-[#F5F7FA] via-[#F8FAFC] to-[#F8FAFC] py-20 sm:py-28 text-[var(--ink)]"
    >
      {/* Localized ambient gradient per DESIGN.md */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(56rem 36rem at 20% 25%, rgba(98, 201, 194, 0.14), transparent 62%), radial-gradient(52rem 36rem at 82% 75%, rgba(154, 140, 242, 0.14), transparent 62%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3">
          <h2 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl lg:text-5xl">
            Have Something Specific in Mind?
          </h2>
          <p className="mx-auto max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
            Every organization works differently. Tell us what you need, and let's explore how Magic Approvals can help streamline your processes.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="liquid-glass-strong mt-10 rounded-3xl p-6 sm:p-8"
        >
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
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
                <label htmlFor="contact-name" className="block text-xs font-medium text-[var(--ink-secondary)]">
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
                <label htmlFor="contact-email" className="block text-xs font-medium text-[var(--ink-secondary)]">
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
                <label htmlFor="contact-org" className="block text-xs font-medium text-[var(--ink-secondary)]">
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
                <label htmlFor="contact-org-type" className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Organization Type
                </label>
                <select
                  id="contact-org-type"
                  value={organizationType}
                  onChange={(e) => setOrganizationType(e.target.value)}
                  className={inputClass}
                >
                  {ORG_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-subject" className="block text-xs font-medium text-[var(--ink-secondary)]">
                Subject / Requirement Category
              </label>
              <select
                id="contact-subject"
                value={subjectCategory}
                onChange={(e) => setSubjectCategory(e.target.value)}
                className={inputClass}
              >
                {SUBJECT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-message" className="block text-xs font-medium text-[var(--ink-secondary)]">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your approval layers, expected monthly volume, or custom requirements..."
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] p-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/20 transition"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]"
              >
                <WarningCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {submittedMsg && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-[var(--success)]/30 bg-[var(--success-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--success)]"
              >
                <CheckCircle size={16} className="shrink-0" />
                <span>{submittedMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-end pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--brand)] px-6 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(52,87,213,0.25)] transition hover:bg-[var(--brand-strong)] active:scale-[0.98] disabled:opacity-60"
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
