import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { Landmark } from "lucide-react";
import { Button, Card, Input } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/auth/AuthContext";
import { usePageTitle } from "@/hooks/usePageTitle";

const loginSchema = z.object({
  email: z.string().min(1, "Email is required"),
  password: z.string().min(1, "Password is required"),
});

type LoginValues = z.infer<typeof loginSchema>;

const DEFAULT_LOCK_SECONDS = 60;

/** Retry-After header (seconds); falls back to 60 when absent or unparseable. */
function retryAfterSeconds(raw: unknown): number {
  const parsed =
    typeof raw === "number" ? raw
    : typeof raw === "string" ? Number.parseInt(raw, 10)
    : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_LOCK_SECONDS;
}

function serverErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = (error.response?.data as { detail?: unknown } | undefined)?.detail;
    if (typeof detail === "string" && detail.length > 0) return detail;
  }
  return "Unable to sign in. Check your credentials and try again.";
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  usePageTitle("Sign in");
  const [serverError, setServerError] = useState<string | null>(null);
  const [lockSeconds, setLockSeconds] = useState<number | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const locked = lockSeconds != null && lockSeconds > 0;

  // Lockout countdown: tick once per second until it reaches zero.
  useEffect(() => {
    if (!locked) return;
    const id = window.setInterval(() => {
      setLockSeconds((s) => (s != null && s > 1 ? s - 1 : null));
    }, 1000);
    return () => window.clearInterval(id);
  }, [locked]);

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    try {
      await login(values.email, values.password);
      navigate("/", { replace: true });
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 423) {
        setLockSeconds(retryAfterSeconds(error.response.headers["retry-after"]));
        setServerError("Too many failed attempts. Account is temporarily locked.");
      } else {
        setServerError(serverErrorMessage(error));
      }
    }
  }

  return (
    <div className="grid min-h-svh place-items-center bg-bg px-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <Card className="w-full max-w-sm shadow-pop" bodyClassName="p-8">
        <div className="mb-7 flex flex-col items-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-accent text-accent-fg">
            <Landmark className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display text-xl font-semibold text-ink">
              LandVault
            </h1>
            <p className="mt-1 text-sm text-ink-2">Sign in to the land records console</p>
          </div>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register("email")}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register("password")}
          />
          {serverError ? <p className="text-sm text-bad">{serverError}</p> : null}
          {locked ? (
            <p className="text-sm font-medium text-bad" role="status">
              Try again in {lockSeconds}s
            </p>
          ) : null}
          <Button type="submit" className="w-full" loading={isSubmitting} disabled={locked}>
            Sign in
          </Button>
        </form>
      </Card>
    </div>
  );
}
