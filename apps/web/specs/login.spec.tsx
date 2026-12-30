import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "../src/app/login/page";
import { AppShell } from "../src/components/app-shell";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
  usePathname: () => "/dashboard",
}));

vi.mock("../src/components/organization-context", () => ({
  useOrganizationContext: () => ({
    organizations: [],
    selectedOrganization: null,
    selectOrganization: vi.fn(),
    isLoading: false,
  }),
}));

vi.mock("../src/lib/api", () => ({
  API_URL: "http://localhost:8000/api",
  api: { get: mocks.get, post: mocks.post },
  getApiErrorMessage: (
    error: { response?: { data?: { message?: string } } },
    fallback: string,
  ) => error.response?.data?.message || fallback,
}));

const user = {
  id: "user-1",
  fullName: "Nexus User",
  email: "user@example.test",
  profilePic: "",
};

function renderLogin(path = "/login") {
  window.history.replaceState({}, "", path);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <LoginPage />
      </QueryClientProvider>,
    ),
  };
}

function renderProtectedApp() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <AppShell><span>Protected content</span></AppShell>
      </QueryClientProvider>,
    ),
  };
}

async function enterCredentials() {
  await screen.findByRole("heading", { name: "Sign in to Nexus" });
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: user.email },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "correct-password" },
  });
}

describe("login session handling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    window.history.replaceState({}, "", "/");
  });

  it("updates the profile cache and redirects after a successful login", async () => {
    mocks.get.mockRejectedValue({
      response: { status: 401, data: { message: "Unauthorized" } },
    });
    let resolveLogin: (value: unknown) => void = () => undefined;
    mocks.post.mockReturnValue(
      new Promise((resolve) => {
        resolveLogin = resolve;
      }),
    );
    const { queryClient } = renderLogin("/login?returnTo=%2Fprojects");
    await enterCredentials();

    const submit = screen.getByRole("button", { name: "Sign in" });
    fireEvent.click(submit);
    await waitFor(() => expect((submit as HTMLButtonElement).disabled).toBe(true));
    fireEvent.click(submit);
    expect(mocks.post).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveLogin({
        data: { success: true, message: "Login successful", data: user },
      });
    });

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/projects"));
    expect(queryClient.getQueryData(["profile"])).toEqual(user);
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("stays on the login page and shows the backend error for invalid credentials", async () => {
    mocks.get.mockRejectedValue({
      response: { status: 401, data: { message: "Unauthorized" } },
    });
    mocks.post.mockRejectedValue({
      response: { status: 409, data: { message: "Please check your credentials." } },
    });
    renderLogin();
    await enterCredentials();

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Please check your credentials.",
    );
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("redirects an already authenticated user away from the login page", async () => {
    mocks.get.mockResolvedValue({
      data: { success: true, message: "User found", data: user },
    });
    renderLogin("/login?returnTo=%2Ftasks");

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/tasks"));
  });

  it("does not use a login route as its own post-login destination", async () => {
    mocks.get.mockResolvedValue({
      data: { success: true, message: "User found", data: user },
    });
    renderLogin("/login?returnTo=%2Flogin");

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/dashboard"));
  });

  it("keeps protected content hidden when the cookie-backed profile check fails", async () => {
    mocks.get.mockRejectedValue({
      response: { status: 401, data: { message: "Unauthorized" } },
    });
    renderProtectedApp();

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByText("Protected content")).toBeNull();
  });

  it("restores an authenticated session from the current-user endpoint on a fresh app load", async () => {
    mocks.get.mockResolvedValue({
      data: { success: true, message: "User found", data: user },
    });
    renderProtectedApp();

    expect(await screen.findByText("Protected content")).toBeTruthy();
    expect(mocks.get).toHaveBeenCalledWith("/auth/getProfile");
  });

  it("clears the client session and routes to login after logout", async () => {
    mocks.get.mockResolvedValue({
      data: { success: true, message: "User found", data: user },
    });
    mocks.post.mockResolvedValue({ data: { success: true, message: "Logged out" } });
    const { queryClient } = renderProtectedApp();
    let profileAtRedirect: unknown = user;
    mocks.replace.mockImplementation((path: string) => {
      if (path === "/login") profileAtRedirect = queryClient.getQueryData(["profile"]);
    });
    fireEvent.click(await screen.findByLabelText("Logout"));

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
    expect(mocks.post).toHaveBeenCalledWith("/auth/logout");
    expect(profileAtRedirect).toBeUndefined();
  });
});
