import cv2
import mediapipe as mp

mp_hands = mp.solutions.hands

hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=1,
    min_detection_confidence=0.7,
    min_tracking_confidence=0.7
)


def detect_hand(frame):
    # Convert BGR image to RGB
    rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

    # Detect hands
    results = hands.process(rgb_frame)

    if results.multi_hand_landmarks:
        hand_landmarks = results.multi_hand_landmarks[0]

        landmarks = []

        for landmark in hand_landmarks.landmark:
            landmarks.append({
                "x": landmark.x,
                "y": landmark.y,
                "z": landmark.z
            })

        return {
            "detected": True,
            "landmarks": landmarks
        }

    return {
        "detected": False,
        "landmarks": []
    }
def recognize_gesture(landmarks):
    if not landmarks:
        return "No Hand"

    fingers = []

    # Check four fingers
    finger_tips = [8, 12, 16, 20]
    finger_pips = [6, 10, 14, 18]

    for tip, pip in zip(finger_tips, finger_pips):
        fingers.append(
            landmarks[tip]["y"] < landmarks[pip]["y"]
        )

    # Check thumb extension relative to index finger MCP
    thumb_open = (
        abs(landmarks[4]["x"] - landmarks[5]["x"]) > 0.12
    )

    fingers.append(thumb_open)
    thumb_tip = landmarks[4]
    index_tip = landmarks[8]

    distance = (
        (thumb_tip["x"] - index_tip["x"]) ** 2 +
        (thumb_tip["y"] - index_tip["y"]) ** 2
    ) ** 0.5
    print("Pinch distance:", distance, flush=True)
    if distance < 0.07:
        return "Pinch"
    if all(fingers):
        return "Open Palm"
    if fingers[0] and not any(fingers[1:4]):
        return "Index Finger"

    if not any(fingers[:4]):
        return "Closed Fist"

    return "Unknown Gesture"