"""
Administrative script to create Razorpay Subscription Plans for the configured mode
(RAZORPAY_MODE=test or live) and print the Plan IDs to place in environment variables.

Usage:
    cd backend
    python -m app.workers.sync_razorpay_plans
"""

from app.core.config import get_settings
from app.modules.subscriptions.razorpay_service import create_razorpay_plan


def main() -> None:
    s = get_settings()
    mode = (s.RAZORPAY_MODE or "test").strip().lower()
    tiers = ["starter", "growth", "institution"]
    if mode == "test":
        tiers.append("test")

    print(f"Creating Razorpay plans for mode={mode}...")
    for tier_id in tiers:
        plan = create_razorpay_plan(tier_id)
        env_key = f"RAZORPAY_PLAN_{tier_id.upper()}"
        print(f"# {plan['item']['name']} ({plan['item']['amount']} paise)")
        print(f"{env_key}={plan['id']}")


if __name__ == "__main__":
    main()
