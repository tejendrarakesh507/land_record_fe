import { useState } from "react";
import type { ComponentProps } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { Check, Eye, EyeOff, MoreVertical, ShieldCheck, UserPlus, Users } from "lucide-react";
import {
  createUser,
  listUsers,
  updateUser,
  type AdminUser,
  type Role,
  type UpdateUserBody,
} from "@/api/users";
import { useAuth } from "@/auth/AuthContext";
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogContent,
  EmptyState,
  Input,
  Select,
  Skeleton,
  Table,
  Td,
  Tr,
} from "@/components/ui";
import { formatDateTime, humanize } from "@/lib";
import { usePageTitle } from "@/hooks/usePageTitle";

const HEAD = ["Name", "Email", "Role", "Status", "Last login", "Actions"];

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: "operator", label: "Operator" },
  { value: "reviewer", label: "Reviewer" },
  { value: "admin", label: "Admin" },
];

const ROLE_TONES: Record<Role, "violet" | "sky" | "slate"> = {
  admin: "violet",
  reviewer: "sky",
  operator: "slate",
};

const MENU_CONTENT =
  "z-50 min-w-40 rounded-lg bg-surface p-1 shadow-pop ring-1 ring-line";
const MENU_ITEM =
  "flex cursor-pointer select-none items-center justify-between gap-3 rounded-md px-3 py-2 text-sm text-ink-2 outline-none data-highlighted:bg-surface-2 data-disabled:cursor-not-allowed data-disabled:text-ink-3";

/** Backend 400s carry a human-readable `detail`; 422s (pydantic) fall back to generic. */
function serverError(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = (error.response?.data as { detail?: unknown } | undefined)?.detail;
    if (typeof detail === "string" && detail.length > 0) return detail;
  }
  return "Something went wrong. Please try again.";
}

/** Password input with a show/hide toggle. */
function PasswordField({ label, error, ...props }: ComponentProps<typeof Input>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input label={label} error={error} type={show ? "text" : "password"} {...props} />
      <button
        type="button"
        aria-label={show ? "Hide password" : "Show password"}
        onClick={() => setShow((s) => !s)}
        className="absolute right-2 top-[30px] rounded p-1 text-ink-3 transition hover:text-ink-2 focus-visible:outline-2 focus-visible:outline-accent"
      >
        {show ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
      </button>
    </div>
  );
}

const createSchema = z.object({
  email: z.email("Enter a valid email address"),
  full_name: z.string().min(1, "Full name is required"),
  role: z.enum(["admin", "reviewer", "operator"]),
  password: z.string().min(10, "Password must be at least 10 characters"),
});

type CreateValues = z.infer<typeof createSchema>;

function CreateUserDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { email: "", full_name: "", role: "operator", password: "" },
  });

  async function onSubmit(values: CreateValues) {
    setServerMessage(null);
    try {
      const user = await createUser(values);
      toast.success(`${user.email} can now sign in`);
      void qc.invalidateQueries({ queryKey: ["users"] });
      reset();
      onClose();
    } catch (error) {
      setServerMessage(serverError(error));
    }
  }

  function close() {
    reset(); // cancelled input must not leak into the next open
    setServerMessage(null);
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent
        title="New user"
        description="They sign in with this email and password."
      >
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Input
            label="Email"
            type="email"
            autoComplete="off"
            placeholder="name@department.gov.in"
            error={errors.email?.message}
            {...register("email")}
          />
          <Input
            label="Full name"
            autoComplete="off"
            error={errors.full_name?.message}
            {...register("full_name")}
          />
          <Select
            label="Role"
            options={ROLE_OPTIONS}
            error={errors.role?.message}
            {...register("role")}
          />
          <PasswordField
            label="Password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register("password")}
          />
          {serverMessage ? <p className="text-sm text-bad" role="alert">{serverMessage}</p> : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" loading={isSubmitting}>Create</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResetPasswordDialog({ user, onClose }: { user: AdminUser | null; onClose: () => void }) {
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<{ password: string }>({
    resolver: zodResolver(z.object({ password: z.string().min(10, "Password must be at least 10 characters") })),
    defaultValues: { password: "" },
  });

  async function onSubmit({ password }: { password: string }) {
    if (user == null) return;
    setServerMessage(null);
    try {
      await updateUser(user.id, { password });
      toast.success(`Password reset for ${user.email}`);
      reset();
      close();
    } catch (error) {
      setServerMessage(serverError(error));
    }
  }

  function close() {
    reset(); // cancelled input must not leak into the next target's dialog
    setServerMessage(null);
    onClose();
  }

  return (
    <Dialog open={user != null} onOpenChange={(o) => !o && close()}>
      <DialogContent title="Reset password" description={`Sets a new password for ${user?.email ?? ""}.`}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <PasswordField
            label="New password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register("password")}
          />
          {serverMessage ? <p className="text-sm text-bad" role="alert">{serverMessage}</p> : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" loading={isSubmitting}>Reset password</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RowActions({
  user,
  isSelf,
  onResetPassword,
}: {
  user: AdminUser;
  isSelf: boolean;
  onResetPassword: () => void;
}) {
  const qc = useQueryClient();
  const patch = useMutation({
    mutationFn: (body: UpdateUserBody) => updateUser(user.id, body),
    onSuccess: (_data, body) => {
      toast.success(
        body.role != null
          ? `${user.email} is now ${humanize(body.role)}`
          : `${user.email} ${body.is_active ? "reactivated" : "deactivated"}`,
      );
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (error) => toast.error(serverError(error)),
  });

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="ghost" size="sm" className="px-2" aria-label={`Actions for ${user.email}`}>
          <MoreVertical className="size-4" aria-hidden="true" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className={MENU_CONTENT}>
          <DropdownMenu.Sub>
            <DropdownMenu.SubTrigger
              disabled={isSelf}
              className={`${MENU_ITEM} data-state=open:bg-surface-2`}
            >
              Change role
            </DropdownMenu.SubTrigger>
            <DropdownMenu.Portal>
              <DropdownMenu.SubContent sideOffset={4} className={MENU_CONTENT}>
                {ROLE_OPTIONS.map((option) => (
                  <DropdownMenu.Item
                    key={option.value}
                    disabled={isSelf || option.value === user.role}
                    onSelect={() => patch.mutate({ role: option.value })}
                    className={MENU_ITEM}
                  >
                    {option.label}
                    {user.role === option.value ? (
                      <Check className="size-4 text-accent" aria-hidden="true" />
                    ) : null}
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.SubContent>
            </DropdownMenu.Portal>
          </DropdownMenu.Sub>
          <DropdownMenu.Item onSelect={onResetPassword} className={MENU_ITEM}>
            Reset password
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item
            disabled={isSelf}
            onSelect={() => patch.mutate({ is_active: !user.is_active })}
            className={MENU_ITEM}
          >
            {user.is_active ? "Deactivate" : "Reactivate"}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function AdminPage() {
  const { user: me } = useAuth();
  const [createOpen, setCreateOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<AdminUser | null>(null);
  usePageTitle("Admin");

  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ["users"],
    queryFn: listUsers,
  });

  const users = data ?? [];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-ink">Users</h1>
        <Button onClick={() => setCreateOpen(true)}>
          <UserPlus className="size-4" aria-hidden="true" />
          New user
        </Button>
      </div>

      {isLoading ? (
        <Card bodyClassName="p-0">
          <div className="grid gap-3 p-5">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-10 rounded-lg" />
            ))}
          </div>
        </Card>
      ) : error != null || data == null ? (
        <Card>
          <EmptyState
            icon={ShieldCheck}
            title="Couldn't load users"
            hint="Check your connection and try again."
            action={<Button onClick={() => void refetch()}>Retry</Button>}
          />
        </Card>
      ) : users.length === 0 ? (
        <Card>
          <EmptyState
            icon={Users}
            title="No users yet"
            hint="Use “New user” to create the first account."
          />
        </Card>
      ) : (
        <Card bodyClassName="p-0">
          <Table head={HEAD}>
            {users.map((u) => {
              const isSelf = u.id === me?.id;
              return (
                <Tr key={u.id}>
                  <Td className="font-medium text-ink">
                    {u.full_name}{" "}
                    {isSelf ? (
                      <span className="text-xs font-medium text-ink-2">(you)</span>
                    ) : null}
                  </Td>
                  <Td>{u.email}</Td>
                  <Td>
                    <Badge tone={ROLE_TONES[u.role]}>{humanize(u.role)}</Badge>
                  </Td>
                  <Td>
                    <Badge tone={u.is_active ? "emerald" : "rose"}>
                      {u.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-2">
                    {formatDateTime(u.last_login_at)}
                  </Td>
                  <Td className="text-right">
                    <RowActions
                      user={u}
                      isSelf={isSelf}
                      onResetPassword={() => setResetTarget(u)}
                    />
                  </Td>
                </Tr>
              );
            })}
          </Table>
        </Card>
      )}

      <CreateUserDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      <ResetPasswordDialog user={resetTarget} onClose={() => setResetTarget(null)} />
    </div>
  );
}
