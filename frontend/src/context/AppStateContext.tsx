import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEMO_USER,
  INITIAL_MEMBERSHIPS,
  INITIAL_ORGANIZATIONS,
} from '../data/mockUserAndOrgs';
import { INITIAL_APPROVALS } from '../data/mockApprovals';
import type {
  ActivityEvent,
  Approval,
  ApprovalStatus,
  Membership,
  Organization,
  PersonalSettings,
  RequirementStatus,
  User,
  UserRole,
} from '../types/models';
import { formatNowTimestamp, getInitials } from '../utils/format';

interface AppState {
  isAuthenticated: boolean;
  user: User;
  organizations: Organization[];
  memberships: Membership[];
  approvals: Approval[];
  personalSettings: PersonalSettings;
}

interface AppContextValue extends AppState {
  login: (email: string, remember?: boolean) => void;
  demoLogin: () => void;
  register: (name: string, email: string, department: string) => void;
  logout: () => void;
  createOrganization: (name: string, type: Organization['type'], description: string) => Organization;
  joinOrganization: (code: string) => Organization | null;
  updateOrganization: (orgId: string, patch: Partial<Organization>) => void;
  inviteMember: (
    orgId: string,
    name: string,
    email: string,
    role: UserRole,
    department: string
  ) => void;
  createApproval: (payload: {
    orgId: string;
    title: string;
    eventType: string;
    eventDate: string;
    venue: string;
    budgetEstimate: number;
    overview: string;
  }) => Approval;
  addComment: (approvalId: string, message: string) => void;
  submitDecision: (
    approvalId: string,
    decision: 'approved' | 'changes_requested' | 'rejected',
    comment: string
  ) => void;
  updateRequirementStatus: (
    approvalId: string,
    requirementId: string,
    status: RequirementStatus
  ) => void;
  updatePersonalSettings: (patch: Partial<PersonalSettings>) => void;
  resetDemoState: () => void;
}

const STORAGE_KEY = 'magic_approvals_demo_state_v1';

const DEFAULT_SETTINGS: PersonalSettings = {
  theme: 'light',
  compactDensity: false,
  emailDigest: true,
  inAppDecisions: true,
  reducedMotionOverride: false,
};

function buildInitialState(): AppState {
  return {
    isAuthenticated: false,
    user: DEMO_USER,
    organizations: INITIAL_ORGANIZATIONS,
    memberships: INITIAL_MEMBERSHIPS,
    approvals: INITIAL_APPROVALS,
    personalSettings: DEFAULT_SETTINGS,
  };
}

function loadPersistedState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      isAuthenticated: Boolean(parsed.isAuthenticated),
      user: parsed.user ?? DEMO_USER,
      organizations: parsed.organizations ?? INITIAL_ORGANIZATIONS,
      memberships: parsed.memberships ?? INITIAL_MEMBERSHIPS,
      approvals: parsed.approvals ?? INITIAL_APPROVALS,
      personalSettings: { ...DEFAULT_SETTINGS, ...(parsed.personalSettings ?? {}) },
    };
  } catch {
    return buildInitialState();
  }
}

const AppStateContext = createContext<AppContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadPersistedState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.personalSettings.theme);
  }, [state.personalSettings.theme]);

  const login = (email: string) => {
    const trimmed = email.trim();
    const nameFromEmail = trimmed.split('@')[0]?.replace(/[._]/g, ' ') || 'Demo Reviewer';
    const formattedName =
      trimmed.toLowerCase() === DEMO_USER.email.toLowerCase()
        ? DEMO_USER.name
        : nameFromEmail.replace(/\b\w/g, (c) => c.toUpperCase());

    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      user:
        trimmed.toLowerCase() === DEMO_USER.email.toLowerCase()
          ? DEMO_USER
          : {
              ...prev.user,
              name: formattedName,
              email: trimmed,
              initials: getInitials(formattedName),
            },
    }));
  };

  const demoLogin = () => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      user: DEMO_USER,
    }));
  };

  const register = (name: string, email: string, department: string) => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      user: {
        id: `usr_${Date.now()}`,
        name: name.trim(),
        email: email.trim(),
        initials: getInitials(name),
        role: 'Club President',
        department: department.trim() || 'Student Affairs',
        avatarColor: '#3457D5',
      },
    }));
  };

  const logout = () => {
    setState((prev) => ({ ...prev, isAuthenticated: false }));
  };

  const createOrganization = (
    name: string,
    type: Organization['type'],
    description: string
  ): Organization => {
    const cleanName = name.trim();
    const shortCode = cleanName
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 4)
      .toUpperCase();

    const newOrg: Organization = {
      id: `org_${Date.now()}`,
      name: cleanName,
      shortCode: shortCode || 'ORG',
      institution: 'National Institute of Engineering & Technology',
      type,
      memberCount: 1,
      recentActivity: 'Organization workspace created in demo mode',
      currentUserRole: 'Administrator',
      description: description.trim() || 'Institutional approval workspace.',
      workflowTemplate: [
        'Club President',
        'Faculty Coordinator',
        'Dean Administration',
        'Finance Department',
      ],
    };

    const newMember: Membership = {
      id: `mem_${Date.now()}`,
      orgId: newOrg.id,
      name: state.user.name,
      email: state.user.email,
      initials: state.user.initials,
      role: 'Administrator',
      category: 'Administrators',
      department: state.user.department,
      status: 'Active',
      joinedAt: 'Dec 2026',
    };

    setState((prev) => ({
      ...prev,
      organizations: [newOrg, ...prev.organizations],
      memberships: [newMember, ...prev.memberships],
    }));

    return newOrg;
  };

  const joinOrganization = (code: string): Organization | null => {
    const normalized = code.trim().toLowerCase();
    const target = state.organizations.find(
      (org) =>
        org.shortCode.toLowerCase() === normalized ||
        org.id.toLowerCase() === normalized ||
        org.name.toLowerCase().includes(normalized)
    );
    if (!target) return null;

    setState((prev) => ({
      ...prev,
      organizations: prev.organizations.map((o) =>
        o.id === target.id ? { ...o, memberCount: o.memberCount + 1 } : o
      ),
    }));
    return target;
  };

  const updateOrganization = (orgId: string, patch: Partial<Organization>) => {
    setState((prev) => ({
      ...prev,
      organizations: prev.organizations.map((org) =>
        org.id === orgId ? { ...org, ...patch } : org
      ),
    }));
  };

  const inviteMember = (
    orgId: string,
    name: string,
    email: string,
    role: UserRole,
    department: string
  ) => {
    const category: Membership['category'] =
      role === 'Administrator'
        ? 'Administrators'
        : role === 'Faculty Coordinator' || role === 'Department HOD'
          ? 'Faculty'
          : role === 'Dean Administration' || role === 'Finance Officer'
            ? 'Reviewers'
            : 'Club Members';

    const member: Membership = {
      id: `mem_${Date.now()}`,
      orgId,
      name: name.trim(),
      email: email.trim(),
      initials: getInitials(name),
      role,
      category,
      department: department.trim() || 'General',
      status: 'Pending Invite',
      joinedAt: 'Invited Dec 2026',
    };

    setState((prev) => ({
      ...prev,
      memberships: [member, ...prev.memberships],
      organizations: prev.organizations.map((org) =>
        org.id === orgId ? { ...org, memberCount: org.memberCount + 1 } : org
      ),
    }));
  };

  const createApproval = (payload: {
    orgId: string;
    title: string;
    eventType: string;
    eventDate: string;
    venue: string;
    budgetEstimate: number;
    overview: string;
  }): Approval => {
    const org =
      state.organizations.find((o) => o.id === payload.orgId) ?? state.organizations[0];
    const timestamp = formatNowTimestamp();
    const requestCode = `MA-2026-${Math.floor(430 + Math.random() * 500)}`;

    const newApproval: Approval = {
      id: `apr_${Date.now()}`,
      requestCode,
      orgId: org.id,
      title: payload.title.trim(),
      eventType: payload.eventType.trim() || 'Institutional Event',
      organizationName: org.name,
      ownerName: state.user.name,
      ownerRole: state.user.role,
      submittedAt: timestamp,
      eventDate: payload.eventDate.trim() || 'TBD',
      status: 'submitted',
      importantDates: [{ label: 'Proposed Event Date', date: payload.eventDate || 'TBD' }],
      document: {
        id: `doc_${Date.now()}`,
        filename: `${payload.title.trim().replace(/\s+/g, '_')}_Proposal.pdf`,
        fileType: 'PDF Document (Sample)',
        pageCount: 1,
        uploadedAt: timestamp,
        uploadedBy: state.user.name,
        institutionHeader: `${org.institution.toUpperCase()} · ${org.name.toUpperCase()}`,
        documentTitle: 'Event Approval Request Dossier',
        documentCode: `NIET/${org.shortCode}/2026/${requestCode.slice(-4)}`,
        pages: [
          {
            pageNumber: 1,
            heading: 'Section 1 · Submitted Proposal Overview',
            sections: [
              {
                title: '1.1 Event Details',
                keyValues: [
                  { label: 'Title', value: payload.title.trim() },
                  { label: 'Event Type', value: payload.eventType.trim() || 'Institutional Event' },
                  { label: 'Proposed Date', value: payload.eventDate.trim() || 'Not specified' },
                  { label: 'Venue', value: payload.venue.trim() || 'Not specified' },
                  {
                    label: 'Estimated Budget',
                    value:
                      payload.budgetEstimate > 0
                        ? `₹${payload.budgetEstimate.toLocaleString('en-IN')}`
                        : 'Not specified',
                  },
                ],
              },
              {
                title: '1.2 Narrative Overview',
                body: [payload.overview.trim() || 'No narrative overview provided.'],
              },
            ],
          },
        ],
      },
      summary: {
        overview: payload.overview.trim() || 'Draft submission created in demo workspace.',
        purposeAndObjectives: 'Institutional review and resource coordination.',
        organizingOrganization: org.name,
        facultyCoordinator: 'Pending assignment',
        targetAudience: 'Campus students & faculty',
        expectedAttendance: 'Not specified',
        dateAndDuration: payload.eventDate.trim() || 'Not specified',
        venue: payload.venue.trim() || 'Not specified',
        programmeHighlights: ['Initial proposal submitted for review'],
        importantRequirements: ['Awaiting full logistical & administrative confirmation'],
      },
      requirements: [
        {
          id: `req_${Date.now()}_1`,
          category: 'logistical',
          label: 'Venue Allocation',
          value: payload.venue.trim() || 'Not specified',
          status: payload.venue.trim() ? 'identified' : 'needs_confirmation',
          sourceReference: 'Page 1 · Section 1.1',
        },
        {
          id: `req_${Date.now()}_2`,
          category: 'financial',
          label: 'Estimated Event Budget',
          value:
            payload.budgetEstimate > 0
              ? `₹${payload.budgetEstimate.toLocaleString('en-IN')} estimated`
              : 'Not specified',
          status: payload.budgetEstimate > 0 ? 'identified' : 'needs_confirmation',
          sourceReference: 'Page 1 · Section 1.1',
          financial:
            payload.budgetEstimate > 0
              ? { estimated: payload.budgetEstimate, requested: payload.budgetEstimate }
              : undefined,
        },
        {
          id: `req_${Date.now()}_3`,
          category: 'administrative',
          label: 'Faculty Coordinator Sign-Off',
          value: 'Not specified',
          status: 'needs_confirmation',
          sourceReference: 'Page 1 · Section 1.1',
        },
      ],
      steps: [
        {
          id: `step_${Date.now()}_1`,
          order: 1,
          reviewerName: state.user.name,
          reviewerRole: state.user.role,
          department: state.user.department,
          status: 'approved',
          decidedAt: timestamp,
          comment: 'Initial request submitted.',
        },
        {
          id: `step_${Date.now()}_2`,
          order: 2,
          reviewerName: 'Prof. Rajeshwari Iyer',
          reviewerRole: 'Faculty Coordinator',
          department: 'Computer Science & Engineering',
          status: 'current',
        },
        {
          id: `step_${Date.now()}_3`,
          order: 3,
          reviewerName: 'Dr. Meera Kulkarni',
          reviewerRole: 'Dean Administration',
          department: 'Office of Student & Academic Affairs',
          status: 'pending',
        },
      ],
      activity: [
        {
          id: `act_${Date.now()}`,
          type: 'submitted',
          actorName: state.user.name,
          actorRole: state.user.role,
          actorInitials: state.user.initials,
          timestamp,
          message: `Created and submitted ${payload.title.trim()} (${requestCode}).`,
          isFormalDecision: true,
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      approvals: [newApproval, ...prev.approvals],
    }));

    return newApproval;
  };

  const addComment = (approvalId: string, message: string) => {
    const clean = message.trim();
    if (!clean) return;
    const timestamp = formatNowTimestamp();

    const event: ActivityEvent = {
      id: `act_${Date.now()}`,
      type: 'commented',
      actorName: state.user.name,
      actorRole: state.user.role,
      actorInitials: state.user.initials,
      timestamp,
      message: clean,
      isFormalDecision: false,
    };

    setState((prev) => ({
      ...prev,
      approvals: prev.approvals.map((apr) =>
        apr.id === approvalId ? { ...apr, activity: [...apr.activity, event] } : apr
      ),
    }));
  };

  const submitDecision = (
    approvalId: string,
    decision: 'approved' | 'changes_requested' | 'rejected',
    comment: string
  ) => {
    const timestamp = formatNowTimestamp();
    const cleanComment = comment.trim();

    setState((prev) => ({
      ...prev,
      approvals: prev.approvals.map((apr) => {
        if (apr.id !== approvalId) return apr;

        const currentIndex = apr.steps.findIndex(
          (s) => s.status === 'current' || s.status === 'changes_requested'
        );
        if (currentIndex === -1) return apr;

        const currentStep = apr.steps[currentIndex];
        const updatedSteps = apr.steps.map((step, idx) => {
          if (idx === currentIndex) {
            return {
              ...step,
              status: decision,
              decidedAt: timestamp,
              comment: cleanComment || undefined,
            };
          }
          if (decision === 'approved' && idx === currentIndex + 1) {
            return { ...step, status: 'current' as const };
          }
          return step;
        });

        const allApproved =
          decision === 'approved' && currentIndex === apr.steps.length - 1;

        let nextStatus: ApprovalStatus = apr.status;
        if (decision === 'rejected') nextStatus = 'rejected';
        else if (decision === 'changes_requested') nextStatus = 'changes_requested';
        else if (allApproved) nextStatus = 'approved';
        else nextStatus = 'under_review';

        const actionLabel =
          decision === 'approved'
            ? allApproved
              ? `Approved final stage (${currentStep.reviewerRole}). Request is now fully approved.`
              : `Approved stage ${currentStep.order} (${currentStep.reviewerRole}).`
            : decision === 'changes_requested'
              ? `Requested changes at stage ${currentStep.order} (${currentStep.reviewerRole}).`
              : `Rejected request at stage ${currentStep.order} (${currentStep.reviewerRole}).`;

        const newEvent: ActivityEvent = {
          id: `act_${Date.now()}`,
          type: allApproved ? 'completed' : decision,
          actorName: state.user.name,
          actorRole: currentStep.reviewerRole,
          actorInitials: state.user.initials,
          timestamp,
          message: cleanComment ? `${actionLabel} Note: "${cleanComment}"` : actionLabel,
          isFormalDecision: true,
        };

        return {
          ...apr,
          status: nextStatus,
          steps: updatedSteps,
          activity: [...apr.activity, newEvent],
        };
      }),
    }));
  };

  const updateRequirementStatus = (
    approvalId: string,
    requirementId: string,
    status: RequirementStatus
  ) => {
    setState((prev) => ({
      ...prev,
      approvals: prev.approvals.map((apr) => {
        if (apr.id !== approvalId) return apr;
        return {
          ...apr,
          requirements: apr.requirements.map((req) =>
            req.id === requirementId ? { ...req, status } : req
          ),
        };
      }),
    }));
  };

  const updatePersonalSettings = (patch: Partial<PersonalSettings>) => {
    setState((prev) => ({
      ...prev,
      personalSettings: { ...prev.personalSettings, ...patch },
    }));
  };

  const resetDemoState = () => {
    const fresh = buildInitialState();
    fresh.isAuthenticated = true;
    setState(fresh);
  };

  return (
    <AppStateContext.Provider
      value={{
        ...state,
        login,
        demoLogin,
        register,
        logout,
        createOrganization,
        joinOrganization,
        updateOrganization,
        inviteMember,
        createApproval,
        addComment,
        submitDecision,
        updateRequirementStatus,
        updatePersonalSettings,
        resetDemoState,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}
