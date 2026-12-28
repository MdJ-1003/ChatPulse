import db from "../config/database.js";

const preDefinedRooms = ["general", "study", "random"];

const insertRooms = db.prepare(`INSERT OR IGNORE INTO rooms (name) VALUES (?)`);
preDefinedRooms.forEach((room) => {
  insertRooms.run(room);
});

const getAllRooms = db.prepare(`SELECT name FROM rooms ORDER BY ID ASC`);
const rooms = getAllRooms.all();
export const availableRooms = rooms.map((room) => room.name);
const checkRoomExists = db.prepare(
  `SELECT 1 FROM rooms WHERE LOWER(name) = LOWER(?)`,
);
export const insertRoom = db.prepare(`INSERT INTO rooms (name) VALUES (?)`);

export function validateRoom(room) {
  if (typeof room !== "string") {
    return null;
  }

  const roomName = room.trim();

  if (!roomName || roomName.length < 3 || roomName.length > 20) {
    return null;
  }

  const normalizedRoom = roomName.toLowerCase();
  if (checkRoomExists.get(normalizedRoom)) {
    return null;
  }

  const validPattern = /^[a-zA-Z0-9_-]+$/;
  if (!validPattern.test(roomName)) {
    return null;
  }

  return normalizedRoom;
}

export function createRoom(roomName) {
    const result = insertRoom.run(roomName);
    availableRooms.push(roomName);
    return result;
}