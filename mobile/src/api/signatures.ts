import type { DigitalSignature, SignatureVerification } from '../types/models';
import { apiRequest } from './client';

export const signaturesApi = {
  listForApproval: (approvalId: string) =>
    apiRequest<DigitalSignature[]>(`/approvals/${approvalId}/signatures`),
  verify: (signatureId: string) =>
    apiRequest<SignatureVerification>(`/signatures/${signatureId}/verify`),
};
