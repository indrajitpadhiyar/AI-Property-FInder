import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { allowedOrigins } from "../../app.js";
import { JWT_SECRET } from "../env/env.js";
import Inquiry from "../model/inquiry.model.js";
import Property from "../model/property.model.js";
import User from "../model/user.model.js";
import { serializeInquiry } from "../routes/property.routes.js";
import { AUTH_COOKIE_NAME, getCookieValue } from "../utils/cookies.js";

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
      socket.user = user;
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

    socket.on("chat:mark_read", async ({ inquiryId } = {}) => {
      try {
        if (!inquiryId || !mongoose.Types.ObjectId.isValid(inquiryId)) return;
        const inquiry = await Inquiry.findOne({
          _id: inquiryId,
          $or: [{ user: socket.userId }, { owner: socket.userId }],
        });
        if (!inquiry) return;
        if (inquiry.owner && String(inquiry.owner) === String(socket.userId)) {
          inquiry.unreadByOwner = 0;
        } else {
          inquiry.unreadByUser = 0;
        }
        await inquiry.save();
        io.to(userRoom).emit("chat:inquiry_updated", {
          inquiry: serializeInquiry(inquiry, socket.userId),
        });
      } catch {
        // Ignore read-receipt errors.
      }
    });

    socket.on("chat:send", async (payload, ack) => {
      const reply = (res) => {
        if (typeof ack === "function") ack(res);
      };

      try {
        const {
          inquiryId,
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

        let inquiry =
          inquiryId && mongoose.Types.ObjectId.isValid(inquiryId)
            ? await Inquiry.findOne({ _id: inquiryId, $or: [{ user: socket.userId }, { owner: socket.userId }] })
            : await Inquiry.findOne({ user: socket.userId, propertyId: cleanPropertyId });

        if (!inquiry) {
          let propertyDoc = null;
          if (mongoose.Types.ObjectId.isValid(cleanPropertyId)) {
            propertyDoc = await Property.findById(cleanPropertyId).populate("owner", "username avatar");
          }
          const ownerId = propertyDoc?.owner?.id || (propertyDoc?.owner ? String(propertyDoc.owner) : null);
          const resolvedBrokerName = propertyDoc?.owner?.username || String(brokerName).trim() || "LandHub Advisor";
          const resolvedBrokerRole = propertyDoc?.owner ? "Property Owner" : String(brokerRole).trim() || "Verified Property Advisor";
          const resolvedBrokerPhoto = propertyDoc?.owner?.avatar || String(brokerPhoto).trim();

          inquiry = await Inquiry.create({
            user: socket.userId,
            owner: ownerId,
            buyerName: socket.user?.username || "Property Seeker",
            buyerPhoto: socket.user?.avatar || "",
            propertyId: cleanPropertyId,
            propertyTitle: cleanTitle,
            propertyLocation: String(propertyLocation).trim(),
            propertyPrice: String(propertyPrice).trim(),
            brokerName: resolvedBrokerName,
            brokerRole: resolvedBrokerRole,
            brokerPhoto: resolvedBrokerPhoto,
            lastMessage: cleanText,
            unreadByOwner: ownerId && String(ownerId) !== String(socket.userId) ? 1 : 0,
            messages: [{ sender: "user", text: cleanText, createdAt: new Date() }],
          });
        } else {
          const isOwnerSender = Boolean(inquiry.owner && String(inquiry.owner) === String(socket.userId));
          inquiry.messages.push({ sender: isOwnerSender ? "broker" : "user", text: cleanText, createdAt: new Date() });
          inquiry.lastMessage = cleanText;
          if (isOwnerSender) {
            inquiry.unreadByUser = (inquiry.unreadByUser || 0) + 1;
            inquiry.unreadByOwner = 0;
          } else if (inquiry.owner) {
            inquiry.unreadByOwner = (inquiry.unreadByOwner || 0) + 1;
            inquiry.unreadByUser = 0;
          }
          await inquiry.save();
        }

        const senderSerialized = serializeInquiry(inquiry, socket.userId);
        io.to(userRoom).emit("chat:inquiry_updated", { inquiry: senderSerialized });
        reply({ ok: true, inquiry: senderSerialized });

        const hasRealOwner = Boolean(inquiry.owner && String(inquiry.owner) !== String(inquiry.user));

        if (hasRealOwner) {
          const isOwnerSender = String(inquiry.owner) === String(socket.userId);
          const recipientId = isOwnerSender ? String(inquiry.user) : String(inquiry.owner);
          const recipientRoom = `user:${recipientId}`;
          const recipientSerialized = serializeInquiry(inquiry, recipientId);

          io.to(recipientRoom).emit("chat:inquiry_updated", { inquiry: recipientSerialized });
          io.to(recipientRoom).emit("chat:notification", {
            inquiryId: inquiry.id,
            propertyId: inquiry.propertyId,
            propertyTitle: inquiry.propertyTitle,
            senderName: socket.user?.username || (isOwnerSender ? inquiry.brokerName : inquiry.buyerName),
            senderPhoto: socket.user?.avatar || (isOwnerSender ? inquiry.brokerPhoto : inquiry.buyerPhoto),
            text: cleanText,
          });
        } else {
          // Demo catalog property without a separate real owner: simulate broker reply
          io.to(userRoom).emit("chat:broker_typing", { propertyId: cleanPropertyId, isTyping: true });
          setTimeout(async () => {
            try {
              const latest = await Inquiry.findById(inquiry.id);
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
              io.to(userRoom).emit("chat:inquiry_updated", { inquiry: serializeInquiry(latest, socket.userId) });
            } catch {
              io.to(userRoom).emit("chat:broker_typing", { propertyId: cleanPropertyId, isTyping: false });
            }
          }, 700);
        }
      } catch {
        return reply({ ok: false, message: "Could not send message." });
      }
    });
  });

  return io;
}
