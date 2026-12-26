
from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware

import cv2
import numpy as np

from app.gestures import detect_hand, recognize_gesture

app = FastAPI(title="Gesture OS Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Gesture OS Backend is running!",
        "status": "online"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/detect")
async def detect(request: Request):
    image_bytes = await request.body()

    image_array = np.frombuffer(image_bytes, np.uint8)
    frame = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

    if frame is None:
        raise HTTPException(
            status_code=400,
            detail="Invalid image received"
        )

    result = detect_hand(frame)

    gesture = "No Hand"

    if result["detected"]:
        gesture = recognize_gesture(result["landmarks"])

    return {
        "detected": result["detected"],
        "landmarks": result["landmarks"],
        "gesture": gesture
    }
