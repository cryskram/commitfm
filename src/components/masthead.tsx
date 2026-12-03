import { signIn } from "@/auth";

export function SignInButton({ redirectTo, className, label }: { redirectTo: string; className?: string; label: string }) {
  return (
    <form
      action={async () => {
        "use server";
        await signIn("github", { redirectTo });
      }}
    >
      <button className={className}>{label}</button>
    </form>
  );
}
