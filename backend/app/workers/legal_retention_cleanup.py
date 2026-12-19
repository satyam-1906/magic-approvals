"""
Standalone 180-day legal retention cleanup worker.

Run via an external scheduler (e.g. Render Cron Job, OS cron, or Task Scheduler)
at 03:00 AM IST (21:30 UTC) so cleanup does not depend on the web process staying awake:

    python -m app.workers.legal_retention_cleanup
"""

import asyncio
import logging

from app.core.db_init import init_db_tables
from app.modules.users.deletion_service import purge_expired_legal_retention_records

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def main() -> None:
    await init_db_tables()
    result = await purge_expired_legal_retention_records()
    logger.info("Legal retention cleanup completed: %s", result)


if __name__ == "__main__":
    asyncio.run(main())
