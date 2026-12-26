import { useEffect,  useRef, useState } from "react";
import {
  Play,
  Music2,
  Mail,
  Code2,
  Settings,
  Camera,
  Power,
  Monitor,
  Hand,
  Command
} from "lucide-react";

import "./App.css";
import { FaYoutube } from "react-icons/fa6";
import { FaXTwitter } from "react-icons/fa6";
import { SiGmail } from "react-icons/si";
import { SiAnthropic } from "react-icons/si";

const apps = [
  { name: "YouTube", icon: Play, color: "#ff3333", url: "https://youtube.com" },
  { name: "Spotify", icon: Music2, color: "#1ed760", url: "https://open.spotify.com" },
  { name: "Gmail", icon: Mail, color: "#ea4335", url: "https://gmail.com" },
  { name: "GitHub", icon: Code2, color: "#ffffff", url: "https://github.com" },
];
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17]
];

const FLOATING_APPS = [
  {
    name: "YouTube",
    url: "https://www.youtube.com",
    icon: <img src="/icons/youtube.svg" alt="YouTube" />,
  },
  {
    name: "Twitter",
    url: "https://x.com",
    icon: <FaXTwitter color="#FFFFFF" />,
  },
  {
    name: "Mail",
    url: "https://mail.google.com",
    icon: <img src="/icons/gmail.svg" alt="Gmail" />,
  },
  {
    name: "ChatGPT",
    url: "https://chatgpt.com",
    icon: <img src="/icons/chatgpt.svg" alt="ChatGPT" />,
  },
  {
    name: "Claude",
    url: "https://claude.ai",
    icon: <img src="/icons/claude.svg" alt="Claude" />,
  },
];

function App() {
  const videoRef = useRef(null);
const [cameraOn, setCameraOn] = useState(false);
const [backendStatus, setBackendStatus] = useState("Checking...");
const [handDetected, setHandDetected] = useState(false);
const [handLandmarks, setHandLandmarks] = useState([]);
const [gesture, setGesture] = useState("No Gesture");
const [isPinching, setIsPinching] = useState(false);
const [cursorPosition, setCursorPosition] = useState({
  x: 50,
  y: 50,
});
const cursorRef = useRef({ x: 50, y: 50 });
const hoveredElementRef = useRef(null);
const [clickCount, setClickCount] = useState(0);
const [showAppMenu, setShowAppMenu] = useState(false);
const previousHandXRef = useRef(null);
const wasPinching = useRef(false);
const draggedAppRef = useRef(null);
const dragOffsetRef = useRef({ x: 0, y: 0 });
const [draggingApp, setDraggingApp] = useState(null);
const [nearDropZone, setNearDropZone] = useState(false);
const [swipeEffect, setSwipeEffect] = useState(false);
const [swipeDirection, setSwipeDirection] = useState("right");
  useEffect(() => {
    fetch("http://localhost:8000/health")
      .then((response) => response.json())
      .then((data) => setBackendStatus(data.status))
      .catch(() => setBackendStatus("offline"));
  }, []);

const startCamera = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
    });

    videoRef.current.srcObject = stream;
    setCameraOn(true);
  } catch (error) {
    console.error("Camera access failed:", error);
    alert("Could not access camera. Please allow camera permission.");
  }
};
const stopCamera = () => {
  if (videoRef.current && videoRef.current.srcObject) {
    videoRef.current.srcObject
      .getTracks()
      .forEach((track) => track.stop());

    videoRef.current.srcObject = null;
  }

  setCameraOn(false);
  setHandDetected(false);
  setHandLandmarks([]);
};

const detectHand = async () => {
  if (!videoRef.current || videoRef.current.readyState < 2) {
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.width = videoRef.current.videoWidth;
  canvas.height = videoRef.current.videoHeight;

  const context = canvas.getContext("2d");
  context.drawImage(videoRef.current, 0, 0);

  canvas.toBlob(async (blob) => {
    if (!blob) return;

    try {
      const response = await fetch("http://localhost:8000/detect", {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
        },
        body: blob,
      });

      const data = await response.json();
      setHandDetected(data.detected);
      setHandLandmarks(data.landmarks || []);
      setGesture(data.gesture || "No Gesture");
      console.log("Current gesture:", data.gesture);
      // Detect horizontal hand swipe
          if (data.detected && data.landmarks?.length === 21) {
            const handX = data.landmarks[9].x;

            if (previousHandXRef.current !== null) {
              const movement = handX - previousHandXRef.current;

              if (Math.abs(movement) > 0.12) {
                  setShowAppMenu(true);

                  setSwipeDirection(movement > 0 ? "left" : "right");

                  setSwipeEffect(true);
                  setTimeout(() => setSwipeEffect(false), 600);
                }
            }

            previousHandXRef.current = handX;
          } else {
            previousHandXRef.current = null;
          }
      setIsPinching(data.gesture === "Pinch");
      // Move grabbed app while pinching
      if (data.gesture === "Pinch" && draggedAppRef.current) {
        const indexTip = data.landmarks[8];

        const targetX = Math.max(
          0,
          Math.min(100, (0.5 - indexTip.x) * 125 + 50)
        );

        const targetY = Math.max(
          0,
          Math.min(100, (indexTip.y - 0.5) * 125 + 50)
        );

        const x = (targetX / 100) * window.innerWidth;
        const y = (targetY / 100) * window.innerHeight;
        setNearDropZone(
        Math.abs(targetX - 50) < 15 &&
        Math.abs(targetY - 50) < 15
      );

        draggedAppRef.current.style.position = "fixed";
        draggedAppRef.current.style.left = `${x}px`;
        draggedAppRef.current.style.top = `${y}px`;
        draggedAppRef.current.style.transform = "translate(-50%, -50%)";
      }

     if (data.gesture === "Pinch" && !wasPinching.current) {
          setClickCount((count) => count + 1);

          const indexTip = data.landmarks[8];

          const targetX = Math.max(
            0,
            Math.min(100, (0.5 - indexTip.x) * 125 + 50)
          );

          const targetY = Math.max(
            0,
            Math.min(100, (indexTip.y - 0.5) * 125 + 50)
          );

          const x = (targetX / 100) * window.innerWidth;
          const y = (targetY / 100) * window.innerHeight;

          const element = document.elementFromPoint(x, y);
          const appButton = element?.closest(".floating-app");

          if (appButton) {
            draggedAppRef.current = appButton;
            setDraggingApp(appButton.dataset.appName);
          } else if (element) {
            element.click();
          }
        }
                      // Detect pinch release
              // Detect pinch release
       // Detect pinch release
if (wasPinching.current && data.gesture !== "Pinch") {
  console.log("PINCH RELEASE DETECTED");

  if (draggedAppRef.current) {
    const appButton = draggedAppRef.current;

    const droppedInCenter =
      cursorRef.current.x >= 35 &&
      cursorRef.current.x <= 65 &&
      cursorRef.current.y >= 30 &&
      cursorRef.current.y <= 70;

    console.log("Dropped in center:", droppedInCenter);

    if (droppedInCenter) {
      appButton.click();
    }

    // Restore the app's original floating position
    appButton.style.left = "";
    appButton.style.top = "";
    appButton.style.transform = "";
    appButton.style.position = "";

    draggedAppRef.current = null;
    setDraggingApp(null);
  }
}
      

      wasPinching.current = data.gesture === "Pinch";

      if (data.detected && data.landmarks?.length === 21) {
          const indexTip = data.landmarks[8];

        const targetX = Math.max(0, Math.min(100, (0.5 - indexTip.x) * 125 + 50));
        const targetY = Math.max(0, Math.min(100, (indexTip.y - 0.5) * 125 + 50));
        

        const smoothX =
          0.2 * cursorRef.current.x + 0.8 * targetX;

        const smoothY =
          0.2 * cursorRef.current.y + 0.8 * targetY;

        cursorRef.current = {
          x: smoothX,
          y: smoothY,
        };

        setCursorPosition({
          x: smoothX,
          y: smoothY,
        });
        const screenX = (smoothX / 100) * window.innerWidth;
        const screenY = (smoothY / 100) * window.innerHeight;

        const element = document.elementFromPoint(screenX, screenY);

        const hoverTarget = element?.closest(
          "button, a, [role='button']"
        );

        if (hoveredElementRef.current !== hoverTarget) {
          hoveredElementRef.current?.classList.remove("gesture-hover");

          hoverTarget?.classList.add("gesture-hover");

          hoveredElementRef.current = hoverTarget;
}
   }
    } catch (error) {
      console.error("Hand detection failed:", error);
    }
  }, "image/jpeg");
};

useEffect(() => {
  if (!cameraOn) return;

  const interval = setInterval(() => {
    detectHand();
  }, 200);

  return () => clearInterval(interval);
}, [cameraOn]);

  return (
    <div className="desktop">
      {/* WEBPAGE CURSOR */}
    {cameraOn && handDetected && (
      <div
        className="web-cursor"
        style={{
          left: `${cursorPosition.x}vw`,
          top: `${cursorPosition.y}vh`,
        }}
      />
    )}

      <nav className="topbar">
        <div className="brand">
          <Command size={22} />
          <span>GESTURE OS</span>
        </div>

        <div className="system-status">
          <span className="status-dot"></span>
          BACKEND: {backendStatus.toUpperCase()}
        </div>

        <Settings size={20} className="settings-icon" />
      </nav>

      <main className="main-content">
        {swipeEffect && (
          <div className={`swipe-effect ${swipeDirection}`} />
        )}

        <div className="welcome">
          <p className="eyebrow">YOUR PERSONAL SPACE</p>
          <h1>Welcome to <span>the future.</span></h1>
          <p className="subtitle">
            Control your desktop with just your hands.
          </p>
        </div>
        {draggingApp && (
 <div className={`drop-zone ${nearDropZone ? "drop-zone-active" : ""}`}>
    <span>DROP APP HERE</span>
  </div>
)}
        <div className={`floating-apps ${showAppMenu ? "menu-visible" : "menu-hidden"}`}>
  {FLOATING_APPS.map((app, index) => (
    <button
      key={app.name}
      data-original-position={index + 1}
      data-app-name={app.name}
      className={`floating-app app-${index + 1} ${
  draggingApp === app.name ? "dragging" : ""
}`}
      onClick={() => window.open(app.url, "_blank")}
    >
      <span className="app-icon">{app.icon}</span>
      <span className="app-name">{app.name}</span>
    </button>
  ))}
</div>

   

 <button
  className={`camera-button ${cameraOn ? "camera-active" : ""}`}
  onClick={cameraOn ? stopCamera : startCamera}
>
  {cameraOn ? "STOP CAMERA" : "START CAMERA"}
</button>


<div className="camera-preview">
  <video
    ref={videoRef}
    autoPlay
    playsInline
    muted
  />

  {handDetected && (
    <svg
      className="hand-overlay"
      viewBox="0 0 1 1"
      preserveAspectRatio="none"
    >
      

      
    </svg>
  )}
   {/* Virtual Cursor */}
  {(gesture === "Index Finger" || gesture === "Pinch") && (
    <div
      className={`virtual-cursor ${isPinching ? "cursor-clicking" : ""}`}
      style={{
        left: `${cursorPosition.x}%`,
        top: `${cursorPosition.y}%`,
      }}
    />
  )}


  {!cameraOn && <span>CAMERA PREVIEW</span>}
</div>
        

      </main>

      <footer className="bottom-bar">
        <div><Monitor size={16} /> VIRTUAL DESKTOP</div>
        <div><Camera size={16} /> CAMERA: NOT CONNECTED</div>
        <div><Power size={16} /> SYSTEM READY</div>
      </footer>

    </div>
  );
}

export default App;
