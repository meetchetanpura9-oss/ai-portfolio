/**
 * Admin access lockdown: private path, sign-in steps (2FA, device enrollment) and the
 * device key. The API module is mocked; nothing leaves the test process.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const toast = vi.fn();
vi.mock("../../../hooks/useToast", () => ({ useToast: () => ({ toast }) }));
vi.mock("../../../lib/api", () => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  apiErrorMessage: (err, fallback) => err?.response?.data?.detail || fallback,
}));

import { api } from "../../../lib/api";
import { ADMIN_PATH, isAdminPath } from "../../../lib/adminSession";
import AdminLogin from "../AdminLogin";
import { ThemeProvider } from "../../../context/ThemeContext";

const stepError = (status, step, detail) => Object.assign(new Error(detail), { response: { status, data: { detail, step } } });
const SESSION = { access_token: "jwt", user_name: "Meet", user_email: "me@example.com" };

async function fillCredentials(user) {
  await user.type(screen.getByLabelText("Administrator email"), "me@example.com");
  await user.type(screen.getByLabelText("Password"), "correct-horse");
}

beforeEach(() => {
  toast.mockClear();
  api.post.mockReset();
});

describe("private admin path", () => {
  it("defaults to /admin in development and no longer treats /login as admin", () => {
    expect(ADMIN_PATH).toBe("/admin");
    expect(isAdminPath("/admin")).toBe(true);
    expect(isAdminPath("/admin/")).toBe(true);
    expect(isAdminPath("/login")).toBe(false);
    expect(isAdminPath("/")).toBe(false);
  });

  it("marks the sign-in page noindex", () => {
    const { unmount } = render(<ThemeProvider><AdminLogin /></ThemeProvider>);
    expect(document.head.querySelector('meta[name="robots"]')?.content).toBe("noindex, nofollow");
    unmount();
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });
});

describe("sign-in steps", () => {
  it("signs in directly when no extra step is needed and stores the session", async () => {
    const user = userEvent.setup();
    api.post.mockResolvedValueOnce({ data: SESSION });
    render(<ThemeProvider><AdminLogin /></ThemeProvider>);
    await fillCredentials(user);
    await user.click(screen.getByRole("button", { name: "Sign In to Console" }));

    await waitFor(() => expect(localStorage.getItem("adminToken")).toBe("jwt"));
    expect(api.post).toHaveBeenCalledWith("/auth/login", { email: "me@example.com", password: "correct-horse", totp_code: undefined });
  });

  it("asks for the authenticator code when the server requires it", async () => {
    const user = userEvent.setup();
    api.post
      .mockRejectedValueOnce(stepError(401, "totp", "Enter the 6-digit code from your authenticator app."))
      .mockResolvedValueOnce({ data: SESSION });
    render(<ThemeProvider><AdminLogin /></ThemeProvider>);
    await fillCredentials(user);
    await user.click(screen.getByRole("button", { name: "Sign In to Console" }));

    const codeInput = await screen.findByLabelText("Authenticator code");
    expect(screen.getByRole("status")).toHaveTextContent("Enter the 6-digit code");
    await user.type(codeInput, "12a3456");
    await user.click(screen.getByRole("button", { name: "Verify & sign in" }));

    await waitFor(() => expect(localStorage.getItem("adminToken")).toBe("jwt"));
    expect(api.post).toHaveBeenLastCalledWith("/auth/login", expect.objectContaining({ totp_code: "123456" }));
  });

  it("enrolls an untrusted device, then asks for 2FA once, and keeps the device key", async () => {
    const user = userEvent.setup();
    api.post
      .mockRejectedValueOnce(stepError(403, "enroll", "This device is not trusted yet."))
      .mockRejectedValueOnce(stepError(401, "totp", "Enter the 6-digit code from your authenticator app."))
      .mockResolvedValueOnce({ data: { ...SESSION, device_key: "device-secret" } });
    render(<ThemeProvider><AdminLogin /></ThemeProvider>);
    await fillCredentials(user);
    await user.click(screen.getByRole("button", { name: "Sign In to Console" }));

    await user.type(await screen.findByLabelText("Enrollment code"), "one-time-code");
    await user.clear(screen.getByLabelText("Device name"));
    await user.type(screen.getByLabelText("Device name"), "My laptop");
    await user.click(screen.getByRole("button", { name: "Trust this device & sign in" }));

    await user.type(await screen.findByLabelText("Authenticator code"), "654321");
    await user.click(screen.getByRole("button", { name: "Trust this device & sign in" }));

    await waitFor(() => expect(localStorage.getItem("adminDeviceKey")).toBe("device-secret"));
    expect(localStorage.getItem("adminToken")).toBe("jwt");
    expect(api.post).toHaveBeenLastCalledWith("/auth/devices/enroll", {
      email: "me@example.com",
      password: "correct-horse",
      totp_code: "654321",
      enrollment_code: "one-time-code",
      device_name: "My laptop",
    });
  });

  it("shows a wrong password as an error and stays on the first step", async () => {
    const user = userEvent.setup();
    api.post.mockRejectedValueOnce(stepError(401, undefined, "Invalid email or password"));
    render(<ThemeProvider><AdminLogin /></ThemeProvider>);
    await fillCredentials(user);
    await user.click(screen.getByRole("button", { name: "Sign In to Console" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
    expect(screen.queryByLabelText("Authenticator code")).toBeNull();
    expect(screen.queryByLabelText("Enrollment code")).toBeNull();
    expect(localStorage.getItem("adminToken")).toBeNull();
  });
});
