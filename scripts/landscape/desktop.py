"""Repeat the desktop scroll check against a running production build."""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright


def check(browser, url, output):
    page = browser.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url, wait_until="domcontentloaded")
    page.wait_for_selector('canvas[data-ready][data-region="cho-oyu"]')
    samples = page.evaluate("""async () => {
      const next = () => new Promise(requestAnimationFrame);
      for (let i = 0; i < 40; i++) await next();
      const data = {};
      for (const [part, frames, start, end] of [
        ["still", 135, 0, 0],
        ["rise", 150, 0, 1.7],
        ["reverse", 105, 1.7, 0],
        ["skip", 80, 0, 8.8],
      ]) {
        const times = [];
        let last = await next();
        for (let i = 1; i <= frames; i++) {
          if (start !== end) {
            const top = innerHeight * (start + (end - start) * i / frames);
            window.scrollTo({ top, behavior: "instant" });
          }
          const now = await next();
          times.push(now - last);
          last = now;
        }
        data[part] = times;
      }
      return data;
    }""")
    for name, times in samples.items():
        times.sort()
        median = times[len(times) // 2]
        p95 = times[int(len(times) * .95)]
        print(f"{name:8} median {median:5.1f} ms   p95 {p95:5.1f} ms   max {times[-1]:5.1f} ms")

    for section, peak in [
        ("contact", "cho-oyu"),
        ("skills", "k2"),
        ("work", "annapurna"),
        ("journey", "everest"),
        ("top", "cho-oyu"),
    ]:
        page.evaluate("""id => {
          const el = document.getElementById(id);
          const top = scrollY + el.getBoundingClientRect().top - innerHeight * .14;
          scrollTo({top, behavior: "instant"});
        }""", section)
        page.wait_for_selector(f'canvas[data-ready][data-region="{peak}"]')
        # Allow the camera spring and the outgoing frame to settle.
        page.wait_for_timeout(1800)
        assert page.locator("canvas[data-ready]").get_attribute("data-region") == peak, section
        if output:
            page.screenshot(path=output / f"{section}.png")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:3000/")
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("--executable", type=Path, help="Optional local Chromium executable")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.executable)
        try:
            check(browser, args.url, args.screenshots)
        finally:
            browser.close()
