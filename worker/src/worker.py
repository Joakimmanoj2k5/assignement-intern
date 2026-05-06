"""
AI Task Processing Worker
Processes tasks from the BullMQ Redis queue and updates MongoDB.
"""

import asyncio
import signal
import sys
import logging
from datetime import datetime, timezone

from bullmq import Worker
from pymongo import MongoClient
from bson import ObjectId

from config import MONGO_URI, WORKER_CONCURRENCY, get_redis_config
from operations import execute_operation

# ─── Logging Setup ──────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger("worker")

# ─── MongoDB Connection ─────────────────────────────────────────
mongo_client = MongoClient(MONGO_URI)
db = mongo_client.get_default_database()
tasks_collection = db["tasks"]

# ─── Shutdown Flag ───────────────────────────────────────────────
shutdown_event = asyncio.Event()


def add_log_entry(task_id: str, message: str, level: str = "info"):
    """Add a log entry to a task document."""
    tasks_collection.update_one(
        {"_id": ObjectId(task_id)},
        {
            "$push": {
                "logs": {
                    "message": message,
                    "level": level,
                    "timestamp": datetime.now(timezone.utc),
                }
            }
        },
    )


async def process_task(job, token):
    """
    Process a single task job from the queue.

    Args:
        job: BullMQ job object with data containing taskId, operation, inputText
        token: Job token for BullMQ acknowledgment
    """
    task_id = job.data.get("taskId")
    operation = job.data.get("operation")
    input_text = job.data.get("inputText")

    logger.info(f"Processing task {task_id} | Operation: {operation}")

    try:
        # Update status to 'running'
        tasks_collection.update_one(
            {"_id": ObjectId(task_id)},
            {
                "$set": {
                    "status": "running",
                    "updatedAt": datetime.now(timezone.utc),
                }
            },
        )
        add_log_entry(task_id, f"Worker picked up job. Operation: {operation}")

        # Execute the operation
        result = execute_operation(operation, input_text)

        # Simulate some processing time for realism
        await asyncio.sleep(1.5)

        # Update status to 'success' with result
        tasks_collection.update_one(
            {"_id": ObjectId(task_id)},
            {
                "$set": {
                    "status": "success",
                    "result": result,
                    "updatedAt": datetime.now(timezone.utc),
                }
            },
        )
        add_log_entry(
            task_id,
            f"Task completed successfully. Result length: {len(result)} chars",
        )

        logger.info(f"Task {task_id} completed successfully")
        return result

    except Exception as e:
        error_msg = str(e)
        logger.error(f"Task {task_id} failed: {error_msg}")

        # Update status to 'failed'
        tasks_collection.update_one(
            {"_id": ObjectId(task_id)},
            {
                "$set": {
                    "status": "failed",
                    "updatedAt": datetime.now(timezone.utc),
                }
            },
        )
        add_log_entry(task_id, f"Task failed: {error_msg}", level="error")

        raise


async def main():
    """Main worker entry point."""
    redis_config = get_redis_config()

    logger.info("=" * 60)
    logger.info("AI Task Processing Worker Starting")
    logger.info(f"Redis: {redis_config['host']}:{redis_config['port']}")
    logger.info(f"MongoDB: {MONGO_URI}")
    logger.info(f"Concurrency: {WORKER_CONCURRENCY}")
    logger.info("=" * 60)

    worker = Worker(
        "task-processing",
        process_task,
        {
            "connection": redis_config,
            "concurrency": WORKER_CONCURRENCY,
            "autorun": True,
        },
    )

    # Graceful shutdown handler
    def handle_shutdown(signum, frame):
        sig_name = signal.Signals(signum).name
        logger.info(f"Received {sig_name}, initiating graceful shutdown...")
        shutdown_event.set()

    signal.signal(signal.SIGTERM, handle_shutdown)
    signal.signal(signal.SIGINT, handle_shutdown)

    logger.info("Worker is ready and listening for jobs...")

    # Keep running until shutdown signal
    try:
        while not shutdown_event.is_set():
            await asyncio.sleep(1)
    except asyncio.CancelledError:
        pass
    finally:
        logger.info("Closing worker...")
        await worker.close()
        mongo_client.close()
        logger.info("Worker shut down gracefully")


if __name__ == "__main__":
    asyncio.run(main())
