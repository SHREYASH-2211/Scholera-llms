import Banner from '../components/ui/Feedback'

export default function SetupRequiredPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <Banner variant="warning" title="Supabase is not configured">
        Create a <code className="rounded bg-white px-1">.env</code> file from <code className="rounded bg-white px-1">.env.example</code> and set{' '}
        <code className="rounded bg-white px-1">VITE_SUPABASE_URL</code> and <code className="rounded bg-white px-1">VITE_SUPABASE_PUBLISHABLE_KEY</code>, then restart the dev server. On Vercel, add both as environment variables and redeploy.
      </Banner>
    </div>
  )
}
