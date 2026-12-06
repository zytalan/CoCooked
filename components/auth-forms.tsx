"use client";

import { useActionState } from "react";
import { completeProfile, joinWithInvite, passwordAuth, sendMagicLink, setPassword, signIn, signInWithGoogle } from "@/app/actions";

/** Dev mode: username only. */
export function SignInForm({ next = "/" }: { next?: string }) {
  const [state, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="username">Username</label>
        <input id="username" name="username" className="input" autoComplete="username" required />
      </div>
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button className="btn" disabled={pending}>Sign in</button>
      <p className="text-xs text-muted">Local development sign-in: username only.</p>
    </form>
  );
}

/**
 * Supabase mode, /signin: email + password (no email sent per sign-in), with an
 * email link as the fallback for forgotten or never-set passwords, and optional Google.
 * `invite` is carried to /welcome.
 */
export function EmailSignIn({ invite, next = "/", google }: { invite?: string; next?: string; google: boolean }) {
  const [state, action, pending] = useActionState(passwordAuth, {});
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="intent" value="signin" />
        {invite && <input type="hidden" name="invite" value={invite} />}
        <input type="hidden" name="next" value={next} />
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="input" autoComplete="email" required />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
        </div>
        {state.error && <p className="text-sm text-accent">{state.error}</p>}
        <button className="btn" disabled={pending}>Sign in</button>
      </form>
      {google && <GoogleButton invite={invite} next={next} />}
      <details className="text-sm">
        <summary className="cursor-pointer text-muted">Forgot your password, or never set one?</summary>
        <div className="mt-3"><MagicLinkForm invite={invite} next={next} /></div>
      </details>
    </div>
  );
}

/** Supabase mode, /signup: email + password twice; Supabase emails a confirmation link. */
export function EmailSignUp({ invite, next = "/", google }: { invite?: string; next?: string; google: boolean }) {
  const [state, action, pending] = useActionState(passwordAuth, {});
  if (state.sentTo)
    return (
      <p className="text-sm">
        Almost there: open the link we sent to <strong>{state.sentTo}</strong> to confirm your email. After that
        you&apos;ll pick a username. You can close this tab.
      </p>
    );
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="intent" value="signup" />
        {invite && <input type="hidden" name="invite" value={invite} />}
        <input type="hidden" name="next" value={next} />
        <div>
          <label className="label" htmlFor="signup_email">Email</label>
          <input id="signup_email" name="email" type="email" className="input" autoComplete="email" required />
        </div>
        <div>
          <label className="label" htmlFor="signup_password">Password</label>
          <input id="signup_password" name="password" type="password" className="input" autoComplete="new-password" minLength={8} required />
          <p className="mt-1 text-xs text-muted">At least 8 characters.</p>
        </div>
        <div>
          <label className="label" htmlFor="signup_password_again">Type it again</label>
          <input id="signup_password_again" name="password_again" type="password" className="input" autoComplete="new-password" minLength={8} required />
        </div>
        {state.error && <p className="text-sm text-accent">{state.error}</p>}
        <button className="btn" disabled={pending}>Create account</button>
      </form>
      {google && <GoogleButton invite={invite} next={next} />}
    </div>
  );
}

function GoogleButton({ invite, next }: { invite?: string; next: string }) {
  return (
    <form action={signInWithGoogle}>
      {invite && <input type="hidden" name="invite" value={invite} />}
      <input type="hidden" name="next" value={next} />
      <button className="btn-ghost w-full">Continue with Google</button>
    </form>
  );
}

function MagicLinkForm({ invite, next }: { invite?: string; next: string }) {
  const [state, action, pending] = useActionState(sendMagicLink, {});
  if (state.sentTo)
    return (
      <p>
        Check <strong>{state.sentTo}</strong> for a sign-in link. Once you&apos;re in, set a password on your Account page.
      </p>
    );
  return (
    <form action={action} className="flex flex-col gap-3">
      {invite && <input type="hidden" name="invite" value={invite} />}
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="link_email">Email</label>
        <input id="link_email" name="email" type="email" className="input" autoComplete="email" required />
      </div>
      {state.error && <p className="text-accent">{state.error}</p>}
      <button className="btn-ghost" disabled={pending}>Email me a sign-in link</button>
    </form>
  );
}

/** Account page: set or change the password. */
export function SetPasswordForm() {
  const [state, action, pending] = useActionState(setPassword, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <div>
        <label className="label" htmlFor="new_password">New password</label>
        <input id="new_password" name="password" type="password" className="input" autoComplete="new-password" minLength={8} required />
      </div>
      <div>
        <label className="label" htmlFor="new_password_again">Type it again</label>
        <input id="new_password_again" name="password_again" type="password" className="input" autoComplete="new-password" minLength={8} required />
      </div>
      {state.error && <p className="text-sm text-accent">{state.error}</p>}
      {state.ok && <p className="text-sm">Password saved. Next time, sign in with your email and this password.</p>}
      <button className="btn" disabled={pending}>Save password</button>
    </form>
  );
}

/** Dev mode sign-up: name + username in one step. */
export function JoinForm({ code = "" }: { code?: string }) {
  const [state, action, pending] = useActionState(joinWithInvite, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="code" value={code} />
      <ProfileFields />
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button className="btn" disabled={pending}>Create account</button>
    </form>
  );
}

/** Supabase mode, after first sign-in: pick a name and username (and an invite code if required). */
export function WelcomeForm({ code, askCode }: { code: string; askCode: boolean }) {
  const [state, action, pending] = useActionState(completeProfile, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      {askCode ? (
        <div>
          <label className="label" htmlFor="code">Invite code</label>
          <input id="code" name="code" className="input" defaultValue={code} required />
        </div>
      ) : (
        <input type="hidden" name="code" value={code} />
      )}
      <ProfileFields />
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button className="btn" disabled={pending}>Finish signing up</button>
    </form>
  );
}

function ProfileFields() {
  return (
    <>
      <div>
        <label className="label" htmlFor="new_display_name">Your name</label>
        <input id="new_display_name" name="display_name" className="input" required maxLength={60} />
      </div>
      <div>
        <label className="label" htmlFor="new_username">Pick a username</label>
        <input id="new_username" name="username" className="input" required pattern="[a-zA-Z0-9_]{3,24}" />
        <p className="mt-1 text-xs text-muted">3–24 letters, numbers or _. Shown on your recipes.</p>
      </div>
    </>
  );
}
