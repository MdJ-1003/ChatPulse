import db from "../config/database.js";

export const insertMessages = db.prepare(
  `INSERT INTO messages (room, username, text)
VALUES (?, ?, ?)`,
);

export const getRoomMessages = db.prepare(`
    SELECT * FROM messages 
    WHERE room = ?
    ORDER BY id DESC
    LIMIT 50
`);

export function saveMessage(currentRoom, username, messageText) {
    const result = insertMessages.run(currentRoom, username, messageText);
  const message = db
    .prepare(`SELECT * FROM messages WHERE id = ?`)
    .get(result.lastInsertRowid);
  return message;
}

export function getMessagesByRoom(room) {
  return getRoomMessages.all(room).reverse();
}