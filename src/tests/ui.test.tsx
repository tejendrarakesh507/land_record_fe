import { render, screen, within } from "@testing-library/react";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  EmptyState,
  Input,
  Progress,
  StatCard,
  StatusBadge,
  Table,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Td,
  Tr,
} from "@/components/ui";

test("StatusBadge shows humanized status", () => {
  render(<StatusBadge status="needs_review" />);
  expect(screen.getByText(/needs review/i)).toBeInTheDocument();
});

test("StatusBadge maps duplicate to the violet tone", () => {
  render(<StatusBadge status="duplicate" />);
  const badge = screen.getByText("Duplicate");
  expect(badge.className).toContain("bg-accent-soft");
  expect(badge.className).toContain("text-accent-soft-ink");
});

test("EmptyState renders title and action", () => {
  render(<EmptyState title="No records" hint="Upload one" action={<button>Upload</button>} />);
  expect(screen.getByText("No records")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Upload" })).toBeInTheDocument();
});

test("Button disables and shows spinner when loading", () => {
  render(<Button loading>Save</Button>);
  expect(screen.getByRole("button")).toBeDisabled();
  expect(screen.getByLabelText("Loading")).toBeInTheDocument();
});

test("Button applies variant and size classes", () => {
  render(<Button variant="danger" size="sm">Delete</Button>);
  const btn = screen.getByRole("button", { name: "Delete" });
  expect(btn.className).toContain("bg-bad");
  expect(btn.className).toContain("h-8");
});

test("Badge applies tone classes", () => {
  render(<Badge tone="emerald">Active</Badge>);
  expect(screen.getByText("Active").className).toContain("bg-ok-soft");
});

test("StatCard renders label, value and hint", () => {
  render(<StatCard label="Files uploaded" value={128} hint="last 7 days" />);
  expect(screen.getByText("Files uploaded")).toBeInTheDocument();
  expect(screen.getByText("128")).toBeInTheDocument();
  expect(screen.getByText("last 7 days")).toBeInTheDocument();
});

test("Input renders label and error text", () => {
  render(<Input label="Email" error="Required" />);
  expect(screen.getByLabelText("Email")).toBeInTheDocument();
  expect(screen.getByText("Required")).toBeInTheDocument();
});

test("Table renders head cells and Td cells", () => {
  render(
    <Table head={["File", "Status"]}>
      <Tr>
        <Td>a.pdf</Td>
        <Td>Validated</Td>
      </Tr>
    </Table>,
  );
  expect(screen.getByRole("columnheader", { name: "File" })).toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "Status" })).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "a.pdf" })).toBeInTheDocument();
});

test("Progress reflects value and label percent", () => {
  render(<Progress value={96.25} label="Extraction" />);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "96");
  expect(screen.getByText("96.3%")).toBeInTheDocument();
});

test("Tabs render triggers and active content", () => {
  render(
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="details">Details</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">Overview content</TabsContent>
      <TabsContent value="details">Details content</TabsContent>
    </Tabs>,
  );
  expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByText("Overview content")).toBeInTheDocument();
  expect(screen.queryByText("Details content")).not.toBeInTheDocument();
});

test("Dialog renders content when open", () => {
  render(
    <Dialog open>
      <DialogContent title="Confirm upload" description="This cannot be undone">
        <button>Confirm</button>
      </DialogContent>
    </Dialog>,
  );
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByText("Confirm upload")).toBeInTheDocument();
  expect(within(dialog).getByRole("button", { name: "Confirm" })).toBeInTheDocument();
});
