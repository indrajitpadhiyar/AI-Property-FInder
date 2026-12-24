import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { allowedOrigins } from "../../app.js";
import { JWT_SECRET } from "../env/env.js";
import Inquiry from "../model/inquiry.model.js";
import Property from "../model/property.model.js";
import User from "../model/user.model.js";
import { getRedisClient } from "../config/redis.js";
import { refId, serializeInquiry } from "../routes/property.routes.js";
import { decryptChatAtRest, encryptChatAtRest } from "../utils/chatCrypto.js";
import { AUTH_COOKIE_NAME, getCookieValue } from "../utils/cookies.js";

const INQUIRY_META_TTL_SEC = 3600;

export async function cacheInquiryMeta(inquiry) {
  try {
    if (!inquiry?.id) return;
    const userDoc = inquiry.user && typeof inquiry.user === "object" && inquiry.user.username ? inquiry.user : null;
    const ownerDoc = inquiry.owner && typeof inquiry.owner === "object" && inquiry.owner.username ? inquiry.owner : null;
    const meta = {
      id: inquiry.id,
      userId: refId(inquiry.user),
      ownerId: refId(inquiry.owner),
      propertyId: inquiry.propertyId,
      propertyTitle: inquiry.propertyTitle,
      buyerName: userDoc?.username || inquiry.buyerName || "Property Seeker",
      buyerPhoto: userDoc?.avatar || inquiry.buyerPhoto || "",
      brokerName: ownerDoc?.username || inquiry.brokerName || "Property Owner",
      brokerPhoto: ownerDoc?.avatar || inquiry.brokerPhoto || "",
    };
    const redis = getRedisClient();
    await redis.set(`inquiry:v2:meta:${inquiry.id}`, JSON.stringify(meta), "EX", INQUIRY_META_TTL_SEC);
  } catch {
    // Non-fatal cache miss
  }
}

export async function invalidateInquiryMeta(inquiryId) {
  try {
    if (!inquiryId) return;
    const redis = getRedisClient();
    await redis.del(`inquiry:v2:meta:${inquiryId}`);
  } catch {
    // Ignore cache errors
  }
}

async function getCachedInquiryMeta(inquiryId) {
  try {
    if (!inquiryId) return null;
    const redis = getRedisClient();
    const raw = await redis.get(`inquiry:v2:meta:${inquiryId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function emitInquiryUpdate(io, inquiry, senderUser, { notify = false, text = "", senderId = "" } = {}) {
  if (!io || !inquiry) return;

  const buyerId = refId(inquiry.user);
  io.to(`user:${buyerId}`).emit("chat:inquiry_updated", {
    inquiry: serializeInquiry(inquiry, buyerId),
  });

  const ownerId = refId(inquiry.owner);
  const hasRealOwner = Boolean(ownerId && ownerId !== buyerId);
  if (!hasRealOwner) return;

  io.to(`user:${ownerId}`).emit("chat:inquiry_updated", {
    inquiry: serializeInquiry(inquiry, ownerId),
  });

  if (notify && senderId) {
    const isOwnerSender = ownerId === String(senderId);
    const recipientId = isOwnerSender ? buyerId : ownerId;
    const serializedForRecipient = serializeInquiry(inquiry, recipientId);
    io.to(`user:${recipientId}`).emit("chat:notification", {
      inquiryId: inquiry.id,
      propertyId: inquiry.propertyId,
      propertyTitle: inquiry.propertyTitle,
      senderName:
        senderUser?.username ||
        (isOwnerSender ? serializedForRecipient.brokerName : serializedForRecipient.buyerName),
      senderPhoto:
        senderUser?.avatar ||
        (isOwnerSender ? serializedForRecipient.brokerPhoto : serializedForRecipient.buyerPhoto),
      text:
        typeof (text || inquiry.lastMessage) === "string" &&
        (text || inquiry.lastMessage).startsWith("e2ee:v1:")
          ? "🔒 Encrypted message"
          : decryptChatAtRest(text || inquiry.lastMessage) || "New inquiry message",
    });
  }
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
        await inquiry.populate([
          { path: "user", select: "username avatar e2eePublicKey" },
          { path: "owner", select: "username avatar e2eePublicKey" },
        ]);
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
          senderId,
          text,
        } = payload ?? {};

        if (senderId && String(senderId) !== String(socket.userId)) {
          return reply({
            ok: false,
            code: "SESSION_MISMATCH",
            message: "Your active account changed in another tab. Please refresh the page.",
          });
        }

        if (typeof propertyId !== "string" || !propertyId.trim() || typeof text !== "string" || !text.trim()) {
          return reply({ ok: false, message: "Property ID and message text are required." });
        }

        const cleanPropertyId = propertyId.trim();
        const cleanText = text.trim().slice(0, 2000);
        const storedText = encryptChatAtRest(cleanText);
        const cleanTitle = String(propertyTitle).trim() || "Property Inquiry";
        const now = new Date();
        const messageObj = { sender: "user", text: storedText, createdAt: now };

        // Fast path: if inquiryId is cached in Redis, emit to recipient immediately before MongoDB write
        const cachedMeta =
          inquiryId && mongoose.Types.ObjectId.isValid(inquiryId)
            ? await getCachedInquiryMeta(inquiryId)
            : null;

        if (
          cachedMeta &&
          (cachedMeta.userId === String(socket.userId) || cachedMeta.ownerId === String(socket.userId))
        ) {
          const isOwnerSender = Boolean(cachedMeta.ownerId && cachedMeta.ownerId === String(socket.userId));
          const senderRole = isOwnerSender ? "broker" : "user";
          messageObj.sender = senderRole;
          const hasRealOwner = Boolean(cachedMeta.ownerId && cachedMeta.ownerId !== cachedMeta.userId);
          const recipientId = isOwnerSender ? cachedMeta.userId : cachedMeta.ownerId;

          const instantPayload = {
            inquiryId: cachedMeta.id,
            propertyId: cachedMeta.propertyId,
            propertyTitle: cachedMeta.propertyTitle,
            senderId: String(socket.userId),
            senderPublicKey: socket.user?.e2eePublicKey || "",
            message: { sender: senderRole, text: cleanText, createdAt: now.toISOString() },
          };

          if (hasRealOwner && recipientId) {
            io.to(`user:${recipientId}`).emit("chat:instant_message", instantPayload);
            io.to(`user:${recipientId}`).emit("chat:notification", {
              inquiryId: cachedMeta.id,
              propertyId: cachedMeta.propertyId,
              propertyTitle: cachedMeta.propertyTitle,
              senderName:
                socket.user?.username ||
                (isOwnerSender ? cachedMeta.brokerName : cachedMeta.buyerName),
              senderPhoto:
                socket.user?.avatar ||
                (isOwnerSender ? cachedMeta.brokerPhoto : cachedMeta.buyerPhoto),
              text: cleanText.startsWith("e2ee:v1:") ? "🔒 Encrypted message" : cleanText,
            });
          }

          reply({ ok: true, instant: true, message: instantPayload.message });

          // Persist atomically in MongoDB in the background without blocking instant delivery
          const incUpdate = isOwnerSender
            ? { unreadByUser: 1 }
            : hasRealOwner
              ? { unreadByOwner: 1 }
              : {};
          const setUpdate = isOwnerSender
            ? { lastMessage: storedText, unreadByOwner: 0, deletedBy: [] }
            : { lastMessage: storedText, unreadByUser: 0, deletedBy: [] };

          await Inquiry.updateOne(
            { _id: cachedMeta.id },
            {
              $push: { messages: messageObj },
              $set: setUpdate,
              ...(Object.keys(incUpdate).length > 0 ? { $inc: incUpdate } : {}),
            }
          );
          return;
        }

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
          const resolvedBrokerName = propertyDoc?.owner?.username || String(brokerName).trim() || "Property Owner";
          const resolvedBrokerRole = propertyDoc?.owner ? "Property Owner" : String(brokerRole).trim() || "Property Owner";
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
            lastMessage: storedText,
            unreadByOwner: ownerId && String(ownerId) !== String(socket.userId) ? 1 : 0,
            messages: [{ sender: "user", text: storedText, createdAt: now }],
          });
        } else {
          if (!inquiry.owner && mongoose.Types.ObjectId.isValid(cleanPropertyId)) {
            const propertyDoc = await Property.findById(cleanPropertyId).populate("owner", "username avatar");
            if (propertyDoc?.owner) {
              inquiry.owner = propertyDoc.owner.id || propertyDoc.owner;
              inquiry.brokerName = propertyDoc.owner.username || inquiry.brokerName;
              inquiry.brokerRole = "Property Owner";
              inquiry.brokerPhoto = propertyDoc.owner.avatar || inquiry.brokerPhoto;
            }
          }
          const isOwnerSender = Boolean(inquiry.owner && refId(inquiry.owner) === String(socket.userId));
          inquiry.messages.push({ sender: isOwnerSender ? "broker" : "user", text: storedText, createdAt: now });
          inquiry.lastMessage = storedText;
          inquiry.deletedBy = [];
          if (isOwnerSender) {
            inquiry.unreadByUser = (inquiry.unreadByUser || 0) + 1;
            inquiry.unreadByOwner = 0;
          } else if (inquiry.owner) {
            inquiry.unreadByOwner = (inquiry.unreadByOwner || 0) + 1;
            inquiry.unreadByUser = 0;
          }
          await inquiry.save();
        }

        await inquiry.populate([
          { path: "user", select: "username avatar e2eePublicKey" },
          { path: "owner", select: "username avatar e2eePublicKey" },
        ]);
        await cacheInquiryMeta(inquiry);

        const senderSerialized = serializeInquiry(inquiry, socket.userId);
        reply({ ok: true, inquiry: senderSerialized });
        emitInquiryUpdate(io, inquiry, socket.user, {
          notify: true,
          text: cleanText,
          senderId: socket.userId,
        });
      } catch {
        return reply({ ok: false, message: "Could not send message." });
      }
    });
  });

  return io;
}
