import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { allowedOrigins } from "../../app.js";
import { JWT_SECRET } from "../env/env.js";
import Inquiry from "../model/inquiry.model.js";
import User from "../model/user.model.js";
import { AUTH_COOKIE_NAME, getCookieValue } from "../utils/cookies.js";

function serializeInquiry(doc) {
  return {
    id: doc.id,
    propertyId: doc.propertyId,
    propertyTitle: doc.propertyTitle,
    propertyLocation: doc.propertyLocation,
    propertyPrice: doc.propertyPrice,
    brokerName: doc.brokerName,
    brokerRole: doc.brokerRole,
    brokerPhoto: doc.brokerPhoto,
    lastMessage: doc.lastMessage,
    messages: doc.messages || [],
    updatedAt: doc.updatedAt,
    createdAt: doc.createdAt,
  };
}

function buildBrokerReply({ brokerName, propertyTitle, userText }) {
  const lower = userText.toLowerCase();
  if (lower.includes("visit") || lower.includes("tour")) {
    return `Sure! I can arrange a tour of ${propertyTitle}. What day and time works best for you?`;
  }
  if (lower.includes("3d") || lower.includes("floor")) {
    return `I've noted your request for ${propertyTitle}'s floor plan and 3D tour details—sharing them shortly.`;
  }
  if (lower.includes("available") || lower.includes("price")) {
    return `Yes, ${propertyTitle} is currently available. Feel free to share your preferred budget or timeline!`;
  }
  return `Thanks for reaching out about ${propertyTitle}! I'm ${brokerName} and I'll get back to you right away.`;
}

export function attachChatSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin.replace(/\/$/, ""))) {
          return callback(null, true);
        }
        return callback(new Error("Not allowed by CORS"));
      },
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const authToken = typeof socket.handshake.auth?.token === "string" ? socket.handshake.auth.token.trim() : "";
      const cookieToken = getCookieValue(socket.handshake, AUTH_COOKIE_NAME);
      const token = authToken || cookieToken;
      if (!token) {
        return next(new Error("Authentication required"));
      }
      const payload = jwt.verify(token, JWT_SECRET);
      if (payload.purpose) {
        return next(new Error("Invalid authentication token"));
      }
      const user = await User.findById(payload.sub);
      if (!user) {
        return next(new Error("User no longer exists"));
      }
      socket.userId = user.id;
      return next();
    } catch {
      return next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const userRoom = `user:${socket.userId}`;
    socket.join(userRoom);

    socket.on("chat:join", ({ propertyId } = {}) => {
      if (typeof propertyId === "string" && propertyId.trim()) {
        socket.join(`chat:${socket.userId}:${propertyId.trim()}`);
      }
    });

    socket.on("chat:send", async (payload, ack) => {
      const reply = (res) => {
        if (typeof ack === "function") ack(res);
      };

      try {
        const {
          propertyId,
          propertyTitle = "Property Inquiry",
          propertyLocation = "",
          propertyPrice = "",
          brokerName = "LandHub Advisor",
          brokerRole = "Verified Property Advisor",
          brokerPhoto = "",
          text,
        } = payload ?? {};

        if (typeof propertyId !== "string" || !propertyId.trim() || typeof text !== "string" || !text.trim()) {
          return reply({ ok: false, message: "Property ID and message text are required." });
        }

        const cleanPropertyId = propertyId.trim();
        const cleanText = text.trim().slice(0, 2000);
        const cleanTitle = String(propertyTitle).trim() || "Property Inquiry";
        const cleanBrokerName = String(brokerName).trim() || "LandHub Advisor";

        let inquiry = await Inquiry.findOne({ user: socket.userId, propertyId: cleanPropertyId });
        if (!inquiry) {
          inquiry = await Inquiry.create({
            user: socket.userId,
            propertyId: cleanPropertyId,
            propertyTitle: cleanTitle,
            propertyLocation: String(propertyLocation).trim(),
            propertyPrice: String(propertyPrice).trim(),
            brokerName: cleanBrokerName,
            brokerRole: String(brokerRole).trim() || "Verified Property Advisor",
            brokerPhoto: String(brokerPhoto).trim(),
            lastMessage: cleanText,
            messages: [{ sender: "user", text: cleanText, createdAt: new Date() }],
          });
        } else {
          inquiry.messages.push({ sender: "user", text: cleanText, createdAt: new Date() });
          inquiry.lastMessage = cleanText;
          await inquiry.save();
        }

        const serialized = serializeInquiry(inquiry);
        io.to(userRoom).emit("chat:inquiry_updated", { inquiry: serialized });
        reply({ ok: true, inquiry: serialized });

        // Real-time broker typing + reply
        io.to(userRoom).emit("chat:broker_typing", { propertyId: cleanPropertyId, isTyping: true });
        setTimeout(async () => {
          try {
            const latest = await Inquiry.findOne({ user: socket.userId, propertyId: cleanPropertyId });
            if (!latest) return;
            const brokerReply = buildBrokerReply({
              brokerName: latest.brokerName,
              propertyTitle: latest.propertyTitle,
              userText: cleanText,
            });
            latest.messages.push({ sender: "broker", text: brokerReply, createdAt: new Date() });
            latest.lastMessage = brokerReply;
            await latest.save();
            io.to(userRoom).emit("chat:broker_typing", { propertyId: cleanPropertyId, isTyping: false });
            io.to(userRoom).emit("chat:inquiry_updated", { inquiry: serializeInquiry(latest) });
          } catch {
            io.to(userRoom).emit("chat:broker_typing", { propertyId: cleanPropertyId, isTyping: false });
          }
        }, 700);
      } catch {
        return reply({ ok: false, message: "Could not send message." });
      }
    });
  });

  return io;
}
