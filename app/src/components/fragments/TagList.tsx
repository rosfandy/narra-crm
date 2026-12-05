import { Badge, type BadgeTone } from '@/components/ui/Badge'

export interface Tag {
  label: string
  tone: BadgeTone
}

interface TagListProps {
  tags: Tag[]
}

export function TagList({ tags }: TagListProps) {
  return (
    <div className="flex items-center gap-1 overflow-hidden">
      {tags.map((tag) => (
        <Badge key={tag.label} tone={tag.tone}>
          {tag.label}
        </Badge>
      ))}
    </div>
  )
}
