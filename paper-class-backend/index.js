require("dotenv").config();

const http = require("http");
const app = require("./src/app");
const connectDB = require("./src/config/db");

connectDB();

const server = http.createServer(app);

const { Server } = require("socket.io");
const socketAuth = require("./src/middlewares/socketAuth");
const Message = require("./src/models/Message");

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Socket authentication
io.use(socketAuth);

// Socket connection
io.on("connection", (socket) => {
  console.log("User connected:", socket.userId);

  // Join personal room
  socket.join(socket.userId);

  // Receive message
  socket.on("sendMessage", async ({ receiverId, content }) => {
    const message = await Message.create({
      sender: socket.userId,
      receiver: receiverId,
      content,
      status: "sent"
    });

    // Send to receiver
    io.to(receiverId).emit("receiveMessage", message);

    // Mark as delivered
    await Message.findByIdAndUpdate(message._id, {
      status: "delivered"
    });

    // Notify sender
    io.to(socket.userId).emit("messageDelivered", {
      messageId: message._id
    });
  });

  socket.on("messageSeen", async ({ messageId, senderId }) => {
    await Message.findByIdAndUpdate(messageId, {
      status: "seen"
    });

    // Notify sender
    io.to(senderId).emit("messageSeen", {
      messageId
    });
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.userId);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
