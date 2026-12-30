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

function getMessagesByRoom(room) {
  return getRoomMessages.all(room).reverse();
}

const findMessageInRoom = db.prepare(`
  SELECT id FROM messages
  WHERE id = ? AND room = ?
`);

const upsertReaction = db.prepare(`
  INSERT INTO message_reactions (message_id, username, emoji)
  VALUES (?, ?, ?)
  ON CONFLICT (message_id, username)
  DO UPDATE SET
    emoji = excluded.emoji,
    created_at = CURRENT_TIMESTAMP
`);

const getReactions = db.prepare(`
  SELECT
    emoji,
    COUNT(*) AS count,
    SUM(CASE WHEN username = ? THEN 1 ELSE 0 END) AS reactedByUser
  FROM message_reactions
  WHERE message_id = ?
  GROUP BY emoji
`);

export function saveReaction(messageId, room, username, emoji) {
  const message = findMessageInRoom.get(messageId, room);

  if (!message) {
    return null;
  }

  upsertReaction.run(messageId, username, emoji);

  return getReactions.all(username, messageId);
}

export function getMessagesWithReactions(room, username) {
  const messages = getMessagesByRoom(room);

  return messages.map((message) => ({
    ...message,
    reactions: getReactions.all(username, message.id),
  }));
}