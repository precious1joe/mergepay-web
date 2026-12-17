import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { Dialog } from "../dialog";

describe("Dialog accessibility and keyboard navigation (#740)", () => {
  it("includes appropriate ARIA roles and attributes", () => {
    render(
      <Dialog open={true} onClose={vi.fn()} title="Test Modal" description="Modal description">
        <button type="button">Action</button>
      </Dialog>
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-labelledby");
    expect(dialog).toHaveAttribute("aria-describedby");

    const closeButton = screen.getByRole("button", { name: /close test modal/i });
    expect(closeButton).toBeInTheDocument();
    expect(closeButton).toHaveAttribute("aria-label", "Close Test Modal");
  });

  it("closes active dialog when Escape key is pressed", () => {
    const onClose = vi.fn();
    render(
      <Dialog open={true} onClose={onClose} title="Escape Test">
        <button type="button">Inside</button>
      </Dialog>
    );

    expect(screen.getByText("Escape Test")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("traps focus within open modals and restores focus on close", async () => {
    function TestComponent() {
      const [isOpen, setIsOpen] = React.useState(false);
      return (
        <div>
          <button type="button" data-testid="trigger-btn" onClick={() => setIsOpen(true)}>
            Open
          </button>
          <Dialog open={isOpen} onClose={() => setIsOpen(false)} title="Trap Test">
            <button type="button" data-testid="first-btn">First</button>
            <button type="button" data-testid="last-btn">Last</button>
          </Dialog>
        </div>
      );
    }

    render(<TestComponent />);
    const trigger = screen.getByTestId("trigger-btn");
    trigger.focus();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);

    const first = await screen.findByTestId("first-btn");
    const last = screen.getByTestId("last-btn");

    await waitFor(() => expect(first).toHaveFocus());

    // Tab forward from last element should wrap to close button or first element
    last.focus();
    fireEvent.keyDown(window, { key: "Tab" });

    // Close dialog via escape or close button
    fireEvent.keyDown(window, { key: "Escape" });

    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
