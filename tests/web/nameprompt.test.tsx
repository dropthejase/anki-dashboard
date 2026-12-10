import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ me: null as null | { user: { id: string; display_name: string } }, refresh: vi.fn(async () => {}) }));
const patch = vi.hoisted(() => vi.fn(async () => ({ ok: true })));

vi.mock("../../web/src/App", () => ({ useSession: () => session }));
vi.mock("../../web/src/api", async (orig) => ({ ...(await orig<typeof import("../../web/src/api")>()), api: patch }));

import { isDefaultName, NamePrompt } from "../../web/src/components/NamePrompt";

const signedInAs = (name: string) => {
  session.me = { user: { id: "u", display_name: name } };
};

beforeEach(() => {
  localStorage.clear();
  patch.mockClear();
  session.refresh.mockClear();
});

describe("isDefaultName", () => {
  it("matches Anki's default profile names only", () => {
    for (const n of ["User 1", "User 2", "User 12"]) expect(isDefaultName(n)).toBe(true);
    for (const n of ["User", "user 1", "User 1 ", "Users 1", "Alice", "User 1a", "My User 1"]) expect(isDefaultName(n)).toBe(false);
  });
});

describe("NamePrompt", () => {
  it("is not shown for a name someone chose", () => {
    signedInAs("Alice");
    render(<NamePrompt />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("is not shown to someone who is signed out", () => {
    session.me = null;
    render(<NamePrompt />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("asks anyone on a default name, starting with that name filled in", () => {
    signedInAs("User 1");
    render(<NamePrompt />);
    expect(screen.getByRole("dialog", { name: "Choose a name your friends will recognise" })).toBeInTheDocument();
    expect(screen.getByLabelText("Your name")).toHaveValue("User 1");
  });

  it("saves the new name and refreshes the session", async () => {
    signedInAs("User 1");
    render(<NamePrompt />);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Jess" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patch).toHaveBeenCalledWith("PATCH", "/api/me", { display_name: "Jess" }));
    await waitFor(() => expect(session.refresh).toHaveBeenCalled());
  });

  it("closes with Not now and stays closed in this browser", () => {
    signedInAs("User 3");
    const first = render(<NamePrompt />);
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(localStorage.getItem("name-prompt-dismissed")).toBe("1");
    first.unmount();
    render(<NamePrompt />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("also closes with the close button", () => {
    signedInAs("User 1");
    render(<NamePrompt />);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
