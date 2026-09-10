import { render, screen } from "@testing-library/react";

test("test rig works", () => {
  render(<button>hello</button>);
  expect(screen.getByRole("button")).toHaveTextContent("hello");
});
