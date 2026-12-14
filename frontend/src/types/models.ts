export type UserRole =
  | 'Club President'
  | 'Faculty Coordinator'
  | 'Department HOD'
  | 'Dean Administration'
  | 'Finance Officer'
  | 'Student Member'
  | 'Administrator';

export interface User {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: UserRole;
  department: string;
  avatarColor: string;
}

export interface Organization {
  id: string;
  name: string;
  shortCode: string;
  institution: string;
  type: 'Student Club' | 'Department' | 'Institute Council';
  memberCount: number;
  recentActivity: string;
  currentUserRole: UserRole;
  description: string;
  workflowTemplate: string[];
}

export interface Membership {
  id: string;
  orgId: string;
  name: string;
  email: string;
  initials: string;
  role: UserRole;
  category: 'Administrators' | 'Faculty' | 'Club Members' | 'Reviewers';
  department: string;
  status: 'Active' | 'Pending Invite' | 'Inactive';
  joinedAt: string;
}

export type ApprovalStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'changes_requested'
  | 'approved'
  | 'rejected';

export type RequirementCategory = 'logistical' | 'financial' | 'administrative';

export type RequirementStatus =
  | 'identified'
  | 'needs_confirmation'
  | 'satisfied'
  | 'blocked';

export interface FinancialBreakdown {
  estimated?: number;
  requested?: number;
  approved?: number;
  actual?: number;
}

export interface Requirement {
  id: string;
  category: RequirementCategory;
  label: string;
  value: string;
  status: RequirementStatus;
  sourceReference: string;
  notes?: string;
  financial?: FinancialBreakdown;
}

export type ApprovalStepStatus =
  | 'pending'
  | 'current'
  | 'approved'
  | 'changes_requested'
  | 'rejected'
  | 'skipped';

export interface ApprovalStep {
  id: string;
  order: number;
  reviewerName: string;
  reviewerRole: string;
  department: string;
  status: ApprovalStepStatus;
  decidedAt?: string;
  comment?: string;
}

export interface DocumentSection {
  title: string;
  body?: string[];
  keyValues?: { label: string; value: string }[];
  tableRows?: { item: string; detail: string; amount?: string }[];
}

export interface DocumentPage {
  pageNumber: number;
  heading: string;
  sections: DocumentSection[];
}

export interface ApprovalDocument {
  id: string;
  filename: string;
  fileType: string;
  pageCount: number;
  uploadedAt: string;
  uploadedBy: string;
  institutionHeader: string;
  documentTitle: string;
  documentCode: string;
  pages: DocumentPage[];
}

export interface EventSummary {
  overview: string;
  purposeAndObjectives: string;
  organizingOrganization: string;
  facultyCoordinator: string;
  targetAudience: string;
  expectedAttendance: string;
  dateAndDuration: string;
  venue: string;
  programmeHighlights: string[];
  importantRequirements: string[];
}

export type ActivityEventType =
  | 'created'
  | 'uploaded'
  | 'submitted'
  | 'assigned'
  | 'approved'
  | 'changes_requested'
  | 'rejected'
  | 'commented'
  | 'completed';

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  actorName: string;
  actorRole: string;
  actorInitials: string;
  timestamp: string;
  message: string;
  isFormalDecision: boolean;
}

export interface Approval {
  id: string;
  requestCode: string;
  orgId: string;
  title: string;
  eventType: string;
  organizationName: string;
  ownerName: string;
  ownerRole: string;
  submittedAt: string;
  eventDate: string;
  status: ApprovalStatus;
  importantDates: { label: string; date: string }[];
  document: ApprovalDocument;
  summary: EventSummary;
  requirements: Requirement[];
  steps: ApprovalStep[];
  activity: ActivityEvent[];
}

export interface PersonalSettings {
  theme: 'light' | 'dark';
  compactDensity: boolean;
  emailDigest: boolean;
  inAppDecisions: boolean;
  reducedMotionOverride: boolean;
}
