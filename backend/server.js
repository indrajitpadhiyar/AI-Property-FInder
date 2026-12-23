import { createServer } from "node:http";
import app from "./app.js";
import { connectDB } from "./src/config/db.js";
import { port, JWT_SECRET } from "./src/env/env.js";
import User from "./src/model/user.model.js";
import { attachChatSocket } from "./src/socket/chat.socket.js";

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error("Set JWT_SECRET to a random secret of at least 32 characters in backend/.env");
}

try {
  await connectDB();
  await User.init();
  console.log("MongoDB connected");
  const server = createServer(app);
  const io = attachChatSocket(server);
  app.set("io", io);
  server.listen(port, () => console.log(`Server is running on port ${port}`));
} catch (error) {
  console.error("Database startup failed. Check MongoDB and MONGODB_URI.", error.name);
  process.exit(1);
}
