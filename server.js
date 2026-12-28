import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { registerSocketHandler } from "./controllers/socketController.js";


const app = express();
app.use(express.json());
app.use(express.static("public"));

const httpServer = createServer(app);
const io = new Server(httpServer);

registerSocketHandler(io);

httpServer.listen(3000, () => {
  console.log("Server listening on port 3000");
});
