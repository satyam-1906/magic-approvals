export type ApprovalStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'changes_requested'
  | 'approved'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export type RequirementCategory = 'logistical' | 'financial' | 'administrative';

export type RequirementStatus =
  | 'identified'
  | 'needs_confirmation'
  | 'satisfied'
  | 'blocked';

export type ApprovalStepStatus =
  | 'pending'
  | 'current'
  | 'approved'
  | 'changes_requested'
  | 'rejected'
  | 'skipped';

export interface User {
  id: string;
  email: string;
  full_name: string;
  department: string;
  avatar_url?: string | null;
  is_email_verified: boolean;
  has_password?: boolean;
  has_signature_image?: boolean;
  has_reviewer_passcode?: boolean;
  date_of_birth?: string | null;
  created_at?: string;
}

export interface Organization {
  id: string;
  name: string;
  short_code: string;
  institution: string;
  org_type: string;
  description: string;
  logo_url?: string | null;
  workflow_template: string[];
  current_user_role: string;
  current_user_permissions?: string[];
  member_count: number;
  created_at: string;
}

export interface ApprovalCategoryLayer {
  layer_order: number;
  layer_name: string;
  approver_user_id: string;
  approver_name: string;
  approver_role: string;
  department: string;
}

export interface ApprovalCategory {
  id: string;
  organization_id: string;
  name: string;
  layers: ApprovalCategoryLayer[];
  post_event_report_required?: boolean;
  post_event_layers?: ApprovalCategoryLayer[];
  post_event_reviewer_user_id?: string | null;
  post_event_reviewer_name?: string | null;
  post_event_reviewer_role?: string | null;
  created_at: string;
}

export interface OrganizationSettings {
  organization_id: string;
  require_digital_signature_on_approve: boolean;
  encrypt_confidential_documents: boolean;
  allow_parallel_steps: boolean;
  notification_preferences: Record<string, unknown>;
}

export interface PermissionDefinition {
  key: string;
  group: string;
  label: string;
  mode: 'read' | 'write';
}

export interface AccessCategory {
  id?: string | null;
  name: string;
  description: string;
  permissions: string[];
  is_builtin: boolean;
}

export interface AccessCatalogResponse {
  catalog: PermissionDefinition[];
  categories: AccessCategory[];
}

export interface OrganizationMember {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  role: string;
  access_category: string;
  permissions: string[];
  department: string;
  status: string;
  joined_at: string;
}

export interface OrganizationInvitation {
  id: string;
  organization_id: string;
  organization_name?: string | null;
  organization_short_code?: string | null;
  invited_by_name?: string | null;
  email: string;
  role: string;
  access_category: string;
  permissions: string[];
  department: string;
  status: 'pending' | 'accepted' | 'rejected';
  expires_at: string;
  accepted_at?: string | null;
  rejected_at?: string | null;
  created_at?: string | null;
}

export interface WorkflowStep {
  id: string;
  step_order: number;
  parallel_group: number;
  is_parallel: boolean;
  reviewer_user_id?: string | null;
  reviewer_name: string;
  reviewer_role: string;
  department: string;
  status: ApprovalStepStatus;
  decided_at?: string | null;
  comment?: string | null;
}

export interface Requirement {
  id: string;
  approval_id: string;
  category: RequirementCategory;
  label: string;
  value: string;
  quantity?: string | null;
  estimated_cost?: number | null;
  approved_cost?: number | null;
  responsible_department?: string | null;
  status: RequirementStatus;
  source_reference: string;
  notes?: string | null;
  updated_at: string;
  finance_required?: boolean;
  post_event_report_required?: boolean;
  post_event_report_status?: string;
}

export interface ApprovalDocument {
  id: string;
  approval_id: string;
  version: number;
  filename: string;
  mime_type: string;
  size_bytes: number;
  sha256_hash: string;
  storage_provider: string;
  is_encrypted: boolean;
  doc_type?: string;
  created_at: string;
}

export interface CommentItem {
  id: string;
  approval_id: string;
  author_id: string;
  author_name: string;
  parent_id?: string | null;
  body: string;
  created_at: string;
}

export interface ActivityEvent {
  id: string;
  actor_name: string;
  actor_role: string;
  event_type: string;
  message: string;
  is_formal_decision: boolean;
  created_at: string;
}

export interface DigitalSignature {
  id: string;
  approval_id: string;
  signer_id: string;
  signer_name: string;
  document_hash: string;
  document_version: number;
  decision_value: string;
  signed_at_iso: string;
  payload_sha256: string;
  algorithm: string;
  created_at: string;
}

export interface SignatureVerification {
  signature_id: string;
  is_signature_valid: boolean;
  is_document_hash_matching: boolean;
  algorithm: string;
  signed_document_hash: string;
  current_document_hash: string;
  disclaimer: string;
}

export interface ApprovalListItem {
  id: string;
  request_code: string;
  organization_id: string;
  organization_name: string;
  title: string;
  category_name?: string | null;
  event_type: string;
  event_date: string;
  venue: string;
  status: ApprovalStatus;
  owner_name: string;
  current_reviewer?: string | null;
  submitted_at?: string | null;
  updated_at: string;
  finance_required?: boolean;
  post_event_report_required?: boolean;
  post_event_report_status?: string;
}

export interface ApprovalDetail {
  id: string;
  request_code: string;
  organization_id: string;
  organization_name: string;
  created_by: string;
  owner_name: string;
  owner_deleted?: boolean;
  title: string;
  category_name?: string | null;
  event_type: string;
  event_date: string;
  venue: string;
  status: ApprovalStatus;
  summary_json: Record<string, unknown>;
  important_dates: { label: string; date: string }[];
  current_version: number;
  submitted_at?: string | null;
  created_at: string;
  updated_at: string;
  finance_required?: boolean;
  post_event_report_required?: boolean;
  post_event_report_status?: string;
  post_event_report_active?: boolean;
  post_event_reviewer_user_id?: string | null;
  post_event_reviewer_name?: string | null;
  post_event_reviewer_role?: string | null;
  post_event_report_comment?: string | null;
  steps: WorkflowStep[];
  post_event_steps?: WorkflowStep[];
  requirements: Requirement[];
  documents: ApprovalDocument[];
  comments: CommentItem[];
  activity: ActivityEvent[];
  signatures: DigitalSignature[];
}

export interface OrganizationMetrics {
  total_approvals: number;
  pending_approvals: number;
  approved_approvals: number;
  rejected_approvals: number;
  changes_requested_approvals: number;
  completion_rate_pct: number;
  rejection_rate_pct: number;
  avg_approval_hours: number;
  status_breakdown: Record<string, number>;
}

export interface PersonalSettings {
  theme: 'light' | 'dark';
  inAppDecisions: boolean;
}

export interface VerificationChallenge {
  id: string;
  approval_id: string;
  approval_title: string;
  request_code: string;
  organization_id: string;
  organization_name: string;
  user_id: string;
  decision: 'approved' | 'rejected' | 'changes_requested';
  comment?: string | null;
  status: 'pending' | 'completed' | 'cancelled' | 'expired';
  verification_method?: string | null;
  expires_at: string;
  completed_at?: string | null;
  created_at: string;
  approval?: ApprovalDetail | null;
}

export interface DocumentExtractionResult {
  event_details: {
    title?: string | null;
    event_type?: string | null;
    event_date?: string | null;
    venue?: string | null;
  };
  summary: {
    overview?: string | null;
    purpose?: string | null;
    organizing_body?: string | null;
    faculty_coordinator?: string | null;
    target_audience?: string | null;
    expected_attendance?: string | null;
    programme_highlights?: string[];
  };
  important_dates: { label: string; date: string }[];
  requirements: {
    category: RequirementCategory;
    label: string;
    value: string;
    quantity?: string | null;
    estimated_cost?: number | null;
    responsible_department?: string | null;
    source_reference: string;
    notes?: string | null;
  }[];
  model_used?: string | null;
}

export interface SubscriptionPlan {
  tier_id: string;
  display_name: string;
  price_inr: number;
  amount_paise: number;
  currency: string;
  billing_interval: string;
  organizations_limit: number;
  members_per_org_limit: number;
  workflows_per_org_limit?: number | null;
  monthly_approvals_per_org_limit: number;
  recommended: boolean;
  test_mode_only: boolean;
}

export interface UserSubscription {
  id?: string | null;
  tier_id: string;
  display_name: string;
  status: string;
  billing_interval: string;
  amount_paise: number;
  price_inr: number;
  currency: string;
  razorpay_subscription_id?: string | null;
  current_period_start?: string | null;
  current_period_end?: string | null;
  next_billing_at?: string | null;
  activated_at?: string | null;
  cancelled_at?: string | null;
  cancel_at_cycle_end: boolean;
  scheduled_tier_id?: string | null;
  grace_until?: string | null;
  payment_method?: string | null;
  is_entitled: boolean;
  razorpay_mode: string;
  live_purchases_enabled: boolean;
}

export interface OrgUsage {
  organization_id: string;
  organization_name: string;
  short_code: string;
  is_owner: boolean;
  owner_tier_id: string;
  owner_tier_name: string;
  members_used: number;
  members_limit: number;
  workflows_used: number;
  workflows_limit?: number | null;
  monthly_approvals_used: number;
  monthly_approvals_limit: number;
  period_year: number;
  period_month: number;
}

export interface AccountUsage {
  tier_id: string;
  display_name: string;
  organizations_owned: number;
  organizations_limit: number;
  organizations: OrgUsage[];
}

export interface CheckoutResponse {
  subscription_id: string;
  razorpay_subscription_id: string;
  razorpay_key_id: string;
  tier_id: string;
  display_name: string;
  amount_paise: number;
  currency: string;
  prefill_name: string;
  prefill_email: string;
  mode: string;
}

export interface SubscriptionPayment {
  id: string;
  subscription_id?: string | null;
  razorpay_payment_id: string;
  razorpay_invoice_id?: string | null;
  amount_paise: number;
  currency: string;
  status: string;
  payment_method?: string | null;
  invoice_url?: string | null;
  paid_at?: string | null;
  created_at: string;
}

export interface SubscriptionInvoice {
  invoice_id: string;
  razorpay_payment_id: string;
  amount_paise: number;
  currency: string;
  status: string;
  invoice_url?: string | null;
  issued_at?: string | null;
}

export interface SubscriptionLimitDetail {
  code: 'SUBSCRIPTION_LIMIT_REACHED';
  resource: 'organizations' | 'members' | 'workflows' | 'monthly_approvals' | string;
  current_usage: number;
  limit: number;
  tier_id: string;
  message: string;
}
