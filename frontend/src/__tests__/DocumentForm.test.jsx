import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import DocumentForm from "../components/DocumentForm.jsx";

describe("DocumentForm", () => {
  it("renders empty form for a new document", () => {
    render(<DocumentForm onSave={() => {}} onClose={() => {}} />);
    expect(screen.getByText("Add a document")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("");
  });

  it("pre-fills fields when editing", () => {
    const initial = {
      name: "My passport",
      category: "Passport",
      number: "X123",
      expiryDate: "2030-01-01T00:00:00Z",
      notes: "renew early",
    };
    render(<DocumentForm initial={initial} onSave={() => {}} onClose={() => {}} />);
    expect(screen.getByText("Edit document")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("My passport");
  });

  it("shows an error when name is empty", async () => {
    const onSave = vi.fn();
    render(<DocumentForm onSave={onSave} onClose={() => {}} />);
    fireEvent.click(screen.getByText("Save"));
    await waitFor(() =>
      expect(screen.getByText(/give the document a name/i)).toBeInTheDocument()
    );
    expect(onSave).not.toHaveBeenCalled();
  });

  it("calls onSave with form data when valid", async () => {
    const onSave = vi.fn().mockResolvedValue();
    render(<DocumentForm onSave={onSave} onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Passport" } });
    fireEvent.change(screen.getByLabelText("Expiry date"), { target: { value: "2030-05-01" } });
    fireEvent.click(screen.getByText("Save"));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const payload = onSave.mock.calls[0][0];
    expect(payload.name).toBe("Passport");
    expect(payload.category).toBe("Passport");
  });

  it("calls onClose when cancel is clicked", () => {
    const onClose = vi.fn();
    render(<DocumentForm onSave={() => {}} onClose={onClose} />);
    fireEvent.click(screen.getByText("Cancel"));
    expect(onClose).toHaveBeenCalled();
  });
});
