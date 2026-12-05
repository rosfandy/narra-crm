import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { getPreferences, updatePreferences } from '@/features/settings/services/settingsService'
import { ApiError } from '@/lib/api'

function PreferencesEditor({ initial }: { initial: Record<string, unknown> }) {
  const queryClient = useQueryClient()
  const [text, setText] = useState(() => JSON.stringify(initial, null, 2))
  const [parseError, setParseError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const save = useMutation({
    mutationFn: (patch: Record<string, unknown>) => updatePreferences(patch),
    onSuccess: () => {
      setSaved(true)
      void queryClient.invalidateQueries({ queryKey: ['settings', 'preferences'] })
    },
  })

  const onSave = () => {
    setSaved(false)
    setParseError(null)
    let parsed: unknown
    try {
      parsed = JSON.parse(text || '{}')
    } catch {
      setParseError('Preferences must be valid JSON.')
      return
    }
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      setParseError('Preferences must be a JSON object.')
      return
    }
    save.mutate(parsed as Record<string, unknown>)
  }

  const error = parseError ?? (save.error instanceof ApiError ? save.error.message : save.error ? 'Could not save preferences.' : null)

  return (
    <Card title="Preferences">
      <div className="flex max-w-2xl flex-col gap-3">
        <p className="text-xs text-gray-500">
          Stored as a JSON object. Saving merges these keys into the stored preferences; a key set to <code>null</code> is removed.
        </p>
        <textarea
          aria-label="Preferences JSON"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={12}
          spellCheck={false}
          className="rounded-lg border border-[#c3c6d7]/60 bg-[#fbfcfe] px-3 py-2 font-mono text-xs text-[#0b1c30] outline-none focus:border-blue-600 focus:bg-white"
        />
        {error && (
          <p role="alert" className="text-xs text-rose-700">
            {error}
          </p>
        )}
        {saved && <p className="text-xs text-emerald-700">Preferences saved.</p>}
        <div>
          <Button variant="primary" onClick={onSave} disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save preferences'}
          </Button>
        </div>
      </div>
    </Card>
  )
}

export function PreferencesSettings() {
  const preferences = useQuery({ queryKey: ['settings', 'preferences'], queryFn: getPreferences })

  if (preferences.isPending) return <p className="text-xs text-gray-500">Loading preferences…</p>
  if (preferences.isError || !preferences.data) {
    return (
      <p role="alert" className="text-xs text-rose-700">
        Could not load preferences.
      </p>
    )
  }

  return <PreferencesEditor initial={preferences.data} />
}
