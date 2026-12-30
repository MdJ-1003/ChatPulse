import {
  validateRoom,
  availableRooms,
  createRoom,
} from "../services/roomService.js";
import {
  getMessagesWithReactions,
  saveMessage,
  saveReaction,
} from "../services/messageService.js";

const users = new Map();
const onlineUsers = new Map();

function getRoomUsers(room) {
  return [...onlineUsers.values()]
    .filter((user) => user.room === room)
    .map((user) => user.name);
}

function emitRoomUsers(io, room) {
  io.to(room).emit("room-users", getRoomUsers(room));
}

export function registerSocketHandler(io) {
  io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    const username = socket.handshake.auth.username?.trim();

    // Username validation
    if (!username) {
      socket.disconnect(true);
      return;
    }

    if (users.has(username)) {
      socket.emit("username-error", "Username is already taken");
      socket.disconnect(true);
      return;
    }

    // Username registration
    users.set(username, socket.id);

    // Active user connection
    onlineUsers.set(socket.id, { name: username, room: null });

    let currentRoom = null;

    // available-room event
    socket.emit("available-rooms", availableRooms);

    // join-room event
    function joinRoom(room) {
      if (typeof room !== "string" || !availableRooms.includes(room)) {
        socket.emit("room-error", "Invalid room selected");
        return;
      }

      if (currentRoom === room) {
        return;
      }

      const previousRoom = currentRoom;

      if (previousRoom) {
        socket
          .to(previousRoom)
          .emit("room-notice", `${username} left the ${currentRoom} room`);
        socket.leave(previousRoom);

        onlineUsers.get(socket.id).room = null;

        emitRoomUsers(io, previousRoom);
      }

      socket.join(room);
      currentRoom = room;
      onlineUsers.get(socket.id).room = currentRoom;
      emitRoomUsers(io, currentRoom);

      console.log([...onlineUsers.entries()]);
      console.log(
        `${username} switched from ${previousRoom} to ${currentRoom}`,
      );
      try {
        const messages = getMessagesWithReactions(room, username);

        socket.emit("room-history", {
          room,
          messages,
        });

        socket
          .to(room)
          .emit("room-notice", `${username} joined the ${room} room`);

        socket.emit("room-notice", `You joined the ${room} room`);
      } catch (error) {
        console.error("Error retrieving room messages:", error);
        socket.emit("room-error", "Unable to load room messages");
      }
    }

    socket.on("join-room", joinRoom);
    joinRoom("general");

    // send-message event
    socket.on("send-message", (payload) => {
      if (!payload || typeof payload !== "object") {
        return;
      }

      const { text } = payload;

      if (typeof text !== "string" || !text.trim() || text.length > 500) {
        return;
      }

      const messageText = text.trim();
      if (!messageText || messageText.length > 500) {
        return;
      }

      if (!currentRoom) {
        return;
      }

      try {
        const savedMessage = saveMessage(currentRoom, username, messageText);

        console.log("Message saved:", savedMessage);
        console.log("Broadcasting to room:", currentRoom);

        io.to(currentRoom).emit("receive-message", savedMessage);
      } catch (error) {
        console.error("Error saving message:", error);

        socket.emit("message-error", "Unable to save your message.");
      }
    });

    // create-room event
    socket.on("create-room", (room) => {
      const roomName = validateRoom(room);
      if (!roomName) {
        socket.emit("room-error", "Invalid room creation");
        return;
      }
      try {
        createRoom(roomName);

        socket.emit("room-created", roomName);
        io.emit("available-rooms", availableRooms);
      } catch (error) {
        console.log("Error in room creation: ", error);
        socket.emit("room-error", "Invalid room creation");
      }
    });

    // disconnect event
    socket.on("disconnect", () => {
      const disconnectedRoom = currentRoom;
      users.delete(username);
      onlineUsers.delete(socket.id);

      if (disconnectedRoom) {
        emitRoomUsers(io, disconnectedRoom);

        console.log("User disconnected:", username);

        if (disconnectedRoom) {
          io.to(disconnectedRoom).emit(
            "room-notice",
            `${username} left the ${disconnectedRoom} room`,
          );
        }
      }
    });

    socket.on("typing", () => {
      socket.to(currentRoom).emit("user-typing", username);
    });

    socket.on("stop-typing", () => {
      socket.to(currentRoom).emit("user-stop-typing", username);
    });

    socket.on("reaction-button", (payload) => {
      if (!payload || typeof payload !== "object") return;

      const { messageId, emoji } = payload;

      const allowedEmojis = ["👍", "❤️", "😂", "😮"];

      if (
        !Number.isSafeInteger(messageId) ||
        messageId <= 0 ||
        !allowedEmojis.includes(emoji)
      ) {
        return;
      }

      if (!currentRoom) return;

      try {
        const reactions = saveReaction(messageId, currentRoom, username, emoji);

        if (!reactions) {
          socket.emit("reaction-error", "Message not found in this room.");
          return;
        }

        io.to(currentRoom).emit("reaction-updated", {
          messageId,
          reactions,
        });
      } catch (error) {
        console.error("Error saving reaction:", error);
        socket.emit("reaction-error", "Unable to save reaction.");
      }
    });
  });
}
