import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { HeroCover } from "./HeroCover";

it("introduces the portfolio and autoplays the featured film inside the handheld", () => {
  render(<HeroCover onBrowseWorks={() => {}} />);

  expect(screen.getByRole("heading", { name: "高振翔", level: 1 })).toBeVisible();
  expect(screen.getByText("AIGC CREATOR")).toBeVisible();
  const film = screen.getByTestId<HTMLVideoElement>("hero-film");
  expect(film).toHaveAttribute("poster", "/gallery/videos/cold-blue.webp");
  expect(film).toHaveAttribute("src", "/gallery/videos/cold-blue.mp4");
  expect(film).toHaveAttribute("autoplay");
  expect(film).toHaveAttribute("loop");
  expect(film).toHaveAttribute("playsinline");
  expect(film.muted).toBe(true);
  expect(screen.queryByRole("button", { name: "播放代表作" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Scroll to explore" })).toBeVisible();
});
