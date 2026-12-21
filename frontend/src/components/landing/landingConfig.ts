export interface TutorialItem {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  durationLabel: string;
  videoUrl: string;
  posterUrl?: string;
}

const ENV = import.meta.env as Record<string, string | undefined>;

export const TUTORIAL_ITEMS: TutorialItem[] = [
  {
    id: 'category-workflow',
    step: '01',
    title: 'Getting Started — Create Your First Approval Workflow',
    subtitle: 'Category & Chain Builder',
    description:
      'Define institutional approval categories, assign ordered or parallel reviewer stages, and lock clear escalation rules before a single request is submitted.',
    highlights: [
      'Sequential & parallel reviewer stages',
      'Role-based access categories',
      'Reusable templates per organization',
    ],
    durationLabel: '01:45',
    videoUrl: ENV.VITE_TUTORIAL_VIDEO_1_URL || '/media/Category%20creation%20workflow.mp4',
    posterUrl: ENV.VITE_TUTORIAL_POSTER_1_URL || undefined,
  },
  {
    id: 'team-collaboration',
    step: '02',
    title: 'Team Collaboration — Bring Your Entire Team Together',
    subtitle: 'Roles, Invites & Permissions',
    description:
      'Invite faculty coordinators, club leads, and department heads in bulk with fine-grained access categories, live in-app invitations, and zero external email friction.',
    highlights: [
      'Bulk member onboarding',
      'Granular view, create & review permissions',
      'In-app invitation hub',
    ],
    durationLabel: '01:30',
    videoUrl: ENV.VITE_TUTORIAL_VIDEO_2_URL || '/media/New%20Approval%20Creation.mp4',
    posterUrl: ENV.VITE_TUTORIAL_POSTER_2_URL || undefined,
  },
  {
    id: 'managing-requests',
    step: '03',
    title: 'Managing Requests — Track Every Approval in Real Time',
    subtitle: 'Live Case Files & Biometric Sign-Off',
    description:
      'Upload supporting PDFs for automatic requirement extraction, track every reviewer stage live, and authorize decisions with mobile biometric verification.',
    highlights: [
      'AI-assisted requirement extraction',
      'Threaded clarification comments',
      'Mobile biometric challenge sign-off',
    ],
    durationLabel: '02:05',
    videoUrl: ENV.VITE_TUTORIAL_VIDEO_3_URL || ENV.VITE_TUTORIAL_VIDEO_2_URL || '/media/New%20Approval%20Creation.mp4',
    posterUrl: ENV.VITE_TUTORIAL_POSTER_3_URL || ENV.VITE_TUTORIAL_POSTER_2_URL || undefined,
  },
  {
    id: 'advanced-features',
    step: '04',
    title: 'Advanced Features — Unlock the Full Potential of Magic Approvals',
    subtitle: 'RSA-PSS Signatures, Shared Calendar & PDF Export',
    description:
      'Seal approved requests with cryptographic RSA-PSS signatures, auto-publish confirmed events to your organization calendar, and export signed PDF dossiers.',
    highlights: [
      'AES-256-GCM confidential document encryption',
      'Cryptographic signature audit trail',
      'One-click signed PDF dossier export',
    ],
    durationLabel: '01:55',
    videoUrl: ENV.VITE_TUTORIAL_VIDEO_4_URL || ENV.VITE_TUTORIAL_VIDEO_1_URL || '/media/Category%20creation%20workflow.mp4',
    posterUrl: ENV.VITE_TUTORIAL_POSTER_4_URL || ENV.VITE_TUTORIAL_POSTER_1_URL || undefined,
  },
];

export const TRUST_CAPABILITIES = [
  {
    title: 'Centralized Approval Management',
    detail: 'Every document, requirement, and decision lives in one verifiable thread.',
  },
  {
    title: 'Customizable Workflows',
    detail: 'Configure multi-stage sequential or parallel chains tailored to each category.',
  },
  {
    title: 'Team Collaboration',
    detail: 'Fine-grained access categories, threaded comments, and instant notifications.',
  },
  {
    title: 'Transparent Approval Tracking',
    detail: 'Chronological activity logs, RSA-PSS signatures, and mobile biometric sign-off.',
  },
] as const;

export interface SocialLinkConfig {
  id: string;
  label: string;
  href: string;
}

export function getConfiguredSocialLinks(): SocialLinkConfig[] {
  const candidates: Array<{ id: string; label: string; value?: string }> = [
    { id: 'github', label: 'GitHub', value: ENV.VITE_SOCIAL_GITHUB_URL },
    { id: 'linkedin', label: 'LinkedIn', value: ENV.VITE_SOCIAL_LINKEDIN_URL },
    { id: 'x', label: 'X / Twitter', value: ENV.VITE_SOCIAL_X_URL },
    { id: 'youtube', label: 'YouTube', value: ENV.VITE_SOCIAL_YOUTUBE_URL },
  ];
  return candidates
    .filter((c): c is { id: string; label: string; value: string } => Boolean(c.value?.trim()))
    .map((c) => ({ id: c.id, label: c.label, href: c.value.trim() }));
}
