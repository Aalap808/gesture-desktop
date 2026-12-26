import redis
import time

r = redis.Redis(
    host="redis",
    port=6379,
    decode_responses=True
)

while True:
    try:
        r.set("message", "Hello from Docker Compose!")
        print(r.get("message"))
        break
    except redis.exceptions.ConnectionError:
        print("Waiting for Redis...")
        time.sleep(2)
