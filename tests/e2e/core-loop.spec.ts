import { expect, test } from "@playwright/test";

test("join → browse dish → compare → log a cook → fork", async ({ page }) => {
  // Join with the demo invite.
  await page.goto("/join/founding-cooks");
  await page.getByLabel("Your name").fill("Test Cook");
  await page.getByLabel("Pick a username").fill("test_cook");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Dishes" })).toBeVisible();

  // Dish page: ranked list and needs-cooks list.
  await page.getByRole("link", { name: /Tiramisu/ }).click();
  await expect(page.getByRole("heading", { name: "Tiramisu", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ranked by cooks" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Needs cooks" })).toBeVisible();
  await expect(page.getByText("Top version", { exact: true })).toBeVisible();

  // Compare two versions.
  await page.getByLabel("Compare Classic tiramisu with Marsala").check();
  await page.getByLabel("Compare Eggless tiramisu with whipped cream").check();
  await page.getByRole("button", { name: "Compare selected" }).click();
  await expect(page.getByRole("heading", { name: /Compare tiramisu versions/ })).toBeVisible();
  await expect(page.getByRole("cell", { name: "heavy cream" })).toBeVisible();

  // Recipe page → log a cook.
  await page.getByRole("link", { name: "Eggless tiramisu with whipped cream" }).first().click();
  await expect(page.getByText("2 cooks")).toBeVisible();
  await page.getByRole("link", { name: "I cooked it" }).click();
  await page.getByLabel("4 stars").check({ force: true });
  await page.getByRole("checkbox", { name: "would cook again" }).check({ force: true });
  await page.getByLabel("What did you change?").fill("Added a pinch of salt to the cream.");
  await page.getByRole("button", { name: "Log my cook" }).click();
  await expect(page.getByText("Cook logged.")).toBeVisible();
  await expect(page.getByText("Added a pinch of salt to the cream.")).toBeVisible();

  // Third cook moves it out of "Needs cooks" and into the ranked list.
  await page.getByRole("link", { name: "Tiramisu" }).first().click();
  const ranked = page.locator("ol");
  await expect(ranked.getByRole("link", { name: /Eggless tiramisu with whipped cream/ })).toBeVisible();
  await page.getByRole("link", { name: /Eggless tiramisu with whipped cream/ }).first().click();

  // Fork it.
  await page.getByRole("link", { name: "Twist this version" }).click();
  await page.getByLabel("Title").fill("Eggless tiramisu with rum");
  await page.getByLabel("What's different about it?").fill("A splash of rum for grown-ups.");
  const ing = page.getByLabel("Ingredients, one per line");
  await ing.fill((await ing.inputValue()) + "\n30 ml dark rum");
  await page.getByRole("button", { name: "Preview changes" }).click();
  await expect(page.getByText("+ dark rum")).toBeVisible();
  await page.getByRole("button", { name: "Publish twist" }).click();

  await expect(page.getByRole("heading", { name: "Eggless tiramisu with rum" })).toBeVisible();
  await expect(page.getByText("uses dark rum").first()).toBeVisible();
  await expect(page.getByText("⚠ Contains alcohol.")).toBeVisible();
  await expect(page.getByRole("navigation").getByRole("link", { name: "Eggless tiramisu with whipped cream" })).toBeVisible();

  // It shows up in the family tree.
  await page.getByRole("link", { name: "Tiramisu" }).first().click();
  await page.getByRole("link", { name: "Family tree" }).click();
  await expect(page.getByRole("link", { name: "Eggless tiramisu with rum" })).toBeVisible();
});

test("an invalid invite link says so", async ({ page }) => {
  await page.goto("/join/not-a-code");
  await expect(page.getByText("This invite link isn't valid.")).toBeVisible();
});

test("visitors can browse without signing in; cooking asks them to sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Dishes" })).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible();

  await page.goto("/d/tiramisu");
  await expect(page.getByRole("heading", { name: "Ranked by cooks" })).toBeVisible();
  await page.goto("/d/tiramisu/tree");
  await expect(page.getByRole("link", { name: "Matcha tiramisu" })).toBeVisible();
  await page.goto("/d/tiramisu/compare");
  await expect(page.getByRole("table")).toBeVisible();

  await page.goto("/d/tiramisu");
  await page.getByRole("link", { name: /Rum tiramisu, a bit less sweet/ }).first().click();
  await expect(page.getByRole("heading", { name: "Ingredients" })).toBeVisible();
  await expect(page.getByText("to log a cook or twist this recipe")).toBeVisible();

  // Gated action → sign in → back where they were going.
  await page.getByRole("link", { name: "I cooked it" }).click();
  await expect(page.getByText("Sign in to log a cook.")).toBeVisible();
  await page.getByLabel("Username", { exact: true }).fill("mei");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "How did it go?" })).toBeVisible();
});

test("sign-in never redirects off-site", async ({ page }) => {
  await page.goto("/signin?next=//evil.example");
  await page.getByLabel("Username", { exact: true }).fill("sam");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dishes" })).toBeVisible();
  expect(new URL(page.url()).host).toBe("localhost:3100");
});

test("anyone can sign up without an invite", async ({ page }) => {
  await page.goto("/signin");
  await page.getByRole("main").getByRole("link", { name: "Sign up" }).click();
  await expect(page).toHaveURL(/\/signup$/);
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await page.getByLabel("Your name").fill("Walk In");
  await page.getByLabel("Pick a username").fill("walk_in");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("banner").getByRole("link", { name: "Walk In" })).toBeVisible();
});

test("world dishes show allergen labels and preference chips filter versions", async ({ page }) => {
  await page.goto("/d/kung-pao-chicken");
  await page.getByRole("link", { name: "No nuts or peanuts" }).click();
  await expect(page.getByText("1 version hidden.")).toBeVisible();
  await page.goto("/d/kung-pao-chicken");
  await page.getByRole("link", { name: "Home-style Kung Pao chicken" }).click();
  await expect(page.getByText(/Allergens: .*peanuts/)).toBeVisible();
  await expect(page.getByText("Contains alcohol.")).toBeVisible();
});

test("search by name and by what's in the kitchen", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox").fill("kung pao");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("link", { name: /Kung Pao chicken/ }).first()).toBeVisible();
  await page.goto("/pantry?have=eggs,tomatoes,spring%20onions");
  await expect(page.getByRole("heading", { name: "Cook it now" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Everyday tomato and egg stir-fry" })).toBeVisible();
});

async function signInAs(page: import("@playwright/test").Page, username: string) {
  await page.context().clearCookies();
  await page.goto("/signin");
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dishes" })).toBeVisible();
}

test("ask a question, answer it, report it, admin hides it", async ({ page }) => {
  await signInAs(page, "mei");
  await page.goto("/d/kung-pao-chicken");
  await page.getByRole("link", { name: "Home-style Kung Pao chicken" }).click();
  await page.waitForURL(/\/r\//);
  const recipeUrl = page.url();
  await page.waitForLoadState("networkidle");
  await page.getByRole("radio", { name: "Ask a question" }).check({ force: true });
  await page.locator("#comments textarea:visible").first().fill("Can I use cashews instead of peanuts?");
  await page.getByRole("button", { name: "Post" }).click();
  await expect(page.getByText("Can I use cashews instead of peanuts?")).toBeVisible();
  await expect(page.getByText("No answer yet.")).toBeVisible();

  await signInAs(page, "sam");
  await page.goto(recipeUrl);
  await page.waitForLoadState("networkidle");
  await page.locator("#comments").getByRole("button", { name: "Reply" }).click();
  await page.getByPlaceholder("Write a reply…").fill("Yes, roast them first.");
  await page.locator("#comments").getByRole("button", { name: "Reply" }).click();
  await expect(page.getByText("Yes, roast them first.")).toBeVisible();
  // The dish page lists the question with its answer count.
  await page.goto("/d/kung-pao-chicken");
  await expect(page.getByText(/1 answer/)).toBeVisible();

  await page.goto(recipeUrl);
  await page.locator("#comments").getByRole("link", { name: "Report" }).first().click();
  await expect(page.getByRole("heading", { name: "Report this comment" })).toBeVisible();
  await page.getByLabel("Spam or advertising").check();
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByText("The report is in")).toBeVisible();

  await signInAs(page, "alan");
  await page.goto("/admin");
  await expect(page.locator("article").getByText("Can I use cashews instead of peanuts?")).toBeVisible();
  await page.getByRole("main").locator("article").getByRole("button", { name: "Hide" }).click();
  await expect(page.getByText("Nothing reported.")).toBeVisible();
  await page.goto(recipeUrl);
  await expect(page.getByText("Can I use cashews instead of peanuts?")).toHaveCount(0);
});

test("non-admins can't open the admin page", async ({ page }) => {
  await signInAs(page, "sam");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Dishes" })).toBeVisible();
});

test("suggest a dish, write the first version, admin approves it", async ({ page }) => {
  await signInAs(page, "priya");
  await page.goto("/dishes/new");
  await page.getByLabel("Dish name").fill("Shakshuka");
  await page.getByLabel("Kind of dish").selectOption("breakfast");
  await page.getByLabel("One or two sentences about it").fill("Eggs poached in a spiced tomato and pepper sauce.");
  await page.getByRole("button", { name: "Next: write your version" }).click();
  await expect(page.getByRole("heading", { name: "Your own shakshuka" })).toBeVisible();
  await page.getByLabel("Title").fill("Family shakshuka");
  await page.getByLabel("Ingredients, one per line").fill("4 eggs\n400 g canned tomatoes\n1 red bell pepper, sliced\n1 onion\n1 tsp ground cumin");
  await page.getByLabel("Steps, one per line").fill("Soften the onion and pepper.\nAdd tomatoes and cumin, simmer 10 minutes.\nCrack in the eggs, cover until set.");
  await page.getByLabel("Where's it from? (optional)").fill("My aunt's");
  await page.getByRole("button", { name: "Publish my version" }).click();
  await expect(page.getByRole("heading", { name: "Family shakshuka" })).toBeVisible();
  await expect(page.getByText("Note: My aunt's")).toBeVisible();

  await page.context().clearCookies();
  await page.goto("/d/shakshuka");
  await expect(page.getByRole("heading", { name: "Nothing cooking here" })).toBeVisible();

  await signInAs(page, "alan");
  await page.goto("/admin");
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("None waiting.")).toBeVisible();
  await page.context().clearCookies();
  await page.goto("/d/shakshuka");
  await expect(page.getByRole("link", { name: "Family shakshuka" })).toBeVisible();
});

test("cook mode scales servings and walks the steps", async ({ page }) => {
  await page.goto("/d/kung-pao-chicken");
  await page.getByRole("link", { name: "Home-style Kung Pao chicken" }).click();
  await page.getByRole("link", { name: "Cook mode" }).click();
  await expect(page.getByText("400 g chicken thigh, diced").filter({ visible: true })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "More servings" }).click();
  await page.getByRole("button", { name: "More servings" }).click();
  await page.getByRole("button", { name: "More servings" }).click();
  await expect(page.getByText("Serves 6")).toBeVisible();
  await expect(page.getByText("800 g chicken thigh, diced").filter({ visible: true })).toBeVisible();
  await page.getByRole("button", { name: "Start cooking →" }).click();
  await expect(page.getByText("Step 1 of 6")).toBeVisible();
  await expect(page.getByRole("button", { name: /Start a 10:00 timer/ })).toBeVisible();
});

test("home page shows recent cooks", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Just cooked" })).toBeVisible();
});

test("link previews, structured data, sitemap and feedback", async ({ page, request }) => {
  await page.goto("/d/kung-pao-chicken");
  await expect(page).toHaveTitle(/Kung Pao chicken/);
  await page.getByRole("link", { name: "Home-style Kung Pao chicken" }).click();
  await page.waitForURL(/\/r\//);
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent()) ?? "{}");
  expect(ld["@type"]).toBe("Recipe");
  expect(ld.recipeIngredient).toContain("60 g roasted peanuts");
  expect(await page.locator('meta[property="og:image"]').first().getAttribute("content")).toContain("/dishes/kung-pao-chicken");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/d/kung-pao-chicken");

  await page.getByRole("contentinfo").getByRole("link", { name: "Feedback" }).click();
  await page.getByLabel("What happened, or what would help?").fill("The timer was too quiet.");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Thank you.")).toBeVisible();

  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { name: "Nothing cooking here" })).toBeVisible();
});

test("photos on cook logs and recipes are shrunk and stripped of location", async ({ page, request }) => {
  const sharp = (await import("sharp")).default;
  // A big "phone photo" with EXIF metadata.
  const big = await sharp({ create: { width: 2400, height: 1800, channels: 3, background: "#c96" } })
    .jpeg()
    .withExif({ IFD0: { Make: "TestPhone", Model: "GPS here" } })
    .toBuffer();
  const notAPhoto = { name: "notes.jpg", mimeType: "image/jpeg", buffer: Buffer.from("%PDF-1.7 not a photo") };

  await signInAs(page, "sam");
  await page.goto("/d/panna-cotta");
  await page.locator("ol, ul").getByRole("link").filter({ hasText: /panna cotta/i }).first().click();
  await page.getByRole("link", { name: "I cooked it" }).click();
  await page.getByLabel("5 stars").check({ force: true });
  await page.locator("#cook_photo").setInputFiles(notAPhoto);
  await page.getByRole("button", { name: "Log my cook" }).click();
  await expect(page.getByText("We couldn't read that photo").or(page.getByText("isn't a photo"))).toBeVisible();

  await page.getByLabel("5 stars").check({ force: true });
  await page.locator("#cook_photo").setInputFiles({ name: "IMG_0001.jpg", mimeType: "image/jpeg", buffer: big });
  await page.getByRole("button", { name: "Log my cook" }).click();
  await expect(page.getByText("Cook logged.")).toBeVisible();
  const cookImg = page.getByRole("img", { name: "Sam's cook" }).first();
  await expect(cookImg).toBeVisible();
  const res = await request.get((await cookImg.getAttribute("src"))!);
  expect(res.headers()["content-type"]).toBe("image/webp");
  const meta = await sharp(await res.body()).metadata();
  expect(Math.max(meta.width!, meta.height!)).toBeLessThanOrEqual(1600);
  expect(meta.exif).toBeUndefined();

  // A version of your own, with a cover photo; then remove it.
  await page.goto("/d/panna-cotta/new");
  await page.getByLabel("Title").fill("Sam's honey panna cotta");
  await page.getByLabel("Ingredients, one per line").fill("500 ml heavy cream\n3 tbsp honey\n2 tsp powdered gelatin");
  await page.getByLabel("Steps, one per line").fill("Bloom the gelatin.\nWarm cream and honey, stir in gelatin.\nChill until set.");
  await page.locator("#recipe_photo").setInputFiles({ name: "cover.jpg", mimeType: "image/jpeg", buffer: big });
  await page.getByRole("button", { name: "Publish my version" }).click();
  await expect(page.getByRole("heading", { name: "Sam's honey panna cotta" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Sam's honey panna cotta" })).toBeVisible();

  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Remove current photo").check();
  await page.getByRole("button", { name: "Save new revision" }).click();
  await expect(page.getByText("revision 2")).toBeVisible();
  await expect(page.getByRole("img", { name: "Sam's honey panna cotta" })).toHaveCount(0);
});

test("admin can take and download a backup; the cron needs its secret", async ({ page, request }) => {
  expect((await request.get("/api/cron/backup")).status()).toBe(401);
  expect((await request.get("/api/cron/backup", { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
  expect((await request.get("/admin/backups/twistdish-2026-01-01T00-00-00Z.json.gz")).status()).toBe(404);

  await signInAs(page, "alan");
  await page.goto("/admin");
  await page.getByRole("button", { name: "Back up now" }).click();
  const link = page.getByRole("link", { name: /^twistdish-.*\.json\.gz$/ }).first();
  await expect(link).toBeVisible();
  const href = (await link.getAttribute("href"))!;
  const res = await page.request.get(href);
  expect(res.status()).toBe(200);
  const { gunzipSync } = await import("node:zlib");
  const backup = JSON.parse(gunzipSync(await res.body()).toString());
  expect(backup.format).toBe("twistdish-backup");
  expect(backup.tables.recipes.length).toBeGreaterThan(0);

  await signInAs(page, "sam");
  expect((await page.request.get(href)).status()).toBe(404);
});

test("make it alcohol-free: a draft fork with swaps filled in", async ({ page }) => {
  await signInAs(page, "lee");
  await page.goto("/d/tiramisu");
  await page.getByRole("link", { name: "Classic tiramisu with Marsala" }).first().click();
  const makeIt = page.getByRole("navigation", { name: "Make it" });
  await expect(makeIt.getByRole("link", { name: /with pasteurized eggs/ })).toBeVisible();
  await expect(makeIt.getByRole("link", { name: /^vegan/ })).toBeVisible();
  await page.getByText(/^Swap ideas/).click();
  await expect(page.getByText(/→ .*white grape juice/).first()).toBeVisible();

  await makeIt.getByRole("link", { name: /^alcohol-free/ }).click();
  await expect(page.getByRole("heading", { name: /Make “Classic tiramisu with Marsala” alcohol-free/ })).toBeVisible();
  await expect(page.getByLabel("Swaps in this draft")).toContainText("white grape juice");
  await expect(page.getByLabel("Ingredients, one per line")).toHaveValue(/white grape juice/);
  await expect(page.getByLabel("Ingredients, one per line")).not.toHaveValue(/marsala/i);
  await expect(page.getByLabel("What's different about it?")).toHaveValue(/^Alcohol-free version: marsala → white grape juice/);
  await page.getByRole("button", { name: "Publish twist" }).click();
  await expect(page.getByRole("heading", { name: "Classic tiramisu with Marsala (alcohol-free)" })).toBeVisible();
  await expect(page.getByText("⚠ Contains alcohol.").filter({ visible: true })).toHaveCount(0);
  await expect(page.getByText("untested-swap").filter({ visible: true })).toBeVisible();
});

test("follow a cook, see their cooks in the feed, join a weekly challenge", async ({ page }) => {
  // Admin starts a challenge that's on today.
  await signInAs(page, "alan");
  await page.goto("/challenges");
  await page.getByLabel("Title").fill("Brownie week");
  await page.getByLabel("Dish").selectOption({ label: "Brownies" });
  await page.getByLabel("Starts").fill(new Date().toISOString().slice(0, 10));
  await page.getByRole("button", { name: "Start challenge" }).click();
  await expect(page.getByRole("heading", { name: "Brownie week" })).toBeVisible();

  // Jordan follows Priya.
  await signInAs(page, "jordan");
  await page.goto("/u/priya");
  await page.getByRole("button", { name: "Follow" }).click();
  await expect(page.getByRole("button", { name: "Following" })).toBeVisible();
  await expect(page.getByText(/1 follower\b/)).toBeVisible();

  // Priya cooks brownies: it counts toward the challenge.
  await signInAs(page, "priya");
  await expect(page.getByText("This week's challenge").filter({ visible: true })).toBeVisible();
  await page.goto("/d/brownies");
  await page.locator("ol, ul").getByRole("link").filter({ hasText: /brownie/i }).first().click();
  await page.getByRole("link", { name: "I cooked it" }).click();
  await expect(page.getByText(/This cook counts toward/)).toBeVisible();
  await page.getByLabel("5 stars").check({ force: true });
  await page.getByLabel("What did you change? (optional)").fill("Extra flaky salt on top.");
  await page.getByRole("button", { name: "Log my cook" }).click();
  await expect(page.getByText("Cook logged.")).toBeVisible();

  // Jordan's feed shows it, and so does the challenge page.
  await signInAs(page, "jordan");
  await page.getByRole("link", { name: "Feed", exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { name: "Your feed" })).toBeVisible();
  await expect(page.getByText("“Extra flaky salt on top.”").filter({ visible: true })).toBeVisible();
  await page.getByRole("link", { name: /Brownie week/ }).filter({ visible: true }).click();
  await expect(page.getByText("“Extra flaky salt on top.”").filter({ visible: true })).toBeVisible();
  await expect(page.getByText(/[1-9]\d* cooked so far/).filter({ visible: true })).toBeVisible();
});

test("paste a recipe into the editor, then shop for it", async ({ page }) => {
  await signInAs(page, "mei");
  await page.goto("/d/brownies/new");
  await page.getByLabel(/Your recipe as text/).fill(`Mei's miso brownies
Makes 12

Ingredients
- 200 g dark chocolate
- 150 g butter
- 3 eggs
- 2 tbsp white miso

Method
1. Melt the chocolate and butter.
2. Whisk in the eggs and miso.
3. Bake 25 minutes at 180°C.`);
  await page.getByRole("button", { name: "Fill in the form" }).click();
  await expect(page.getByText(/Filled in 4 ingredients and 3 steps/)).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue("Mei's miso brownies");
  await expect(page.getByLabel("Ingredients, one per line")).toHaveValue("200 g dark chocolate\n150 g butter\n3 eggs\n2 tbsp white miso");
  await expect(page.getByLabel("Serves")).toHaveValue("12");
  await page.getByRole("button", { name: "Publish my version" }).click();
  await expect(page.getByRole("heading", { name: "Mei's miso brownies" })).toBeVisible();

  await page.getByRole("button", { name: "Add to grocery list" }).filter({ visible: true }).click();
  await page.getByRole("link", { name: "View list" }).click();
  await expect(page.getByRole("heading", { name: "Grocery list" })).toBeVisible();
  await expect(page.getByText("200 g dark chocolate").filter({ visible: true })).toBeVisible();
  await page.getByLabel("Got butter").check();
  await page.getByRole("button", { name: "Remove ticked" }).click();
  await expect(page.getByLabel("Got butter")).toHaveCount(0);
  await expect(page.getByText(/For: Mei's miso brownies/)).toBeVisible();
});

test("privacy page, download your data, delete your account", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { name: "Privacy", exact: true })).toBeVisible();
  await page.getByRole("contentinfo").getByRole("link", { name: "Terms" }).click();
  await expect(page.getByRole("heading", { name: "Terms", exact: true })).toBeVisible();
  await expect(page.locator("#recipes").getByRole("link", { name: "CC BY-NC-SA 4.0" })).toBeVisible();

  await page.context().clearCookies();
  await page.goto("/signup");
  await expect(page.getByText("By creating an account you agree to the").filter({ visible: true })).toBeVisible();
  await page.getByLabel("Your name").fill("Leaving Lee");
  await page.getByLabel("Pick a username").fill("leaving_lee");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("banner").getByRole("link", { name: "Leaving Lee" })).toBeVisible();

  await page.goto("/d/brownies/new");
  await page.getByLabel("Title").fill("Lee's fudgy brownies");
  await page.getByLabel("Ingredients, one per line").fill("200 g dark chocolate\n150 g butter\n3 eggs\n200 g sugar\n80 g flour");
  await page.getByLabel("Steps, one per line").fill("Melt chocolate and butter.\nWhisk in eggs and sugar.\nFold in flour and bake 25 minutes.");
  await page.getByRole("button", { name: "Publish my version" }).click();
  await expect(page.getByRole("heading", { name: "Lee's fudgy brownies" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "CC BY-NC-SA 4.0" }).first()).toBeVisible();
  const recipeUrl = page.url();
  await page.getByRole("link", { name: "I cooked it" }).click();
  await page.getByLabel("4 stars").check({ force: true });
  await page.getByRole("button", { name: "Log my cook" }).click();
  await expect(page.getByText("Cook logged.")).toBeVisible();

  const data = await (await page.request.get("/account/export")).json();
  expect(data.profile.username).toBe("leaving_lee");
  expect(data.recipes.map((r: { title: string }) => r.title)).toContain("Lee's fudgy brownies");
  expect(data.cook_logs).toHaveLength(1);

  await page.goto("/account");
  const confirm = page.locator("#delete_confirm");
  await confirm.fill("someone_else");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page.getByText("Type your username, leaving_lee, to confirm.")).toBeVisible();
  await confirm.fill("leaving_lee");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page.getByRole("heading", { name: "Your account is deleted" })).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible();

  await page.goto(recipeUrl);
  await expect(page.getByRole("heading", { name: "Lee's fudgy brownies" })).toBeVisible();
  await expect(page.getByRole("main").getByText("Former cook").first()).toBeVisible();
  await page.goto("/u/leaving_lee");
  await expect(page.getByRole("heading", { name: "Nothing cooking here" }).filter({ visible: true })).toBeVisible();
});
