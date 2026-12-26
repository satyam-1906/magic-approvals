# Import all SQLAlchemy models here so Alembic autogenerate discovers every table.
from app.core.database import Base  # noqa: F401
from app.modules.users.models import (  # noqa: F401
    AuthToken,
    DevicePushToken,
    EmailVerificationOtp,
    LegalRetentionRecord,
    User,
    UserSession,
)
from app.modules.organizations.models import (  # noqa: F401
    ApprovalCategory,
    Invitation,
    Organization,
    OrganizationAccessCategory,
    OrganizationMembership,
    OrganizationSettings,
)
from app.modules.approvals.models import (  # noqa: F401
    ActivityLog,
    Approval,
    ApprovalDecision,
    ApprovalDocument,
    ApprovalWorkflowStep,
    Comment,
    DecisionVerificationChallenge,
    ExtractedRequirement,
)
from app.modules.signatures.models import (  # noqa: F401
    DigitalSignature,
    PublicKeyRecord,
)
from app.modules.notifications.models import (  # noqa: F401
    AuditLog,
    Notification,
    NotificationOutbox,
)
from app.modules.subscriptions.models import (  # noqa: F401
    SubscriptionPayment,
    SubscriptionUsage,
    SubscriptionWebhookEvent,
    UserSubscription,
)
from app.modules.contact.models import ContactInquiry  # noqa: F401
