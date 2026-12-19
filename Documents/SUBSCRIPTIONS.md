# Magic Approvals — Subscription, Billing & Razorpay Integration

## 1. Pricing & Tiers (INR / Month)

| Tier ID | Display Name | Price (INR/mo) | Organizations Owned | Team Members / Org | Workflows / Org | Monthly Approvals / Org (IST) | Availability |
|---|---|---:|---:|---:|---:|---:|---|
| `free` | Free | ₹0 | 1 | 10 | 3 | 30 | Always |
| `starter` | Starter | ₹499 | 1 | 25 | 10 | 150 | Paid (Test & Live) |
| `growth` | Growth | ₹1,499 | 3 | 75 | 30 | 750 | Paid (Test & Live) |
| `institution` | Institution | ₹3,999 | 10 | 200 | Unlimited | 3,000 | Paid (Test & Live) |
| `test` | Test Plan | ₹5 | 1 | 25 | 10 | 150 | **Razorpay Test Mode only** |

### Strict Feature Restriction Policy
Only the **4 resources** listed above are restricted by subscription tier. All other features (AI document extraction, digital signatures, PDF export, custom RBAC categories, calendar, notifications, mobile app, etc.) remain available to all tiers.

- **Ownership**: Subscriptions are owned at the **user account level** (`Organization.created_by`), not per organization.
- **Monthly Reset**: Approval request usage resets on the 1st of each calendar month in **IST (`Asia/Kolkata`)**. Draft creation and approval resubmissions do not consume monthly allowance.

---

## 2. Backend Environment Variables

Configure these in `backend/.env` (or Render environment variables):

```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
RAZORPAY_WEBHOOK_SECRET=xxxxxxxxxxxxxxxxxxxx
RAZORPAY_MODE=test                   # "test" or "live"
RAZORPAY_LIVE_PURCHASES_ENABLED=false # Set "true" only when switching to Live Mode
RAZORPAY_PLAN_STARTER=plan_xxxxxxxxxxxx
RAZORPAY_PLAN_GROWTH=plan_xxxxxxxxxxxx
RAZORPAY_PLAN_INSTITUTION=plan_xxxxxxxxxxxx
RAZORPAY_PLAN_TEST=plan_xxxxxxxxxxxx  # Test Mode only
SUBSCRIPTION_GRACE_PERIOD_DAYS=5
```

### Syncing Razorpay Plans
You can create the monthly plans automatically in Razorpay using the CLI helper:

```bash
cd backend
python -m app.workers.sync_razorpay_plans
```

Copy the output `RAZORPAY_PLAN_*` IDs into your environment.

---

## 3. Razorpay Webhook Configuration

1. In the Razorpay Dashboard (**Settings → Webhooks**), add a webhook URL:
   - `https://<your-backend-domain>/api/v1/subscriptions/webhook`
2. Set the **Secret** to match `RAZORPAY_WEBHOOK_SECRET`.
3. Subscribe to events:
   - `subscription.authenticated`
   - `subscription.activated`
   - `subscription.charged`
   - `subscription.pending`
   - `subscription.halted`
   - `subscription.cancelled`
   - `subscription.completed`
   - `payment.failed`

All webhook deliveries are verified using HMAC-SHA256 (`X-Razorpay-Signature`) and stored idempotently in `subscription_webhook_events`.
