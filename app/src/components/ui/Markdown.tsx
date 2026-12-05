import ReactMarkdown from 'react-markdown'
import type { ReactNode } from 'react'

// Styling for the markdown elements the assistant actually emits: paragraphs, bold, lists, code.
// HTML in the source is escaped by react-markdown, so model output cannot inject markup.
const components: Record<string, (props: { children?: ReactNode; href?: string }) => ReactNode> = {
  p: ({ children }) => <p className="my-1.5 first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="my-1.5 list-disc space-y-1 pl-5 first:mt-0 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="my-1.5 list-decimal space-y-1 pl-5 first:mt-0 last:mb-0">{children}</ol>,
  li: ({ children }) => <li className="pl-0.5">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  em: ({ children }) => <em>{children}</em>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noreferrer" className="text-blue-600 underline underline-offset-2">
      {children}
    </a>
  ),
  code: ({ children }) => <code className="rounded bg-[#f1f2f4] px-1 py-0.5 font-mono text-[12px]">{children}</code>,
  pre: ({ children }) => (
    <pre className="my-1.5 overflow-x-auto rounded-lg bg-[#f8f9ff] p-2.5 first:mt-0 last:mb-0">{children}</pre>
  ),
  h1: ({ children }) => <h3 className="my-2 text-sm font-semibold first:mt-0">{children}</h3>,
  h2: ({ children }) => <h3 className="my-2 text-sm font-semibold first:mt-0">{children}</h3>,
  h3: ({ children }) => <h3 className="my-2 text-sm font-semibold first:mt-0">{children}</h3>,
  blockquote: ({ children }) => (
    <blockquote className="my-1.5 border-l-2 border-[#c3c6d7]/60 pl-2.5 text-[#434655]">{children}</blockquote>
  ),
}

interface MarkdownProps {
  children: string
}

export function Markdown({ children }: MarkdownProps) {
  return (
    <div className="text-[13px] leading-relaxed">
      <ReactMarkdown components={components}>{children}</ReactMarkdown>
    </div>
  )
}
