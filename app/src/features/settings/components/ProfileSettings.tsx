import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { SESSION_QUERY_KEY } from '@/features/auth/hooks/useSession'
import { getProfile, updateProfile, type Profile, type ProfileInput } from '@/features/settings/services/settingsService'
import { ApiError } from '@/lib/api'

function ProfileForm({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<ProfileInput>({
    name: profile.name,
    email: profile.email,
    avatarUrl: profile.avatarUrl ?? '',
  })
  const [saved, setSaved] = useState(false)

  const save = useMutation({
    mutationFn: () =>
      updateProfile({
        name: values.name?.trim(),
        email: values.email?.trim(),
        avatarUrl: values.avatarUrl?.trim() || null,
      }),
    onSuccess: () => {
      setSaved(true)
      void queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: ['settings', 'profile'] })
    },
  })

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSaved(false)
    save.mutate()
  }

  const error = save.error instanceof ApiError ? save.error.message : save.error ? 'Could not save your profile.' : null

  return (
    <Card title="Profile">
      <form onSubmit={onSubmit} className="flex max-w-lg flex-col gap-3">
        <Input
          label="Name"
          required
          maxLength={255}
          value={values.name ?? ''}
          onChange={(e) => setValues((p) => ({ ...p, name: e.target.value }))}
        />
        <Input
          label="Email"
          type="email"
          maxLength={255}
          value={values.email ?? ''}
          onChange={(e) => setValues((p) => ({ ...p, email: e.target.value }))}
          labelAside={<span className="text-[11px] text-gray-400">Cannot change after registration</span>}
        />
        <Input
          label="Avatar URL"
          maxLength={2048}
          value={values.avatarUrl ?? ''}
          onChange={(e) => setValues((p) => ({ ...p, avatarUrl: e.target.value }))}
        />
        {error && (
          <p role="alert" className="text-xs text-rose-700">
            {error}
          </p>
        )}
        {saved && <p className="text-xs text-emerald-700">Profile saved.</p>}
        <div>
          <Button type="submit" variant="primary" disabled={save.isPending || !values.name?.trim()}>
            {save.isPending ? 'Saving…' : 'Save profile'}
          </Button>
        </div>
      </form>
    </Card>
  )
}

export function ProfileSettings() {
  const profile = useQuery({ queryKey: ['settings', 'profile'], queryFn: getProfile })

  if (profile.isPending) return <p className="text-xs text-gray-500">Loading profile…</p>
  if (profile.isError || !profile.data) {
    return (
      <p role="alert" className="text-xs text-rose-700">
        Could not load your profile.
      </p>
    )
  }

  return <ProfileForm profile={profile.data} />
}
