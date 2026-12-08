import { expect, test, type Page } from "@playwright/test";

async function enterGallery(page: Page) {
  const experience = page.getByTestId("portfolio-experience");
  await expect
    .poll(() => experience.evaluate((stage) => stage.style.getPropertyValue("--hero-progress")))
    .not.toBe("");
  const height = page.viewportSize()?.height ?? 900;
  await page.mouse.wheel(0, height / 0.92 + 2);
  await expect(experience).toHaveAttribute("data-phase", "gallery");
}

test("cover opens into the gallery and reverses back to the identity", async ({ page }) => {
  const browserErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      browserErrors.push(`${message.text()} ${message.location().url}`.trim());
    }
  });
  page.on("response", (response) => {
    if (response.status() >= 400) browserErrors.push(`${response.status()} ${response.url()}`);
  });
  page.on("pageerror", (error) => browserErrors.push(error.message));
  await page.goto("/");

  const experience = page.getByTestId("portfolio-experience");
  await expect(experience).toHaveAttribute("data-phase", "hero");
  await expect(page.getByTestId("hero-film")).toBeVisible();
  await expect(page.getByRole("heading", { name: "高振翔", level: 1 })).toBeAttached();
  await expect(page.getByText("AIGC CREATOR").first()).toBeAttached();
  await expect(page.getByText("SCROLL TO EXPLORE")).toBeAttached();

  await enterGallery(page);
  await expect(page.getByRole("heading", { name: "Selected Works" })).toBeVisible();

  const height = page.viewportSize()?.height ?? 900;
  await page.mouse.wheel(0, -(height / 0.92 + 2));
  await expect(experience).toHaveAttribute("data-phase", "hero");
  await expect(page.getByTestId("hero-film")).toBeVisible();
  expect(browserErrors).toEqual([]);
});

test("the handheld starts the featured film without input on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 730 });
  await page.goto("/");
  const film = page.getByTestId("hero-film");
  const identity = page.getByRole("heading", { name: "高振翔", level: 1 });
  await expect(identity).toBeInViewport({ ratio: 1 });
  await expect(film).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "播放代表作" })).toHaveCount(0);
  await expect
    .poll(() => film.evaluate((video) => (video as HTMLVideoElement).currentTime), { timeout: 10000 })
    .toBeGreaterThan(0);
  await expect(film).toHaveJSProperty("muted", true);
  await expect(film).toHaveJSProperty("loop", true);
  await page.getByRole("button", { name: "Scroll to explore" }).click();
  await expect(page.getByTestId("portfolio-experience")).toHaveAttribute("data-phase", "gallery");
});

test("moving the cursor around the cover rotates the handheld without translating it", async ({ page }) => {
  await page.goto("/");
  const handheld = page.locator(".hero-handheld");
  await expect(handheld).toBeVisible();
  const orientation = () => handheld.evaluate((element) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    return { yaw: matrix.m13, horizontalShift: matrix.m41, verticalShift: matrix.m42 };
  });

  const viewportWidth = page.viewportSize()!.width;
  await page.mouse.move(Math.round(viewportWidth * 0.09), 320);
  await expect.poll(async () => (await orientation()).yaw).toBeGreaterThan(0.3);
  await page.mouse.move(Math.round(viewportWidth * 0.91), 320);
  await expect.poll(async () => (await orientation()).yaw).toBeLessThan(-0.12);
  expect(await orientation()).toMatchObject({ horizontalShift: 0, verticalShift: 0 });
});

test("the A and B handheld controls toggle music and eject the film independently", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 730 });
  await page.goto("/");
  const film = page.getByTestId("hero-film");
  const music = page.getByTestId("hero-music");
  const cartridge = page.getByTestId("hero-cartridge");
  const a = page.getByRole("button", { name: "A：音乐" });
  const b = page.getByRole("button", { name: "B：卡带" });

  await expect(a).toHaveAttribute("aria-pressed", "false");
  await expect(b).toHaveAttribute("aria-pressed", "false");
  await expect(cartridge).not.toBeVisible();
  await expect.poll(() => film.evaluate((el) => (el as HTMLVideoElement).currentTime)).toBeGreaterThan(0.25);

  await a.click();
  await expect(a).toHaveAttribute("aria-pressed", "true");
  await expect(music).toHaveJSProperty("paused", false);
  await expect(b).toHaveAttribute("aria-pressed", "false");
  await expect(film).toHaveJSProperty("paused", false);

  await b.click();
  await expect(b).toHaveAttribute("aria-pressed", "true");
  await expect(cartridge).toBeVisible();
  await expect(film).toHaveCount(0);
  await expect(music).toHaveJSProperty("paused", false);
  await expect(a).toHaveAttribute("aria-pressed", "true");

  await b.click();
  await expect(b).toHaveAttribute("aria-pressed", "false");
  await expect(cartridge).not.toBeVisible();
  await expect(film).toBeVisible();
  await expect(film).toHaveJSProperty("paused", false);
  expect(await film.evaluate((el) => (el as HTMLVideoElement).currentTime)).toBeLessThan(1.2);
  await expect.poll(() => film.evaluate((el) => {
    const video = el as HTMLVideoElement;
    return video.currentTime > 0.25 && video.getVideoPlaybackQuality().totalVideoFrames > 0;
  })).toBe(true);
  await expect(music).toHaveJSProperty("paused", false);

  await a.click();
  await expect(a).toHaveAttribute("aria-pressed", "false");
  await expect(music).toHaveJSProperty("paused", true);
  await expect(film).toHaveJSProperty("paused", false);
});

test("gallery renders and responds to wheel and pointer drag", async ({ page }) => {
  await page.goto("/");

  await enterGallery(page);

  await expect(page.getByRole("heading", { name: "Selected Works" })).toBeVisible();
  await expect(page.getByTestId("project-card")).toHaveCount(24);

  const stage = page.getByTestId("gallery-stage");
  await expect(stage).toHaveClass(/webgl-ready/);

  const before = await stage.evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--gallery-y"),
  );

  await page.mouse.wheel(0, 700);
  await page.waitForTimeout(300);

  const afterWheel = await stage.evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--gallery-y"),
  );
  expect(afterWheel).not.toBe(before);

  await page.mouse.move(600, 700);
  await page.mouse.move(760, 650, { steps: 3 });
  await expect(stage).toHaveAttribute("data-pointer-active", "true");
  const pointerStrength = await stage.evaluate((element) =>
    Number(getComputedStyle(element).getPropertyValue("--pointer-strength")),
  );
  expect(pointerStrength).toBeGreaterThan(0);
  await page.waitForTimeout(500);
  await expect(stage).toHaveAttribute("data-pointer-active", "false");
  await page.mouse.down();
  await expect(stage).toHaveAttribute("data-dragging", "true");
  await page.mouse.move(760, 280, { steps: 8 });
  await page.mouse.up();
  await expect(stage).toHaveAttribute("data-dragging", "false");

  const afterDrag = await stage.evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--gallery-y"),
  );
  expect(afterDrag).not.toBe(afterWheel);
});

test("gallery starts at the captured desktop composition", async ({ page }) => {
  await page.goto("/");

  await enterGallery(page);

  const heading = page.getByRole("heading", { name: "Selected Works" });
  const firstCard = page.getByTestId("project-card").first();
  const headingBox = await heading.boundingBox();
  const cardBox = await firstCard.boundingBox();

  expect(headingBox?.y).toBeGreaterThanOrEqual(75);
  expect(headingBox?.y).toBeLessThanOrEqual(110);
  expect(cardBox?.y).toBeGreaterThanOrEqual(250);
  expect(cardBox?.y).toBeLessThanOrEqual(295);
});

test("receding cards remain rendered beneath the protected title area", async ({ page }) => {
  await page.goto("/");

  await enterGallery(page);

  await expect(page.getByTestId("gallery-metadata-mask")).toHaveCount(0);
  const veil = page.getByTestId("gallery-top-veil");
  await expect(veil).toBeVisible();
  const veilStyle = await veil.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      backgroundImage: style.backgroundImage,
      height: element.getBoundingClientRect().height,
      zIndex: Number(style.zIndex),
    };
  });

  expect(veilStyle.backgroundImage).toContain("radial-gradient");
  expect(veilStyle.height).toBeGreaterThanOrEqual(180);
  expect(veilStyle.height).toBeLessThanOrEqual(240);
  expect(veilStyle.zIndex).toBeGreaterThan(1);
});

test("contact finale follows the projects and returns to the gallery", async ({ page }) => {
  await page.goto("/");

  await enterGallery(page);

  const finale = page.getByTestId("contact-finale");
  await expect(page.getByTestId("gallery-stage")).toHaveClass(/webgl-ready/);
  await expect(finale).not.toBeInViewport();

  await page.mouse.wheel(0, 10000);
  await page.waitForTimeout(1400);

  await expect(finale.getByRole("heading", { name: "高振翔" })).toBeInViewport();
  await expect(page.getByRole("link", { name: /电话 13293941800/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /邮箱 13293941800@163.com/ })).toBeVisible();
  const finaleBox = await finale.boundingBox();
  expect(finaleBox?.y).toBeCloseTo(0, 0);
  expect(finaleBox?.height).toBeGreaterThanOrEqual(page.viewportSize()?.height ?? 0);

  await page.mouse.wheel(0, -10000);
  await page.waitForTimeout(1400);
  await expect(page.getByTestId("project-card").first()).toBeInViewport();
});

test("later projects play muted on hover and reset on exit", async ({ page }) => {
  await page.goto("/");
  await enterGallery(page);
  const card = page.getByTestId("project-card").nth(23);

  for (let attempt = 0; attempt < 24; attempt += 1) {
    const box = await card.boundingBox();
    if (box && box.y > 160 && box.y < 650) break;
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(220);
  }

  const media = card.locator(".project-media");
  await expect(card.getByText("Comic Drama Study")).toBeVisible();
  await expect(card.locator("video")).toHaveAttribute(
    "src",
    "/gallery/videos/comic-drama-study-01.mp4",
  );
  await page.waitForTimeout(1200);
  const mediaBox = await media.boundingBox();
  expect(mediaBox).not.toBeNull();
  await page.mouse.move(
    mediaBox!.x + mediaBox!.width / 2,
    mediaBox!.y + mediaBox!.height / 2,
  );
  await expect(card).toHaveAttribute("data-preview", "playing");

  const video = card.locator("video");
  await expect
    .poll(() =>
      video.evaluate((node) => {
        const element = node as HTMLVideoElement;
        return { paused: element.paused, muted: element.muted, loop: element.loop };
      }),
    )
    .toEqual({ paused: false, muted: true, loop: true });
  const startedAt = await video.evaluate((node) => (node as HTMLVideoElement).currentTime);
  await page.waitForTimeout(450);
  expect(await video.evaluate((node) => (node as HTMLVideoElement).currentTime)).toBeGreaterThan(
    startedAt,
  );

  await page.mouse.move(12, 12);
  await expect
    .poll(() =>
      video.evaluate((node) => {
        const element = node as HTMLVideoElement;
        return { paused: element.paused, time: element.currentTime };
      }),
    )
    .toEqual({ paused: true, time: 0 });
});
