import os
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/ai-task-platform")
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
WORKER_CONCURRENCY = int(os.getenv("WORKER_CONCURRENCY", "5"))

# Parse Redis URL for host and port
def get_redis_config():
    """Parse Redis URL into host, port, db components."""
    url = REDIS_URL.replace("redis://", "")
    parts = url.split(":")
    host = parts[0] if parts[0] else "localhost"
    port = int(parts[1].split("/")[0]) if len(parts) > 1 else 6379
    db = 0
    if "/" in url:
        db_str = url.split("/")[-1]
        if db_str:
            db = int(db_str)
    return {"host": host, "port": port, "db": db}
