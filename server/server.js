const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" },
});

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join-room", (roomId) => {
    socket.join(roomId);
    socket.roomId = roomId;
    socket.to(roomId).emit("user-joined", socket.id);
  });

  // 📞 CALL SYSTEM
  socket.on("call-user", () => {
    socket.to(socket.roomId).emit("incoming-call");
  });

  socket.on("accept-call", () => {
    socket.to(socket.roomId).emit("call-accepted");
  });

  socket.on("reject-call", () => {
    socket.to(socket.roomId).emit("call-rejected");
  });

  // WebRTC
  socket.on("offer", (offer) => {
    socket.to(socket.roomId).emit("offer", offer);
  });

  socket.on("answer", (answer) => {
    socket.to(socket.roomId).emit("answer", answer);
  });

  socket.on("ice-candidate", (candidate) => {
    socket.to(socket.roomId).emit("ice-candidate", candidate);
  });

  // 💬 CHAT
  socket.on("send-message", (message) => {
    socket.to(socket.roomId).emit("receive-message", message);
  });
});

server.listen(5000, () => {
  console.log("Server running on port 5000");
});