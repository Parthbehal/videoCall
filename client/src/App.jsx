// import { useState, useEffect, useRef } from "react";
// import { io } from "socket.io-client";
// import { motion } from "framer-motion";

// const socket = io("http://localhost:5000");

// function App() {
//   const [roomId, setRoomId] = useState("");

//   const [status, setStatus] = useState("Idle");
//   const [time, setTime] = useState(0);
//   const [isCallActive, setIsCallActive] = useState(false);
//   const [incomingCall, setIncomingCall] = useState(false);

//   const [message, setMessage] = useState("");
//   const [messages, setMessages] = useState([]);

//   const [isMuted, setIsMuted] = useState(false);
//   const [isCameraOff, setIsCameraOff] = useState(false);

//   const [isScreenSharing, setIsScreenSharing] = useState(false);
//   const [isTabSharing, setIsTabSharing] = useState(false);

//   const localVideoRef = useRef(null);
//   const remoteVideoRef = useRef(null);

//   const peerRef = useRef(null);
//   const localStreamRef = useRef(null);

//   // 🔥 NEW: ringtone ref
//   const ringtoneRef = useRef(null);

//   useEffect(() => {
//     navigator.mediaDevices
//       .getUserMedia({ video: true, audio: true })
//       .then((stream) => {
//         localStreamRef.current = stream;
//         localVideoRef.current.srcObject = stream;
//       });

//     socket.on("user-joined", () => {
//       setStatus("Calling...");
//       socket.emit("call-user");
//     });

//     socket.on("incoming-call", () => {
//       setIncomingCall(true);
//       setStatus("Incoming Call...");

//       // 🔔 PLAY RINGTONE
//       ringtoneRef.current?.play();
//     });

//     socket.on("call-accepted", async () => {
//       setStatus("Connecting...");

//       // 🔕 STOP RINGTONE
//       ringtoneRef.current?.pause();
//       ringtoneRef.current.currentTime = 0;

//       createPeer();

//       const offer = await peerRef.current.createOffer();
//       await peerRef.current.setLocalDescription(offer);

//       socket.emit("offer", offer);
//     });

//     socket.on("call-rejected", () => {
//       setStatus("Call Rejected ❌");

//       // 🔕 STOP RINGTONE
//       ringtoneRef.current?.pause();
//       ringtoneRef.current.currentTime = 0;
//     });

//     socket.on("offer", async (offer) => {
//       createPeer();

//       await peerRef.current.setRemoteDescription(offer);

//       const answer = await peerRef.current.createAnswer();
//       await peerRef.current.setLocalDescription(answer);

//       socket.emit("answer", answer);
//     });

//     socket.on("answer", async (answer) => {
//       await peerRef.current.setRemoteDescription(answer);
//     });

//     socket.on("ice-candidate", async (candidate) => {
//       if (peerRef.current) {
//         await peerRef.current.addIceCandidate(candidate);
//       }
//     });

//     socket.on("receive-message", (msg) => {
//       setMessages((prev) => [...prev, { text: msg, sender: "other" }]);
//     });

//     return () => socket.off();
//   }, []);

//   useEffect(() => {
//     let interval;
//     if (isCallActive) {
//       interval = setInterval(() => setTime((prev) => prev + 1), 1000);
//     }
//     return () => clearInterval(interval);
//   }, [isCallActive]);

//   const createPeer = () => {
//     peerRef.current = new RTCPeerConnection({
//       iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
//     });

//     localStreamRef.current.getTracks().forEach((track) => {
//       peerRef.current.addTrack(track, localStreamRef.current);
//     });

//     peerRef.current.ontrack = (event) => {
//       remoteVideoRef.current.srcObject = event.streams[0];
//       setIsCallActive(true);
//       setStatus("Call Active");
//     };

//     peerRef.current.onicecandidate = (event) => {
//       if (event.candidate) socket.emit("ice-candidate", event.candidate);
//     };
//   };

//   const joinRoom = () => {
//     if (!roomId) return;
//     socket.emit("join-room", roomId);
//     setStatus("Connecting...");
//   };

//   const acceptCall = () => {
//     setIncomingCall(false);

//     // 🔕 STOP RINGTONE
//     ringtoneRef.current?.pause();
//     ringtoneRef.current.currentTime = 0;

//     socket.emit("accept-call");
//   };

//   const rejectCall = () => {
//     setIncomingCall(false);

//     // 🔕 STOP RINGTONE
//     ringtoneRef.current?.pause();
//     ringtoneRef.current.currentTime = 0;

//     socket.emit("reject-call");
//   };

//   const toggleMute = () => {
//     const audioTrack = localStreamRef.current?.getTracks().find(t => t.kind === "audio");
//     if (audioTrack) {
//       audioTrack.enabled = !audioTrack.enabled;
//       setIsMuted(!audioTrack.enabled);
//     }
//   };

//   const toggleCamera = () => {
//     const videoTrack = localStreamRef.current?.getTracks().find(t => t.kind === "video");
//     if (videoTrack) {
//       videoTrack.enabled = !videoTrack.enabled;
//       setIsCameraOff(!videoTrack.enabled);
//     }
//   };

//   const startScreenShare = async () => {
//     try {
//       const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
//       const screenTrack = screenStream.getTracks()[0];

//       if (screenTrack.label.toLowerCase().includes("tab")) {
//         setIsTabSharing(true);
//       } else {
//         setIsTabSharing(false);
//       }

//       const sender = peerRef.current?.getSenders().find(s => s.track.kind === "video");
//       if (sender) sender.replaceTrack(screenTrack);

//       if (!screenTrack.label.toLowerCase().includes("tab")) {
//         localVideoRef.current.srcObject = screenStream;
//       } else {
//         localVideoRef.current.srcObject = null;
//       }

//       setIsScreenSharing(true);
//       screenTrack.onended = () => stopScreenShare();

//     } catch (err) {
//       console.log(err);
//     }
//   };

//   const stopScreenShare = () => {
//     const videoTrack = localStreamRef.current?.getTracks().find(t => t.kind === "video");
//     const sender = peerRef.current?.getSenders().find(s => s.track.kind === "video");

//     if (sender && videoTrack) sender.replaceTrack(videoTrack);

//     localVideoRef.current.srcObject = localStreamRef.current;
//     setIsScreenSharing(false);
//     setIsTabSharing(false);
//   };

//   const endCall = () => {
//     localStreamRef.current?.getTracks().forEach(track => track.stop());
//     peerRef.current?.close();

//     // 🔕 STOP RINGTONE
//     ringtoneRef.current?.pause();
//     ringtoneRef.current.currentTime = 0;

//     setStatus("Call Ended");
//     setIsCallActive(false);
//     setTime(0);

//     remoteVideoRef.current.srcObject = null;
//     localVideoRef.current.srcObject = null;
//   };

//   const sendMessage = () => {
//     if (!message) return;
//     socket.emit("send-message", message);
//     setMessages((prev) => [...prev, { text: message, sender: "me" }]);
//     setMessage("");
//   };

//   const formatTime = (seconds) => {
//     const mins = Math.floor(seconds / 60);
//     const secs = seconds % 60;
//     return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
//   };

//   return (
//     <div className="h-screen w-full bg-gradient-to-br from-[#0b141a] to-[#0f2027] text-white flex font-sans">

//       {/* 🔔 AUDIO */}
//       <audio ref={ringtoneRef} src="/ringtone.mp3" loop />

//       {/* SIDEBAR */}
//       <motion.div
//         initial={{ x: -80, opacity: 0 }}
//         animate={{ x: 0, opacity: 1 }}
//         className="w-64 bg-[#111b21]/80 backdrop-blur-xl border-r border-gray-700 flex flex-col p-5"
//       >
//         <h2 className="text-2xl font-bold mb-6">SkillSwap</h2>

//         <input
//           placeholder="Enter Room ID"
//           value={roomId}
//           onChange={(e) => setRoomId(e.target.value)}
//           className="p-2 rounded-lg bg-gray-700 mb-3"
//         />

//         <motion.button whileTap={{ scale: 0.95 }} onClick={joinRoom} className="bg-green-500 py-2 rounded-lg mb-6">
//           Join Call
//         </motion.button>

//         <div className="mt-auto text-xs text-gray-400">
//           {status} • {formatTime(time)}
//         </div>
//       </motion.div>

//       {/* VIDEO */}
//       <div className="flex-1 relative flex items-center justify-center">

//         <motion.video
//           ref={remoteVideoRef}
//           autoPlay
//           playsInline
//           initial={{ opacity: 0 }}
//           animate={{ opacity: 1 }}
//           className="w-full h-full object-cover"
//         />

//         <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>

//         <video
//           ref={localVideoRef}
//           autoPlay
//           playsInline
//           className="absolute bottom-28 right-6 w-44 rounded-xl border"
//         />

//         {incomingCall && (
//           <motion.div
//             initial={{ scale: 0.7, opacity: 0 }}
//             animate={{ scale: 1, opacity: 1 }}
//             className="absolute bg-[#1f2c34]/90 backdrop-blur-lg p-6 rounded-2xl shadow-xl text-center"
//           >
//             <h3 className="mb-3 text-lg">Incoming Call</h3>

//             <div className="flex gap-3 justify-center">
//               <motion.button whileTap={{ scale: 0.9 }} onClick={acceptCall} className="bg-green-500 px-4 py-2 rounded-full">
//                 Accept
//               </motion.button>

//               <motion.button whileTap={{ scale: 0.9 }} onClick={rejectCall} className="bg-red-500 px-4 py-2 rounded-full">
//                 Reject
//               </motion.button>
//             </div>
//           </motion.div>
//         )}

//         {/* CONTROLS */}
//         <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/60 px-6 py-3 rounded-full flex gap-6">

//           <motion.button whileTap={{ scale: 0.8 }} onClick={toggleMute}>
//             {isMuted ? "🔇" : "🎤"}
//           </motion.button>

//           <motion.button whileTap={{ scale: 0.8 }} onClick={toggleCamera}>
//             {isCameraOff ? "📷❌" : "📷"}
//           </motion.button>

//           <motion.button whileTap={{ scale: 0.8 }} onClick={isScreenSharing ? stopScreenShare : startScreenShare}>
//             🖥️
//           </motion.button>

//           <motion.button whileTap={{ scale: 0.8 }} onClick={endCall} className="bg-red-600 px-3 rounded-full">
//             End
//           </motion.button>

//         </div>
//       </div>

//       {/* CHAT */}
//       <div className="w-80 bg-[#111b21] flex flex-col">

//         <div className="flex-1 overflow-y-auto p-4 space-y-2">
//           {messages.map((msg, i) => (
//             <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
//               <span className={msg.sender === "me" ? "bg-green-500 px-3 py-2 rounded" : "bg-gray-700 px-3 py-2 rounded"}>
//                 {msg.text}
//               </span>
//             </motion.div>
//           ))}
//         </div>

//         <div className="p-3 flex gap-2">
//           <input value={message} onChange={(e) => setMessage(e.target.value)} className="flex-1 p-2 bg-gray-700 rounded" />
//           <button onClick={sendMessage} className="bg-green-500 px-3 rounded">Send</button>
//         </div>
//       </div>

//     </div>
//   );
// }

// export default App;


import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { motion } from "framer-motion";

const socket = io("http://localhost:5000");

function App() {
  const [roomId, setRoomId] = useState("");

  const [status, setStatus] = useState("Idle");
  const [time, setTime] = useState(0);
  const [isCallActive, setIsCallActive] = useState(false);
  const [incomingCall, setIncomingCall] = useState(false);

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isTabSharing, setIsTabSharing] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const peerRef = useRef(null);
  const localStreamRef = useRef(null);

  // 🔥 ringtone
  const ringtoneRef = useRef(null);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  // 🔥 FIX: unlock audio on first click
  useEffect(() => {
    const unlock = () => {
      if (!audioUnlocked && ringtoneRef.current) {
        ringtoneRef.current.play()
          .then(() => {
            ringtoneRef.current.pause();
            ringtoneRef.current.currentTime = 0;
            setAudioUnlocked(true);
          })
          .catch(() => {});
      }
      window.removeEventListener("click", unlock);
    };

    window.addEventListener("click", unlock);
    return () => window.removeEventListener("click", unlock);
  }, [audioUnlocked]);

  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((stream) => {
        localStreamRef.current = stream;
        localVideoRef.current.srcObject = stream;
      });

    socket.on("user-joined", () => {
      setStatus("Calling...");
      socket.emit("call-user");
    });

    socket.on("incoming-call", () => {
      setIncomingCall(true);
      setStatus("Incoming Call...");

      // 🔔 PLAY
      ringtoneRef.current?.play().catch(() => {});
    });

    socket.on("call-accepted", async () => {
      setStatus("Connecting...");

      ringtoneRef.current?.pause();
      ringtoneRef.current.currentTime = 0;

      createPeer();

      const offer = await peerRef.current.createOffer();
      await peerRef.current.setLocalDescription(offer);

      socket.emit("offer", offer);
    });

    socket.on("call-rejected", () => {
      setStatus("Call Rejected ❌");

      ringtoneRef.current?.pause();
      ringtoneRef.current.currentTime = 0;
    });

    socket.on("offer", async (offer) => {
      createPeer();

      await peerRef.current.setRemoteDescription(offer);

      const answer = await peerRef.current.createAnswer();
      await peerRef.current.setLocalDescription(answer);

      socket.emit("answer", answer);
    });

    socket.on("answer", async (answer) => {
      await peerRef.current.setRemoteDescription(answer);
    });

    socket.on("ice-candidate", async (candidate) => {
      if (peerRef.current) {
        await peerRef.current.addIceCandidate(candidate);
      }
    });

    socket.on("receive-message", (msg) => {
      setMessages((prev) => [...prev, { text: msg, sender: "other" }]);
    });

    return () => socket.off();
  }, []);

  useEffect(() => {
    let interval;
    if (isCallActive) {
      interval = setInterval(() => setTime((prev) => prev + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isCallActive]);

  const createPeer = () => {
    peerRef.current = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });

    localStreamRef.current.getTracks().forEach((track) => {
      peerRef.current.addTrack(track, localStreamRef.current);
    });

    peerRef.current.ontrack = (event) => {
      remoteVideoRef.current.srcObject = event.streams[0];
      setIsCallActive(true);
      setStatus("Call Active");
    };

    peerRef.current.onicecandidate = (event) => {
      if (event.candidate) socket.emit("ice-candidate", event.candidate);
    };
  };

  const joinRoom = () => {
    if (!roomId) return;
    socket.emit("join-room", roomId);
    setStatus("Connecting...");
  };

  const acceptCall = () => {
    setIncomingCall(false);
    ringtoneRef.current?.pause();
    ringtoneRef.current.currentTime = 0;
    socket.emit("accept-call");
  };

  const rejectCall = () => {
    setIncomingCall(false);
    ringtoneRef.current?.pause();
    ringtoneRef.current.currentTime = 0;
    socket.emit("reject-call");
  };

  const toggleMute = () => {
    const audioTrack = localStreamRef.current?.getTracks().find(t => t.kind === "audio");
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setIsMuted(!audioTrack.enabled);
    }
  };

  const toggleCamera = () => {
    const videoTrack = localStreamRef.current?.getTracks().find(t => t.kind === "video");
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      setIsCameraOff(!videoTrack.enabled);
    }
  };

  const startScreenShare = async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = screenStream.getTracks()[0];

      if (screenTrack.label.toLowerCase().includes("tab")) {
        setIsTabSharing(true);
      } else {
        setIsTabSharing(false);
      }

      const sender = peerRef.current?.getSenders().find(s => s.track.kind === "video");
      if (sender) sender.replaceTrack(screenTrack);

      if (!screenTrack.label.toLowerCase().includes("tab")) {
        localVideoRef.current.srcObject = screenStream;
      } else {
        localVideoRef.current.srcObject = null;
      }

      setIsScreenSharing(true);
      screenTrack.onended = () => stopScreenShare();

    } catch (err) {
      console.log(err);
    }
  };

  const stopScreenShare = () => {
    const videoTrack = localStreamRef.current?.getTracks().find(t => t.kind === "video");
    const sender = peerRef.current?.getSenders().find(s => s.track.kind === "video");

    if (sender && videoTrack) sender.replaceTrack(videoTrack);

    localVideoRef.current.srcObject = localStreamRef.current;
    setIsScreenSharing(false);
    setIsTabSharing(false);
  };

  const endCall = () => {
    localStreamRef.current?.getTracks().forEach(track => track.stop());
    peerRef.current?.close();

    ringtoneRef.current?.pause();
    ringtoneRef.current.currentTime = 0;

    setStatus("Call Ended");
    setIsCallActive(false);
    setTime(0);

    remoteVideoRef.current.srcObject = null;
    localVideoRef.current.srcObject = null;
  };

  const sendMessage = () => {
    if (!message) return;
    socket.emit("send-message", message);
    setMessages((prev) => [...prev, { text: message, sender: "me" }]);
    setMessage("");
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  return (
    <div className="h-screen w-full bg-gradient-to-br from-[#0b141a] to-[#0f2027] text-white flex font-sans">

      {/* 🔔 AUDIO */}
      <audio ref={ringtoneRef} src="/ringtone.mp3" loop preload="auto" />

      {/* SIDEBAR */}
      <motion.div
        initial={{ x: -80, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="w-64 bg-[#111b21]/80 backdrop-blur-xl border-r border-gray-700 flex flex-col p-5"
      >
        <h2 className="text-2xl font-bold mb-6">SkillSwap</h2>

        <input
          placeholder="Enter Room ID"
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
          className="p-2 rounded-lg bg-gray-700 mb-3"
        />

        <motion.button whileTap={{ scale: 0.95 }} onClick={joinRoom} className="bg-green-500 py-2 rounded-lg mb-6">
          Join Call
        </motion.button>

        <div className="mt-auto text-xs text-gray-400">
          {status} • {formatTime(time)}
        </div>
      </motion.div>

      {/* VIDEO */}
      <div className="flex-1 relative flex items-center justify-center">

        <motion.video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="w-full h-full object-cover"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>

        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          className="absolute bottom-28 right-6 w-44 rounded-xl border"
        />

        {incomingCall && (
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="absolute bg-[#1f2c34]/90 backdrop-blur-lg p-6 rounded-2xl shadow-xl text-center"
          >
            <h3 className="mb-3 text-lg">Incoming Call</h3>

            <div className="flex gap-3 justify-center">
              <motion.button whileTap={{ scale: 0.9 }} onClick={acceptCall} className="bg-green-500 px-4 py-2 rounded-full">
                Accept
              </motion.button>

              <motion.button whileTap={{ scale: 0.9 }} onClick={rejectCall} className="bg-red-500 px-4 py-2 rounded-full">
                Reject
              </motion.button>
            </div>
          </motion.div>
        )}

        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/60 px-6 py-3 rounded-full flex gap-6">

          <motion.button whileTap={{ scale: 0.8 }} onClick={toggleMute}>
            {isMuted ? "🔇" : "🎤"}
          </motion.button>

          <motion.button whileTap={{ scale: 0.8 }} onClick={toggleCamera}>
            {isCameraOff ? "📷❌" : "📷"}
          </motion.button>

          <motion.button whileTap={{ scale: 0.8 }} onClick={isScreenSharing ? stopScreenShare : startScreenShare}>
            🖥️
          </motion.button>

          <motion.button whileTap={{ scale: 0.8 }} onClick={endCall} className="bg-red-600 px-3 rounded-full">
            End
          </motion.button>

        </div>
      </div>

      {/* CHAT */}
      <div className="w-80 bg-[#111b21] flex flex-col">

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {messages.map((msg, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <span className={msg.sender === "me" ? "bg-green-500 px-3 py-2 rounded" : "bg-gray-700 px-3 py-2 rounded"}>
                {msg.text}
              </span>
            </motion.div>
          ))}
        </div>

        <div className="p-3 flex gap-2">
          <input value={message} onChange={(e) => setMessage(e.target.value)} className="flex-1 p-2 bg-gray-700 rounded" />
          <button onClick={sendMessage} className="bg-green-500 px-3 rounded">Send</button>
        </div>
      </div>

    </div>
  );
}

export default App;