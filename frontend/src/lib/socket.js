import { io } from 'socket.io-client'
import { API_BASE_URL } from './auth'

export function createChatSocket(token) {
  return io(API_BASE_URL || undefined, {
    auth: { token },
    withCredentials: true,
    transports: ['polling', 'websocket'],
  })
}
