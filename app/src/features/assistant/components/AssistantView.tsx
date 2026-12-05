import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { ChatCircle, Plus, Trash, WarningCircle } from '@phosphor-icons/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Markdown } from '@/components/ui/Markdown'
import { ApiError } from '@/lib/api'
import {
  createConversation,
  deleteConversation,
  deleteMessage,
  getConversation,
  listConversations,
  sendMessage,
  type Source,
} from '@/features/assistant/services/assistantService'
import { getContactOptions } from '@/features/notes/services/notesService'

const MAX_LENGTH = 4000

const SUGGESTIONS = [
  'Which deals should I prioritize?',
  'Which contacts have gone quiet?',
  'Summarize my open pipeline.',
  'What tasks are overdue?',
]

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

// Surfaces the provider's stable code so the user knows whether to retry or check configuration.
function errorText(err: unknown) {
  if (err instanceof ApiError) {
    if (err.code === 'AI_NOT_CONFIGURED') return 'The AI assistant is not configured on the server.'
    if (err.status === 503) return 'The AI service is unavailable right now. Your question was saved. Try again.'
    if (err.status === 422) return err.message
  }
  return 'Could not send the message. Try again.'
}

function SourceChips({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null
  return (
    <ul aria-label="Sources" className="mt-2 flex flex-wrap gap-1.5">
      {sources.map((s) => (
        <li
          key={`${s.type}-${s.id}`}
          className="rounded border border-[#c3c6d7]/40 bg-[#f8f9ff] px-1.5 py-0.5 text-[11px] text-[#434655]"
        >
          <span className="font-medium capitalize">{s.type}</span>: {s.label}
        </li>
      ))}
    </ul>
  )
}

// The user's message appears instantly while waiting for the assistant, as a bubble in the thread.
function TypingIndicator({ question }: { question: string }) {
  return (
    <>
      <div className="flex justify-end">
        <div className="max-w-[75%] rounded-xl rounded-br-sm bg-blue-600 px-3.5 py-2 text-[13px] text-white">
          <p className="whitespace-pre-wrap pr-5">{question}</p>
        </div>
      </div>
      <div className="flex items-end gap-2">
        <div
          aria-hidden="true"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#0b1c30] text-[10px] font-semibold text-[#f8f9ff]"
        >
          N
        </div>
        <div
          role="status"
          className="flex items-center gap-1.5 rounded-xl rounded-bl-sm border border-[#c3c6d7]/40 bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(11,28,48,0.04)]"
        >
          <span className="sr-only">Thinking</span>
          {[0, 150, 300].map((delay) => (
            <span
              key={delay}
              className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#565e74] motion-reduce:animate-none"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
      </div>
    </>
  )
}

// Chat with a conversation list. Each message can be grounded in one contact, or in the workspace overview.
export function AssistantView() {
  const queryClient = useQueryClient()
  const [activeId, setActiveId] = useState<string | null>(null)
  const [contactId, setContactId] = useState('')
  const [draft, setDraft] = useState('')
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<HTMLTextAreaElement>(null)

  const conversations = useQuery({ queryKey: ['assistant', 'conversations'], queryFn: listConversations })
  const contacts = useQuery({ queryKey: ['contacts', 'options'], queryFn: getContactOptions })
  const thread = useQuery({
    queryKey: ['assistant', 'conversation', activeId],
    queryFn: () => getConversation(activeId!),
    enabled: Boolean(activeId),
    // Show the previous conversation's content while the next one loads, so switching never blanks out.
    placeholderData: (prev) => prev,
  })

  const messageCount = thread.data?.messages.length ?? 0

  // Keep the newest message in view as the thread grows, scrolling smoothly unless the user opts out of motion.
  useEffect(() => {
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
  }, [messageCount, pendingQuestion])

  // Focus the composer when a conversation opens, so typing starts immediately.
  useEffect(() => {
    composerRef.current?.focus()
  }, [activeId])

  const refreshThread = () => {
    void queryClient.invalidateQueries({ queryKey: ['assistant', 'conversation', activeId] })
    void queryClient.invalidateQueries({ queryKey: ['assistant', 'conversations'] })
  }

  const create = useMutation({
    mutationFn: createConversation,
    onSuccess: (c) => {
      setActiveId(c.id)
      void queryClient.invalidateQueries({ queryKey: ['assistant', 'conversations'] })
    },
  })

  const remove = useMutation({
    mutationFn: deleteConversation,
    onSuccess: (_data, id) => {
      if (id === activeId) setActiveId(null)
      void queryClient.invalidateQueries({ queryKey: ['assistant', 'conversations'] })
    },
  })

  const send = useMutation({
    mutationFn: (content: string) => sendMessage(activeId!, content, contactId || undefined),
    onMutate: (content) => setPendingQuestion(content),
    onSettled: () => setPendingQuestion(null),
    onSuccess: () => {
      setDraft('')
      refreshThread()
    },
    onError: () => {
      // The server keeps the question on failure, so show it from the thread after refetch.
      refreshThread()
    },
  })

  const removeMessage = useMutation({
    mutationFn: (messageId: string) => deleteMessage(activeId!, messageId),
    onSuccess: () => refreshThread(),
  })

  const canSend = Boolean(activeId) && Boolean(draft.trim()) && !send.isPending

  const submit = () => {
    const content = draft.trim()
    if (!canSend) return
    setDraft('')
    send.mutate(content)
  }

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    submit()
  }

  // Enter sends, Shift+Enter adds a line, as chat users expect.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className="flex min-h-0 flex-1 bg-white">
      <aside className="flex w-60 shrink-0 flex-col border-r border-[#c3c6d7]/30 bg-[#f8f9ff]">
        <div className="flex items-center justify-between px-3 pt-3 pb-2">
          <h2 className="text-[11px] font-medium text-[#565e74]">Chats</h2>
          <button
            type="button"
            onClick={() => create.mutate()}
            disabled={create.isPending}
            className="flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-blue-600 hover:bg-[#eff4ff] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus size={12} aria-hidden="true" /> New
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto px-2 pb-3">
          {conversations.isError && (
            <p role="alert" className="px-1 text-xs text-rose-700">
              Could not load conversations.
            </p>
          )}
          {conversations.data?.length === 0 && (
            <p className="px-1 text-xs text-[#565e74]">No chats yet.</p>
          )}
          <ul className="flex flex-col gap-0.5 text-[12.5px]">
            {conversations.data?.map((c) => (
              <li key={c.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  aria-current={c.id === activeId ? 'true' : undefined}
                  className={`min-w-0 flex-1 cursor-pointer truncate rounded-md px-2 py-1 text-left transition-colors hover:bg-[#eff4ff] ${
                    c.id === activeId ? 'bg-[#e5eeff] font-semibold text-[#0b1c30]' : 'text-[#434655]'
                  }`}
                >
                  {c.title ?? 'New conversation'}
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${c.title ?? 'conversation'}`}
                  onClick={() => remove.mutate(c.id)}
                  className="cursor-pointer rounded p-1 text-[#737686] opacity-0 transition-opacity hover:text-rose-600 focus:opacity-100 group-hover:opacity-100"
                >
                  <Trash size={12} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        {!activeId && (
          <div className="flex flex-1 items-center justify-center p-4">
            <EmptyState icon={ChatCircle} title="No conversation selected" description="Start a new chat to ask about your customers and pipeline." />
          </div>
        )}

        {activeId && (
          <>
            <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-auto p-4">
              {thread.isPending && <p className="text-xs text-[#565e74]">Loading conversation…</p>}
              {thread.isError && (
                <p role="alert" className="flex items-center gap-2 text-xs text-rose-700">
                  <WarningCircle size={14} aria-hidden="true" /> Could not load this conversation.
                </p>
              )}
              {messageCount === 0 && !pendingQuestion && (
                <div className="flex flex-col items-center gap-4 pt-10">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#0b1c30] text-sm font-semibold text-[#f8f9ff]">
                    N
                  </div>
                  <div className="text-center">
                    <h2 className="text-sm font-semibold text-[#0b1c30]">Ask about your customers</h2>
                    <p className="mt-1 text-xs text-[#565e74]">Answers can be grounded in a specific contact or your whole workspace.</p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setDraft(s)}
                        className="cursor-pointer rounded-full border border-[#c3c6d7]/60 bg-white px-3 py-1.5 text-xs text-[#434655] transition-colors hover:border-[#737686] hover:text-[#0b1c30]"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {thread.data?.messages.map((m) => {
                const isUser = m.role === 'user'
                return (
                  <div key={m.id} className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    {!isUser && (
                      <div
                        aria-hidden="true"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#0b1c30] text-[10px] font-semibold text-[#f8f9ff]"
                      >
                        N
                      </div>
                    )}
                    <div
                      className={`group relative max-w-[75%] rounded-xl px-3.5 py-2 text-[13px] ${
                        isUser
                          ? 'rounded-br-sm bg-blue-600 text-white'
                          : 'rounded-bl-sm border border-[#c3c6d7]/40 bg-white text-[#0b1c30] shadow-[0_1px_2px_rgba(11,28,48,0.04)]'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap pr-5">{m.content}</p>
                      ) : (
                        <div className="pr-5">
                          <Markdown>{m.content}</Markdown>
                        </div>
                      )}
                      {!isUser && m.sources && <SourceChips sources={m.sources} />}
                      <time className={`mt-1 block text-[10px] ${isUser ? 'text-white/70' : 'text-[#737686]'}`}>
                        {formatWhen(m.createdAt)}
                      </time>
                      <button
                        type="button"
                        onClick={() => removeMessage.mutate(m.id)}
                        disabled={removeMessage.isPending}
                        aria-label="Delete message"
                        className={`absolute right-1 top-1 cursor-pointer rounded p-0.5 opacity-0 transition-opacity focus:opacity-100 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 group-hover:opacity-100 ${
                          isUser ? 'text-white/60 hover:text-white' : 'text-[#737686] hover:text-rose-600'
                        }`}
                      >
                        <Trash size={12} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )
              })}
              {pendingQuestion && <TypingIndicator question={pendingQuestion} />}
              {send.isError && (
                <p role="alert" className="flex items-center gap-2 text-xs text-rose-700">
                  <WarningCircle size={14} aria-hidden="true" /> {errorText(send.error)}
                </p>
              )}
            </div>

            <form onSubmit={onSubmit} className="border-t border-[#c3c6d7]/30 p-3">
              <div className="rounded-xl border border-[#c3c6d7]/60 bg-white transition-colors focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20">
                <textarea
                  aria-label="Message"
                  ref={composerRef}
                  value={draft}
                  maxLength={MAX_LENGTH}
                  onChange={(e) => {
                    setDraft(e.target.value)
                    // Auto-grow with the content, capped by max-h.
                    e.target.style.height = 'auto'
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`
                  }}
                  onKeyDown={onKeyDown}
                  rows={2}
                  placeholder="Ask about your customers…"
                  className="block max-h-40 min-h-[52px] w-full resize-y rounded-t-xl bg-transparent px-3 py-2.5 text-[13px] text-[#0b1c30] outline-none placeholder:text-[#565e74]/60"
                />
                <div className="flex items-center justify-between gap-2 border-t border-[#c3c6d7]/30 px-2 py-1.5">
                  <label className="flex items-center gap-1.5 text-xs text-[#565e74]">
                    <span className="sr-only">Context for answers</span>
                    Context
                    <select
                      value={contactId}
                      onChange={(e) => setContactId(e.target.value)}
                      className="cursor-pointer rounded border border-[#c3c6d7]/60 bg-white px-1.5 py-0.5 text-[12px] text-[#0b1c30] hover:border-[#737686]"
                    >
                      <option value="">Whole workspace</option>
                      {contacts.data?.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.fullName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="flex items-center gap-3">
                    {draft.length > MAX_LENGTH - 200 && (
                      <span className="text-[11px] text-[#737686]">
                        {MAX_LENGTH - draft.length} characters left
                      </span>
                    )}
                    <span className="hidden text-[11px] text-[#737686] sm:inline">
                      Enter to send, Shift+Enter for a new line
                    </span>
                    <Button type="submit" variant="primary" disabled={!canSend}>
                      {send.isPending ? 'Sending…' : 'Send'}
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  )
}
