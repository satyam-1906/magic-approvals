import React from 'react';

function DiagramFrame({
  title,
  caption,
  children,
}: {
  title: string;
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
      <div className="border-b border-[var(--line)] bg-[var(--surface-subtle)] px-4 py-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--ink)]">{title}</span>
        <span className="text-[11px] text-[var(--ink-muted)]">System Flow</span>
      </div>
      <div className="overflow-x-auto p-4 sm:p-6">{children}</div>
      <figcaption className="border-t border-[var(--line)] bg-[var(--surface-subtle)]/60 px-4 py-2 text-[11px] text-[var(--ink-secondary)]">
        {caption}
      </figcaption>
    </figure>
  );
}

export function PlatformArchitectureDiagram() {
  return (
    <DiagramFrame
      title="Platform Topology & Request Flow"
      caption="Web and native mobile clients communicate through a unified security boundary into modular domain services."
    >
      <svg viewBox="0 0 760 230" className="w-full min-w-[600px] h-auto" role="img" aria-label="Platform architecture diagram">
        <defs>
          <marker id="arrow-brand" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--brand)" />
          </marker>
        </defs>

        {/* Clients */}
        <rect x="16" y="26" width="150" height="58" rx="12" fill="var(--brand-soft)" stroke="var(--brand)" strokeWidth="1.5" />
        <text x="91" y="51" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="600">Web Workspace</text>
        <text x="91" y="69" textAnchor="middle" fill="var(--ink-secondary)" fontSize="10">React 19 · Vite · NEAT</text>

        <rect x="16" y="142" width="150" height="58" rx="12" fill="var(--brand-soft)" stroke="var(--brand)" strokeWidth="1.5" />
        <text x="91" y="167" textAnchor="middle" fill="var(--ink)" fontSize="12" fontWeight="600">Mobile App</text>
        <text x="91" y="185" textAnchor="middle" fill="var(--ink-secondary)" fontSize="10">Expo · iOS &amp; Android</text>

        {/* Security Edge */}
        <rect x="220" y="56" width="140" height="114" rx="14" fill="var(--surface-subtle)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <text x="290" y="84" textAnchor="middle" fill="var(--brand)" fontSize="11" fontWeight="700">SECURITY EDGE</text>
        <text x="290" y="106" textAnchor="middle" fill="var(--ink)" fontSize="11">TLS + CORS Guard</text>
        <text x="290" y="126" textAnchor="middle" fill="var(--ink)" fontSize="11">Rate Limiter</text>
        <text x="290" y="146" textAnchor="middle" fill="var(--ink)" fontSize="11">Token Verification</text>

        {/* Modular Core */}
        <rect x="415" y="24" width="160" height="178" rx="14" fill="var(--surface-subtle)" stroke="var(--brand)" strokeWidth="1.5" />
        <text x="495" y="48" textAnchor="middle" fill="var(--brand)" fontSize="11" fontWeight="700">APPLICATION CORE</text>
        <text x="495" y="74" textAnchor="middle" fill="var(--ink)" fontSize="11">Identity &amp; Sessions</text>
        <text x="495" y="96" textAnchor="middle" fill="var(--ink)" fontSize="11">Orgs &amp; RBAC Engine</text>
        <text x="495" y="118" textAnchor="middle" fill="var(--ink)" fontSize="11">Workflow State Machine</text>
        <text x="495" y="140" textAnchor="middle" fill="var(--ink)" fontSize="11">Gemini VLM Extractor</text>
        <text x="495" y="162" textAnchor="middle" fill="var(--ink)" fontSize="11">RSA-PSS &amp; Biometrics</text>
        <text x="495" y="184" textAnchor="middle" fill="var(--ink)" fontSize="11">Billing &amp; Entitlements</text>

        {/* Persistence */}
        <rect x="624" y="26" width="120" height="50" rx="10" fill="var(--surface)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <text x="684" y="49" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="600">PostgreSQL</text>
        <text x="684" y="64" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5">Relational Store</text>

        <rect x="624" y="90" width="120" height="50" rx="10" fill="var(--surface)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <text x="684" y="113" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="600">Encrypted Store</text>
        <text x="684" y="128" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5">AES-256-GCM</text>

        <rect x="624" y="154" width="120" height="50" rx="10" fill="var(--surface)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <text x="684" y="177" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="600">Push &amp; Cache</text>
        <text x="684" y="192" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5">Redis · Expo Push</text>

        {/* Arrows */}
        <path d="M 166 55 L 216 95" stroke="var(--brand)" strokeWidth="1.6" fill="none" markerEnd="url(#arrow-brand)" />
        <path d="M 166 171 L 216 135" stroke="var(--brand)" strokeWidth="1.6" fill="none" markerEnd="url(#arrow-brand)" />
        <path d="M 360 113 L 411 113" stroke="var(--brand)" strokeWidth="1.6" fill="none" markerEnd="url(#arrow-brand)" />
        <path d="M 575 75 L 620 53" stroke="var(--brand)" strokeWidth="1.5" fill="none" markerEnd="url(#arrow-brand)" />
        <path d="M 575 113 L 620 115" stroke="var(--brand)" strokeWidth="1.5" fill="none" markerEnd="url(#arrow-brand)" />
        <path d="M 575 152 L 620 176" stroke="var(--brand)" strokeWidth="1.5" fill="none" markerEnd="url(#arrow-brand)" />
      </svg>
    </DiagramFrame>
  );
}

export function WorkflowStateDiagram() {
  return (
    <DiagramFrame
      title="Approval Workflow State Machine"
      caption="Only the active stage reviewer sees decision actions. Once Approved, the record locks; categories with a Post-Event Report unlock report submission from the event date onward and transition to Completed upon acceptance."
    >
      <svg viewBox="0 0 760 215" className="w-full min-w-[600px] h-auto" role="img" aria-label="Approval workflow state diagram">
        <defs>
          <marker id="arrow-wf" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--brand)" />
          </marker>
        </defs>

        <rect x="14" y="65" width="96" height="44" rx="10" fill="var(--surface-subtle)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <text x="62" y="91" textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontWeight="600">Draft</text>

        <rect x="150" y="65" width="110" height="44" rx="10" fill="var(--brand-soft)" stroke="var(--brand)" strokeWidth="1.5" />
        <text x="205" y="91" textAnchor="middle" fill="var(--brand)" fontSize="11.5" fontWeight="600">Submitted</text>

        <rect x="300" y="65" width="132" height="44" rx="10" fill="var(--brand-soft)" stroke="var(--brand)" strokeWidth="1.8" />
        <text x="366" y="86" textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontWeight="700">Under Review</text>
        <text x="366" y="101" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.5">Stage 1 → N</text>

        <rect x="300" y="138" width="132" height="38" rx="10" fill="var(--surface-subtle)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <text x="366" y="161" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="600">Changes Requested</text>

        <rect x="486" y="24" width="122" height="44" rx="10" fill="var(--success-soft)" stroke="var(--success)" strokeWidth="1.5" />
        <text x="547" y="45" textAnchor="middle" fill="var(--success)" fontSize="11.5" fontWeight="700">Approved</text>
        <text x="547" y="59" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.5">Locked &amp; Signed</text>

        <rect x="486" y="138" width="122" height="44" rx="10" fill="var(--danger-soft)" stroke="var(--danger)" strokeWidth="1.5" />
        <text x="547" y="164" textAnchor="middle" fill="var(--danger)" fontSize="11.5" fontWeight="600">Rejected</text>

        <rect x="646" y="24" width="102" height="44" rx="10" fill="var(--surface-subtle)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <text x="697" y="44" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="600">Cancelled</text>
        <text x="697" y="58" textAnchor="middle" fill="var(--ink-muted)" fontSize="9">Owner / Admin</text>

        <rect x="634" y="102" width="114" height="48" rx="10" fill="var(--brand-soft)" stroke="var(--brand)" strokeWidth="1.6" />
        <text x="691" y="123" textAnchor="middle" fill="var(--brand)" fontSize="11.5" fontWeight="700">Completed</text>
        <text x="691" y="138" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9">Post-Event Report</text>

        <path d="M 110 87 L 146 87" stroke="var(--brand)" strokeWidth="1.5" fill="none" markerEnd="url(#arrow-wf)" />
        <path d="M 260 87 L 296 87" stroke="var(--brand)" strokeWidth="1.5" fill="none" markerEnd="url(#arrow-wf)" />
        <path d="M 352 109 L 352 134" stroke="var(--brand)" strokeWidth="1.5" fill="none" markerEnd="url(#arrow-wf)" />
        <path d="M 382 138 L 382 113" stroke="var(--brand)" strokeWidth="1.5" fill="none" markerEnd="url(#arrow-wf)" />
        <path d="M 432 76 L 482 48" stroke="var(--brand)" strokeWidth="1.5" fill="none" markerEnd="url(#arrow-wf)" />
        <path d="M 432 98 L 482 154" stroke="var(--brand)" strokeWidth="1.5" fill="none" markerEnd="url(#arrow-wf)" />
        <path d="M 608 46 L 642 46" stroke="var(--brand)" strokeWidth="1.5" fill="none" markerEnd="url(#arrow-wf)" />
        <path d="M 594 68 L 634 114" stroke="var(--brand)" strokeWidth="1.5" fill="none" markerEnd="url(#arrow-wf)" />
      </svg>
    </DiagramFrame>
  );
}

export function ExtractionPipelineDiagram() {
  return (
    <DiagramFrame
      title="AI Document Extraction & Non-Destructive Autofill"
      caption="Gemini VLM models rotate automatically on availability and never overwrite fields already edited by the user."
    >
      <svg viewBox="0 0 760 130" className="w-full min-w-[580px] h-auto" role="img" aria-label="AI extraction pipeline diagram">
        <defs>
          <marker id="arrow-ai" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--brand)" />
          </marker>
        </defs>

        <rect x="16" y="34" width="142" height="58" rx="12" fill="var(--surface-subtle)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <text x="87" y="59" textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontWeight="600">PDF / Image Upload</text>
        <text x="87" y="76" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5">Source Proposal</text>

        <rect x="200" y="28" width="176" height="70" rx="12" fill="var(--brand-soft)" stroke="var(--brand)" strokeWidth="1.5" />
        <text x="288" y="52" textAnchor="middle" fill="var(--brand)" fontSize="11.5" fontWeight="700">Gemini VLM Rotation</text>
        <text x="288" y="69" textAnchor="middle" fill="var(--ink)" fontSize="10">3.8 → 3.5 → 3.1 Flash Lite</text>
        <text x="288" y="84" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.5">Excludes Signatures</text>

        <rect x="418" y="34" width="150" height="58" rx="12" fill="var(--surface-subtle)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <text x="493" y="59" textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontWeight="600">JSON Schema</text>
        <text x="493" y="76" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5">Logistics · Finance · Admin</text>

        <rect x="610" y="34" width="134" height="58" rx="12" fill="var(--success-soft)" stroke="var(--success)" strokeWidth="1.5" />
        <text x="677" y="59" textAnchor="middle" fill="var(--success)" fontSize="11.5" fontWeight="600">Empty-Field Fill</text>
        <text x="677" y="76" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.5">Preserves User Edits</text>

        <path d="M 158 63 L 196 63" stroke="var(--brand)" strokeWidth="1.6" fill="none" markerEnd="url(#arrow-ai)" />
        <path d="M 376 63 L 414 63" stroke="var(--brand)" strokeWidth="1.6" fill="none" markerEnd="url(#arrow-ai)" />
        <path d="M 568 63 L 606 63" stroke="var(--brand)" strokeWidth="1.6" fill="none" markerEnd="url(#arrow-ai)" />
      </svg>
    </DiagramFrame>
  );
}

export function PasscodeSigningDiagram() {
  return (
    <DiagramFrame
      title="6-Digit Reviewer Passcode & RSA-PSS Cryptographic Signing"
      caption="Every approve, reject, or change-request action requires verifying the reviewer's hashed 6-digit passcode before RSA-PSS signing."
    >
      <svg viewBox="0 0 760 150" className="w-full min-w-[600px] h-auto" role="img" aria-label="Reviewer passcode signing sequence diagram">
        <defs>
          <marker id="arrow-sig" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--brand)" />
          </marker>
        </defs>

        <rect x="16" y="42" width="142" height="62" rx="12" fill="var(--surface-subtle)" stroke="var(--line-strong)" strokeWidth="1.5" />
        <text x="87" y="68" textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontWeight="600">1. Decision Click</text>
        <text x="87" y="86" textAnchor="middle" fill="var(--ink-muted)" fontSize="9.5">Approve / Reject / Edit</text>

        <rect x="202" y="42" width="154" height="62" rx="12" fill="var(--brand-soft)" stroke="var(--brand)" strokeWidth="1.5" />
        <text x="279" y="68" textAnchor="middle" fill="var(--brand)" fontSize="11.5" fontWeight="600">2. 6-Digit Passcode</text>
        <text x="279" y="86" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.5">Reviewer Input (Web/App)</text>

        <rect x="400" y="42" width="160" height="62" rx="12" fill="var(--brand-soft)" stroke="var(--brand)" strokeWidth="1.5" />
        <text x="480" y="68" textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontWeight="600">3. Argon2id Verify</text>
        <text x="480" y="86" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.5">Server Hash Verification</text>

        <rect x="604" y="42" width="140" height="62" rx="12" fill="var(--success-soft)" stroke="var(--success)" strokeWidth="1.5" />
        <text x="674" y="68" textAnchor="middle" fill="var(--success)" fontSize="11.5" fontWeight="700">4. RSA-PSS Seal</text>
        <text x="674" y="86" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9.5">Verifiable Audit Record</text>

        <path d="M 158 73 L 198 73" stroke="var(--brand)" strokeWidth="1.6" fill="none" markerEnd="url(#arrow-sig)" />
        <path d="M 356 73 L 396 73" stroke="var(--brand)" strokeWidth="1.6" fill="none" markerEnd="url(#arrow-sig)" />
        <path d="M 560 73 L 600 73" stroke="var(--brand)" strokeWidth="1.6" fill="none" markerEnd="url(#arrow-sig)" />
      </svg>
    </DiagramFrame>
  );
}
