import { apiFetch } from '@/lib/api'

// Shapes from narra-api assistant.service.
export interface Source {
  type: 'contact' | 'note' | 'deal' | 'task' | 'activity'
  id: string
  label: string
}

export interface Conversation {
  id: string
  title: string | null
  createdAt: string
  updatedAt: string
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources: Source[] | null
  createdAt: string
}

export interface ConversationDetail extends Conversation {
  messages: Message[]
}

export function listConversations() {
  return apiFetch<Conversation[]>('/assistant/conversations')
}

export function createConversation() {
  return apiFetch<Conversation>('/assistant/conversations', { method: 'POST' })
}

export function getConversation(id: string) {
  return apiFetch<ConversationDetail>(`/assistant/conversations/${id}`)
}

export function deleteConversation(id: string) {
  return apiFetch<void>(`/assistant/conversations/${id}`, { method: 'DELETE' })
}

export function deleteMessage(conversationId: string, messageId: string) {
  return apiFetch<void>(`/assistant/conversations/${conversationId}/messages/${messageId}`, { method: 'DELETE' })
}

export function sendMessage(conversationId: string, content: string, contactId?: string) {
  return apiFetch<{ userMessage: Message; assistantMessage: Message }>(`/assistant/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content, ...(contactId ? { contactId } : {}) }),
  })
}
