let socket;
let username;
let textInput;
let sendButton;
const emojis = ["👍", "❤️", "😂", "😮"];

const typingUser = new Set();

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("messageForm");
  const nameInput = document.getElementById("name");
  const joinButton = document.getElementById("joinChat");
  const roomNameInput = document.getElementById("roomNameInput");
  const createRoomBtn = document.getElementById("createRoomBtn");
  sendButton = document.querySelector('#messageForm button[type="submit"]');

  sendButton.disabled = true;

  joinButton.addEventListener("click", () => {
    username = nameInput.value.trim();

    if (!username) {
      alert("Username is required to join the chat.");
      return;
    }

    if (socket) {
      if (socket.connected) {
        return;
      }

      socket.auth = { username };
      socket.connect();
      return;
    }
    socket = io({
      autoConnect: false,
      auth: {
        username,
      },
    });

    registerSocketListener(roomNameInput);

    socket.connect();
  });

  form.addEventListener("submit", handleSubmit);

  createRoomBtn.addEventListener("click", () => {
    if (!socket?.connected) {
      alert("Please join the chat first.");
      return;
    }

    const roomName = roomNameInput.value.trim();

    if (!roomName) {
      alert("Please enter a room name.");
      return;
    }

    socket.emit("create-room", roomName);
  });

  textInput = document.getElementById("text");
  let typingTimer;

  textInput.addEventListener("input", () => {
    updateSendButton();
    if (!socket?.connected) return;

    if (typingTimer) {
      clearTimeout(typingTimer);
    }

    socket.emit("typing");

    typingTimer = setTimeout(() => {
      socket.emit("stop-typing");
    }, 1500);
  });
});

function registerSocketListener(roomNameInput) {
  socket.on("connect", () => {
    console.log("Connected:", socket.id);
  });

  socket.on("connect_error", (error) => {
    console.error("Connection error:", error.message);
  });

  socket.on("username-error", (message) => {
    alert(message);
  });

  socket.on("receive-message", (message) => {
    console.log("Message received:", message);
    displayMessage(message);
  });

  socket.on("message-error", (message) => {
    alert(message);
  });

  socket.on("disconnect", (reason) => {
    console.log("Disconnected:", reason);
  });

  socket.on("available-rooms", (rooms) => {
    displayRooms(rooms);
  });

  socket.on("room-notice", (message) => {
    displayNotice(message);
  });

  socket.on("room-history", ({ room, messages }) => {
    const messageElement = document.getElementById("messages");

    messageElement.innerHTML = "";

    document.getElementById("currentRoom").textContent = room;

    console.log(
      "Loaded reactions:",
      messages.map((message) => ({
        id: message.id,
        reactions: message.reactions,
      })),
    );
    messages.forEach((message) => {
      displayMessage(message);
    });
  });

  socket.on("room-error", (message) => {
    alert(message);
  });

  socket.on("room-created", (roomName) => {
    alert(`Room ${roomName} created successfully!`);
    roomNameInput.value = "";
  });

  socket.on("room-users", (users) => {
    displayOnlineUsers(users);
  });

  const userTyping = document.getElementById("userTyping");
  socket.on("user-typing", (typingUsername) => {
    typingUser.add(typingUsername);

    const message = displayTypingUsers();
    userTyping.textContent = message ?? "";
  });

  socket.on("user-stop-typing", (typingUsername) => {
    typingUser.delete(typingUsername);

    const message = displayTypingUsers();
    userTyping.textContent = message ?? "";
  });

  socket.on("reaction-updated", ({ messageId, reactions }) => {
    const messageElement = document.querySelector(
      `[data-message-id="${messageId}"]`,
    );

    if (!messageElement) return;

    const reactionBar = messageElement.querySelector(".reaction-bar");

    renderReactionBar(reactionBar, messageId, reactions ?? []);
  });

  socket.on("reaction-error", (message) => {
    alert(message);
  });
}

function displayTypingUsers() {
  const users = [...typingUser];

  if (users.length === 0) {
    return null;
  }

  if (users.length === 1) {
    return `${users[0]} is typing...`;
  } else if (users.length === 2) {
    return `${users[0]} and ${users[1]} are typing...`;
  } else if (users.length > 2) {
    return `${users[0]}, ${users[1]} and ${users.length - 2} others are typing...`;
  }
}

function displayOnlineUsers(users) {
  const onlineUserList = document.getElementById("onlineUsersList");
  onlineUserList.innerHTML = "";

  users.forEach((user) => {
    const userElement = document.createElement("div");

    userElement.textContent = `🟢 ${user}`;

    onlineUserList.append(userElement);
  });
}

function handleSubmit(event) {
  event.preventDefault();

  if (!socket?.connected) {
    alert("Please join the chat first.");
    return;
  }

  const textInput = document.getElementById("text");

  const message = {
    text: textInput.value.trim(),
  };

  if (!message.text) {
    return;
  }

  socket.emit("send-message", message);

  event.target.reset();
  updateSendButton();

  document.getElementById("name").value = username;
}

function displayMessage(message) {
  const messageElement = document.getElementById("messages");
  const newMessage = document.createElement("div");

  const name = document.createElement("strong");
  const text = document.createElement("span");
  const timestamp = document.createElement("small");

  name.textContent = message.username;
  text.textContent = `: ${message.text}`;
  timestamp.textContent = message.created_at;

  const messageContent = document.createElement("div");
  messageContent.append(name, text);

  const reactionBar = document.createElement("div");
  reactionBar.className = "reaction-bar";

  newMessage.dataset.messageId = message.id;

  renderReactionBar(reactionBar, message.id, message.reactions ?? []);

  newMessage.append(messageContent, timestamp, reactionBar);
  messageElement.append(newMessage);

  requestAnimationFrame(() => {
    messageElement.scrollTop = messageElement.scrollHeight;
  });
}

function displayNotice(message) {
  const messageElement = document.getElementById("messages");
  const notice = document.createElement("div");

  notice.textContent = message;
  messageElement.append(notice);
}

function displayRooms(rooms) {
  const roomList = document.getElementById("roomList");

  roomList.innerHTML = "";

  rooms.forEach((room) => {
    const roomButton = document.createElement("button");

    roomButton.textContent = room;
    roomButton.type = "button";

    roomButton.addEventListener("click", () => {
      socket.emit("join-room", room);
    });

    roomList.append(roomButton);
  });
}

function updateSendButton() {
  sendButton.disabled = textInput.value.trim() === "";
}

function renderReactionBar(reactionBar, messageId, reactions) {
  reactionBar.innerHTML = "";

  emojis.forEach((emoji) => {
    const reaction = reactions.find((item) => item.emoji === emoji);

    const button = document.createElement("button");

    button.type = "button";
    button.textContent = `${emoji} ${reaction?.count ?? 0}`;

    if (reaction?.reactedByUser) {
      button.classList.add("reacted");
    }

    button.addEventListener("click", () => {
      if (!socket?.connected) return;

      socket.emit("reaction-button", {
        messageId: Number(messageId),
        emoji,
      });
    });

    reactionBar.append(button);
  });
}
