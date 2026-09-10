import { useNavigate } from "react-router-dom";
import { Compass } from "lucide-react";
import { Button, EmptyState } from "@/components/ui";
import { usePageTitle } from "@/hooks/usePageTitle";

export function NotFoundPage() {
  const navigate = useNavigate();
  usePageTitle("Page not found");
  return (
    <EmptyState
      icon={Compass}
      title="404 — Page not found"
      hint="The page you're looking for doesn't exist."
      action={<Button onClick={() => navigate("/")}>Back to dashboard</Button>}
    />
  );
}
