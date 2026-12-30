import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import AppearanceSettingsPage from "../src/app/(dashboard)/settings/appearance/page";
import { Providers } from "../src/components/providers";

describe("appearance settings", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it("switches between light and dark theme and persists the selection", async () => {
    render(<Providers><AppearanceSettingsPage /></Providers>);
    const light = screen.getByRole("button", { name: /Light/ });
    fireEvent.click(light);
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe("light"));
    expect(window.localStorage.getItem("nexus:theme")).toBe("light");
    fireEvent.click(screen.getByRole("button", { name: /Dark/ }));
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe("dark"));
  });
});
