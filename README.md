ChatPulse — Real-Time Chat Application
ChatPulse is a browser-based, room-based messaging application built with Node.js, Express, Socket.IO, and SQLite. It allows multiple users to join chat rooms, exchange messages in real time, see room presence and typing activity, and react to messages with emojis.

The project was developed as part of a SkillMe full-stack development internship. Its main focus is backend development, event-driven communication, persistence, validation, and coordinating state across multiple connected clients.

Contents
- Features
- Technology Stack
- Application Architecture
- Project Structure
- Getting Started
- How the Application Works
- Socket.IO Event Reference
- Database Design
- Validation and Error Handling
- SkillMe Requirements Coverage
- Testing Checklist
- Known Limitations

Features
Messaging and chat rooms
- Real-time message delivery using Socket.IO.
- Multiple simultaneous users in the same chat room.
- Predefined rooms: general, study, and random.
- Custom room creation with server-side validation.
- Room-specific message delivery: messages are broadcast only to users currently in that room.
- Join and leave notifications when users enter, switch rooms, or disconnect.
- Persistent message history stored in SQLite.
- The latest 50 messages per room are loaded when a user joins or switches rooms.
Presence and live activity
- Active username validation to prevent duplicate usernames among connected users.
- Room-specific online-user list.
- Live typing indicators, including support for multiple users typing at the same time.
- Typing indicators are broadcast to other users in the same room, not back to the person typing.
Emoji reactions
- Four supported reactions: 👍, ❤️, 😂, and 😮.
- Reaction counts update live for everyone in the current room.
- Reactions persist in SQLite and are restored when users load room history or refresh the browser.
- Each username can have one reaction per message. Selecting another emoji changes that user's existing reaction for that message.
- The UI indicates which reaction the current username has selected.
User interface
- Room sidebar and online-user panel.
- Message timestamps.
- Automatic scroll to the latest message.
- Send button remains disabled when the message input is empty or contains only whitespace.
- Responsive styling for different screen sizes.


Technology Stack
Technology	Role in ChatPulse
Node.js	JavaScript runtime for the backend.
Express.js	Creates the web application and serves the frontend files from public/.
Socket.IO	Provides event-based, bidirectional real-time communication between browser clients and the server.
SQLite	Persistent relational database for rooms, messages, and reactions.
better-sqlite3	Synchronous SQLite driver used by the Node.js services.
HTML5	Structure of the chat interface.
CSS3	Layout, responsive styling, and visual presentation.
Browser JavaScript	DOM updates, form handling, Socket.IO client events, typing timers, and reaction rendering.
Nodemon	Restarts the development server when source files change.
Main dependencies
The current package.json defines these application dependencies:
- express — ^5.3.0
- socket.io — ^4.8.4
- better-sqlite3 — ^13.2.0
- nodemon — ^3.1.14
The browser loads the Socket.IO client from the server-provided /socket.io/socket.io.js script. A separately bundled frontend or frontend build step is not required.
Application Architecture
ChatPulse uses a client-server architecture with a small separation between socket event handling and database operations.
Browser (public/index.html, app.js, style.css)
             |
             | Socket.IO events
             v
       Express + HTTP Server
             |
             v
    controllers/socketController.js
       |                    |
       | room operations    | message / reaction operations
       v                    v
 services/roomService.js  services/messageService.js
       |                    |
       +---------+----------+
                 |
                 v
       config/database.js
                 |
                 v
              SQLite


Responsibilities
Layer	                        Responsibility
server.js => Creates the Express application, serves static files, creates the HTTP server, initializes Socket.IO, registers socket handlers, and listens on port 3000.
controllers/socketController.js => Handles socket connections, validates incoming event payloads, manages room membership and in-memory presence, calls services, and broadcasts events.
services/roomService.js	=> Initializes predefined rooms, reads the available room list, validates custom room names, and persists room creation.
services/messageService.js	=> Saves messages, retrieves room history, saves or updates reactions, and retrieves reaction summaries.
config/database.js	=> Opens the SQLite database, enables WAL journal mode, and initializes the database tables.
public/app.js	=> Connects the browser to Socket.IO, emits user actions, listens for server events, and updates the DOM.
public/index.html	=> Defines the chat interface structure.
public/style.css	=> Defines the visual layout and responsive presentation.

Connection and state management
- The browser provides a username through the Socket.IO connection handshake (auth.username).
- The server keeps a users map to prevent duplicate active usernames.
- The server keeps an onlineUsers map keyed by socket ID. Each entry stores the username and the room currently occupied by that socket.
- Socket.IO rooms are used to scope messages, typing indicators, room notices, and reaction updates to the appropriate group.
- Message and reaction data are persisted in SQLite. Online presence and typing state are held in memory while the server process is running.


Project Structure
The main runtime files are organised as follows:
Chat-app/
|
|-- config/
|   `-- database.js
|
|-- controllers/
|   `-- socketController.js
|
|-- public/
|   |-- index.html
|   |-- app.js
|   `-- style.css
|
|-- services/
|   |-- messageService.js
|   `-- roomService.js
|
|-- server.js
|-- package.json
|-- package-lock.json
|-- .gitignore
`-- README.md
The SQLite database file is created automatically at config/chatpulse.db when the application initializes. SQLite may also create chatpulse.db-wal and chatpulse.db-shm files while using WAL mode.


Getting Started
Prerequisites
- Node.js and npm installed.
- Git installed (for cloning the repository).
- A modern web browser.
1. Clone the repository
git clone https://github.com/MdJ-1003/Chat-app.git
cd Chat-app
2. Install dependencies
npm install
3. Start the development server
npm run dev
This runs nodemon server.js.

To start the application without Nodemon, use:
npm start
4. Open ChatPulse
Visit:
http://localhost:3000
The SQLite database and required tables are initialized automatically when the server starts. The predefined rooms are inserted if they do not already exist.
Available scripts
Command	Description
npm run dev	Starts the application with Nodemon.
npm start	Starts the application with Node.js.


How the Application Works
Joining the chat
1. A user enters a username in the browser.
2. The browser creates a Socket.IO connection with the username in the connection auth object.
3. The server rejects an empty username or a username already in use by another active connection.
4. The server sends the available room names to the connected client.
5. The server automatically joins the user to general and sends the room's latest message history, including saved reaction summaries.
6. The room's online-user list is broadcast to its members.
Sending a message
1. The browser checks that the user is connected and that the message contains non-whitespace text.
2. The browser emits send-message with the message text.
3. The server validates the payload and enforces the 500-character limit.
4. messageService.js inserts the message into SQLite and retrieves the saved row, including its database ID and timestamp.
5. The server emits receive-message to the current Socket.IO room, including the sender.
Switching rooms
1. The browser emits join-room with the selected room name.
2. The server validates that the room exists.
3. The user is removed from the previous Socket.IO room and added to the selected room.
4. The previous room receives an updated online-user list and a leave notice.
5. The new room receives an updated online-user list and a join notice.
6. The joining client receives the selected room's latest 50 messages, with saved reaction summaries.
Creating a custom room
1. The browser emits create-room with the requested room name.
2. The server validates the name and checks for duplicates.
3. roomService.js inserts the room into SQLite and updates the in-memory available-room list.
4. The server sends room-created to the requesting client.
5. The server broadcasts the refreshed available-rooms list to all connected clients.
Typing indicators
1. When a connected user types in the message input, the browser emits typing.
2. The server forwards user-typing with the sender's username to the other users in the current room.
3. The browser resets a 1.5-second inactivity timer on each input event.
4. When the timer expires, the browser emits stop-typing.
5. The server forwards user-stop-typing to the other users in the room.
6. The frontend tracks simultaneous typers in a Set and updates the indicator text.
Emoji reactions
1. A user selects one of the available emoji buttons under a message.
2. The browser emits reaction-button with the message ID and selected emoji.
3. The server validates the message ID, emoji, and current room.
4. messageService.js checks that the message belongs to the current room and inserts or updates the user's reaction in SQLite.
5. The server emits reaction-updated to everyone in the current room, including the user who reacted.
6. When a user joins or refreshes, getMessagesWithReactions() attaches the saved reaction summaries to the messages returned in room-history.


Socket.IO Event Reference
This section documents the application-level Socket.IO events used by the current implementation. Event names are case-sensitive and must match exactly between the browser and server.
Client → Server events
Event	Payload	Purpose and server behaviour
join-room	"string — room name, e.g. ""study"""	Requests to join an available room. The server validates the room, leaves the previous room if necessary, joins the selected room, updates presence, loads history, and sends room notices. A new connection is automatically joined to general, so the browser does not need to emit this event for the initial join.
send-message	"{ ""text"": string }"	Sends a chat message. The server validates the text, saves it in SQLite, and broadcasts the saved message to the current room using receive-message.
create-room	string — requested room name	Requests a custom room. The server validates the name, persists it, acknowledges the creator with room-created, and broadcasts the refreshed room list using available-rooms.
typing	No application payload	Announces that the current user is typing. The server forwards user-typing with the username to the other members of the current room.
stop-typing	No application payload	Announces that the current user has stopped typing. The server forwards user-stop-typing with the username to the other members of the current room.
reaction-button	"{ ""messageId"": number, ""emoji"": string }"	Adds or changes the current user's reaction to a message. The server accepts only a positive safe-integer message ID and one of the supported emojis, verifies that the message belongs to the current room, saves the reaction, and broadcasts the updated summary.
Example send-message payload:
{
  "text": "Hello everyone!"
}
Example reaction-button payload:
{
  "messageId": 106,
  "emoji": "👍"
}
Supported emoji values:
👍  ❤️  😂  😮
Server → Client events
Event	Payload	Purpose and when it is emitted
username-error	string	Sent when the requested username is already in use by another active connection. The connection is then disconnected.
available-rooms	string[] — array of room names	Sent to a newly connected client and broadcast to all connected clients after a room is created. The frontend uses it to render the room list.
room-users	string[] — usernames in the room	Broadcast to the affected room after a user joins, switches rooms, or disconnects. Used to refresh the online-user panel.
room-history	"{ ""room"": string, ""messages"": MessageWithReactions[] }"	Sent to the client joining a room. Contains the room name and up to the latest 50 messages, ordered oldest to newest for display. Each message includes its saved reaction summaries.
room-notice	string	Displays a room join or leave notification. Other members are notified when a user joins or leaves; the joining user also receives a confirmation notice.
room-error	string	Reports an invalid room selection, invalid custom room name, duplicate room name, or a room/history operation error.
room-created	string — created room name	Acknowledges successful room creation to the user who requested it.
receive-message	Message object	Broadcast to all users in the current room after a message is successfully saved. Includes the database ID, room, username, text, and creation timestamp.
message-error	string	Sent when the server encounters an error while saving a message. Invalid message payloads are rejected by the server validation path.
user-typing	string — username	Forwarded to other users in the same room when someone starts typing.
user-stop-typing	string — username	Forwarded to other users in the same room when someone stops typing.
reaction-updated	"{ ""messageId"": number, ""reactions"": ReactionSummary[] }"	Broadcast to everyone in the current room after a reaction is saved or changed. Includes the message ID and the updated summary grouped by emoji.
reaction-error	string	Sent to the requesting user if the target message is not in the current room or the reaction cannot be saved.
Message and reaction payload shapes
A saved message returned by receive-message has this shape:
{
  "id": 106,
  "room": "general",
  "username": "asha",
  "text": "Hello everyone!",
  "created_at": "2026-12-31 10:30:00"
}
A message in room-history also contains a reactions array:
{
  "id": 106,
  "room": "general",
  "username": "asha",
  "text": "Hello everyone!",
  "created_at": "2026-12-31 10:30:00",
  "reactions": [
    {
      "emoji": "👍",
      "count": 2,
      "reactedByUser": 1
    },
    {
      "emoji": "❤️",
      "count": 1,
      "reactedByUser": 0
    }
  ]
}
A ReactionSummary contains:
Field	Type	Meaning
emoji	string	The emoji used for this reaction group.
count	number	Total number of users who selected this emoji for the message.
reactedByUser	number (0 or 1)	Whether the username associated with the current request selected this emoji. Used by the frontend to style the current user's reaction.
Socket.IO connection lifecycle events
In addition to the application events above, the client and server use Socket.IO's built-in lifecycle events:
Event	Direction / listener	Payload or behaviour
connection	Server listens	Fired by Socket.IO when a new socket connection is established. The server reads socket.handshake.auth.username, validates the username, registers the user, sends available-rooms, and automatically joins general.
connect	Client listens	Fired on the browser when the Socket.IO connection is established. The client logs the connected socket ID.
connect_error	Client listens	Fired when a connection attempt fails. The client logs the error message.
disconnect	Client and server listen	Fired when the socket disconnects. The client logs the reason; the server removes the username and socket from its in-memory maps, updates the room's online-user list, and broadcasts a leave notice.
Event delivery and room scope
- io.to(room).emit(...) broadcasts to all sockets in the specified room, including the socket that initiated the action.
- socket.to(room).emit(...) broadcasts to the other sockets in the room, excluding the socket that initiated the action.
- Message delivery and reaction updates use io.to(currentRoom) so the sender sees the same result as other room members.
- Typing indicators use socket.to(currentRoom) so the person typing does not receive their own typing indicator.
- Room presence and history are sent using the relevant room-specific state and the joining socket.


Database Design
ChatPulse uses SQLite through better-sqlite3. The database file is located at config/chatpulse.db and is initialized automatically when config/database.js is imported.
rooms
Stores predefined and custom chat rooms.
Column	Type	Description
id	INTEGER PRIMARY KEY AUTOINCREMENT	Unique room identifier.
name	TEXT NOT NULL UNIQUE	Unique room name.
created_at	TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP	Room creation timestamp.
The predefined rooms are general, study, and random. They are inserted with INSERT OR IGNORE, so restarting the server does not create duplicates.
messages
Stores messages sent to chat rooms.
Column	Type	Description
id	INTEGER PRIMARY KEY AUTOINCREMENT	Unique message identifier.
room	TEXT NOT NULL	Room associated with the message.
username	TEXT NOT NULL	Sender's username.
text	TEXT NOT NULL	Message content.
created_at	TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP	Message creation timestamp.
Room history is selected by room, ordered by message ID descending, limited to 50 rows, and reversed before being returned so messages display chronologically.
message_reactions
Stores each user's reaction to a message.
Column	Type	Description
message_id	INTEGER NOT NULL	ID of the message receiving the reaction.
username	TEXT NOT NULL	User who selected the reaction.
emoji	TEXT NOT NULL	Selected emoji.
created_at	TEXT DEFAULT CURRENT_TIMESTAMP	Creation or last-update timestamp.
The composite primary key (message_id, username) enforces one reaction per username per message. The ON CONFLICT ... DO UPDATE statement changes the existing emoji when that user selects a different one. The table schema also declares a foreign key from message_id to messages(id) with ON DELETE CASCADE.
Persistence summary
Data	Storage	Survives server restart?
Rooms	SQLite rooms table	Yes
Messages	SQLite messages table	Yes
Emoji reactions	SQLite message_reactions table	Yes
Online users	In-memory JavaScript Map objects	No
Current room per connected socket	In-memory JavaScript Map and socket state	No
Typing indicator state	Browser-side Set and transient socket events	No


Validation and Error Handling
Username validation
- The browser requires a non-empty username before attempting to connect.
- The server trims the username received through the connection handshake.
- An empty username is disconnected by the server.
- A username already registered in the active users map is rejected with username-error and the connection is disconnected.
- Usernames are not permanent accounts; the active-name check applies to currently connected sockets.
Message validation
- A message payload must be an object containing a string text property.
- Empty or whitespace-only messages are rejected.
- Messages are limited to 500 characters.
- The server trims the text before saving it.
- Database failures are caught and reported to the sender using message-error.
Room validation
Custom room names must:
- Be strings.
- Contain between 3 and 20 characters after trimming.
- Contain only letters, numbers, underscores, or hyphens (A-Z, a-z, 0-9, _, -).
- Not duplicate an existing room name (case-insensitive check).
Valid room names are normalized to lowercase before being stored. The server also checks that a requested room exists before joining it.
Reaction validation
- messageId must be a positive safe integer.
- emoji must be one of 👍, ❤️, 😂, or 😮.
- The message must belong to the user's current room.
- Database errors are caught and reported with reaction-error.


SkillMe Requirements Coverage
The following table maps the project work to the weekly learning and implementation requirements.
SkillMe stage	Requirement / learning task	ChatPulse implementation
Week 1	Build an Express message board and understand GET/POST request handling. The initial message-board exercise used GET /api/messages to retrieve messages and POST /api/messages to submit a message. In the current integrated runtime, server.js serves the static frontend and message operations are handled through Socket.IO; those standalone routes are not currently registered.
Week 2	Add Socket.IO real-time messaging and support multiple clients.	Socket.IO connection lifecycle, send-message, receive-message, and room-scoped message broadcasting.
Week 2	Show join and leave activity. room-notice notifications on room join, room switch, and disconnect.
Week 3	Add chat rooms and room-specific message delivery. Predefined rooms, custom room creation, room validation, Socket.IO room membership, and available-rooms updates.
Week 3	Persist messages and retrieve message history. SQLite messages table, saveMessage(), getMessagesWithReactions(), and latest-50 room history.
Week 3	Validate messages and handle database failures. Server-side non-empty and 500-character message validation, prepared statements, try/catch, and message-error.
Week 3 stretch	Allow users to create custom rooms.	Validated custom room creation, duplicate checks, SQLite persistence, and dynamic room-list broadcasting.
Week 4	Track online users by socket and room.	onlineUsers map, getRoomUsers(), emitRoomUsers(), and room-users.
Week 4	Show room-specific online users in the interface. Online-users sidebar updated from the room-users event.
Week 4	Implement typing and stop-typing indicators. Browser inactivity timer, typing, stop-typing, user-typing, and user-stop-typing.
Week 4	Improve message usability.	Automatic scroll to latest message and disabled Send button for empty/whitespace-only input.
Week 4	Document socket events and prepare a demo.	This README's event and payload reference, testing checklist, and screenshot/demo section.
Stretch	Add reactions to chat messages.	Emoji reaction buttons, SQLite persistence, per-user reaction upsert, live reaction-updated broadcast, and reaction restoration through room history.
REST API note: The Week 1 prototype used GET /api/messages and POST /api/messages. The current integrated version of server.js does not expose those standalone routes; it serves the frontend through Express and uses Socket.IO for message submission and room-history delivery. This distinction is intentional so the README records the Week 1 learning milestone without suggesting that those routes are active in the final runtime.


Testing Checklist
Use at least two separate browser sessions (for example, a regular window and an incognito window) to test multi-user behaviour.
Connection and presence
- [ ] Join the application with a valid username.
- [ ] Attempt to join with an empty username.
- [ ] Open a second session using a different username.
- [ ] Attempt to connect with a username already in use.
- [ ] Confirm both users appear in the correct room's online-user list.
- [ ] Close one browser session and confirm the online-user list and leave notice update.
Messages and rooms
- [ ] Send a message and verify it appears in all clients in the same room.
- [ ] Verify users in another room do not receive that message.
- [ ] Try submitting an empty or whitespace-only message.
- [ ] Try submitting a message longer than 500 characters.
- [ ] Switch between general, study, and random.
- [ ] Confirm each room displays its own message history.
- [ ] Create a valid custom room.
- [ ] Try a duplicate room name and an invalid room name.
- [ ] Confirm the updated room list is broadcast to connected users.
- [ ] Refresh the browser and confirm saved messages remain available.
- [ ] Confirm only the latest 50 messages are loaded for a room.
Typing and reactions
- [ ] Start typing in one client and confirm other users in the same room see the typing indicator.
- [ ] Stop typing and confirm the indicator disappears after the inactivity timeout.
- [ ] Have multiple users type simultaneously and confirm the indicator represents all active typers.
- [ ] Add each supported emoji reaction to a message.
- [ ] React to the same message from multiple usernames and confirm counts update for all clients.
- [ ] Change a user's reaction and confirm the previous emoji count decreases while the new emoji count increases.
- [ ] Join the room from another browser and confirm previously saved reactions load immediately.
- [ ] Refresh the browser and confirm messages and reactions are restored from SQLite.
Interface
- [ ] Confirm the Send button is disabled when the input is empty or whitespace-only.
- [ ] Confirm the Send button becomes enabled after entering a message.
- [ ] Confirm the Send button is disabled again after submitting a message.
- [ ] Confirm the message view automatically scrolls to the latest message.
- [ ] Check the layout at desktop, tablet, and mobile widths.


Known Limitations
- Usernames are temporary session identifiers, not registered accounts. There is no password-based authentication or persistent user profile system.
- The active username map and online-user presence are stored in server memory. They reset when the server process restarts.
- Typing state is transient and is not stored in the database.
- Only the latest 50 messages are returned when a user enters a room.
- The current integrated server does not register standalone REST endpoints for message creation or retrieval; those operations use Socket.IO events.
- The application is a learning project and does not yet include production features such as persistent authentication, rate limiting, moderation, or distributed presence across multiple server instances.

Author
Md Jasimuddin
GitHub: @MdJ-1003
Built as a hands-on project to learn backend development, real-time communication, database persistence, and event-driven application design.