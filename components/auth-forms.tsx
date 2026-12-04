"use client";

import { useActionState } from "react";
import { completeProfile, joinWithInvite, sendMagicLink, signIn, signInWithGoogle } from "@/app/actions";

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

/** Supabase mode: magic link by email, optional Google. `invite` is carried to /welcome. */
export function EmailSignIn({ invite, next = "/", google }: { invite?: string; next?: string; google: boolean }) {
  const [state, action, pending] = useActionState(sendMagicLink, {});
  if (state.sentTo)
    return (
      <p className="text-sm">
        Check <strong>{state.sentTo}</strong> for a sign-in link. You can close this tab.
      </p>
    );
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-col gap-3">
        {invite && <input type="hidden" name="invite" value={invite} />}
        <input type="hidden" name="next" value={next} />
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="input" autoComplete="email" required />
        </div>
        {state.error && <p className="text-sm text-accent">{state.error}</p>}
        <button className="btn" disabled={pending}>Email me a sign-in link</button>
      </form>
      {google && (
        <form action={signInWithGoogle}>
          {invite && <input type="hidden" name="invite" value={invite} />}
          <input type="hidden" name="next" value={next} />
          <button className="btn-ghost w-full">Continue with Google</button>
        </form>
      )}
    </div>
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
