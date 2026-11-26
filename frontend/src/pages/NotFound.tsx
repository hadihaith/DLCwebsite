import { LinkButton } from '../components/ui'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-5 py-24 text-center">
      <p className="font-display text-8xl text-council/20">404</p>
      <h1 className="mt-2 text-4xl text-council">This page does not exist</h1>
      <p className="mt-4 text-muted">The link may be old or mistyped.</p>
      <div className="mt-8 flex gap-3">
        <LinkButton to="/">Go to the home page</LinkButton>
        <LinkButton to="/contact" variant="secondary">
          Ask the council
        </LinkButton>
      </div>
    </div>
  )
}
