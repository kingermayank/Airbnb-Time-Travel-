"""Run python scripts/test_photo_viewer.py [path-to-dist] after a demo build.

Uses Playwright with local assets and no Supabase. Set CHROMIUM to use a system browser.
"""

import os
import sys
from pathlib import Path
from urllib.parse import unquote, urlparse

from playwright.sync_api import expect, sync_playwright

LISTING = "/listing/research-platform-bermuda-triangle"


def serve(route, build):
    url = urlparse(route.request.url)
    file = build / ("index.html" if url.path == LISTING else unquote(url.path).lstrip("/"))
    if url.hostname == "localhost" and file.resolve().is_relative_to(build) and file.is_file():
        return route.fulfill(path=file)
    route.abort()


def check(browser, build, mobile=False, reduced=False):
    page = browser.new_page(
        viewport={"width": 390, "height": 844} if mobile else {"width": 1440, "height": 900},
        has_touch=mobile,
        is_mobile=mobile,
        reduced_motion="reduce" if reduced else "no-preference",
    )
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", lambda route: serve(route, build))
    page.goto("http://localhost" + LISTING)
    viewer = page.get_by_role("dialog", name="Listing photos")
    previous = viewer.get_by_role("button", name="Previous photo")
    next_photo = viewer.get_by_role("button", name="Next photo")

    def expect_photo(number):
        expect(viewer.get_by_role("img", name=f"Photo {number} of 5")).to_be_visible()
        # A fourth panel exists only while the desktop carousel is moving.
        expect(viewer.locator("img")).to_have_count(1 if mobile else 3)

    if mobile:
        page.get_by_role("button", name="View photo of Research Quarters A").tap()
        expect_photo(2)
        page.touchscreen.tap(195, 410)
        expect_photo(2)
        touch = page.context.new_cdp_session(page)
        for stage, x in [("touchStart", 280), ("touchMove", 175), ("touchEnd", None)]:
            touch.send("Input.dispatchTouchEvent", {
                "type": stage,
                "touchPoints": [] if x is None else [{"x": x, "y": 410}],
            })
        expect_photo(3)
        previous.tap()
        expect_photo(2)
        # This used to be inside a transparent 4:5 frame around the landscape photo.
        page.touchscreen.tap(195, 268)
        expect(viewer).to_have_count(0)
    else:
        opener = page.get_by_role("button", name="Show all photos")
        opener.click()
        expect_photo(1)
        page.mouse.click(720, 450)
        expect_photo(1)
        # Click the previews deliberately far from the arrow glyphs.
        page.mouse.click(1390, 330)
        expect_photo(2)
        page.mouse.click(50, 560)
        expect_photo(1)
        previous.click()
        expect_photo(5)
        next_photo.click()
        expect_photo(1)
        page.keyboard.press("ArrowRight")
        expect_photo(2)
        page.keyboard.press("ArrowLeft")
        expect_photo(1)
        viewer.get_by_role("button", name="Save").click()
        expect_photo(1)
        page.mouse.move(720, 450)
        page.mouse.down()
        page.mouse.move(140, 450)
        page.mouse.up()
        expect_photo(1)
        # Same gap, this time pressing and releasing on the backdrop.
        page.mouse.click(140, 450)
        expect(viewer).to_have_count(0)
        expect(opener).to_be_focused()
        opener.click()
        expect_photo(1)
        page.keyboard.press("Escape")
        expect(viewer).to_have_count(0)
        expect(opener).to_be_focused()
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    dist = Path(sys.argv[1] if len(sys.argv) > 1 else "dist").resolve()
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-webgl"])
        check(chromium, dist)
        check(chromium, dist, reduced=True)
        check(chromium, dist, mobile=True)
        chromium.close()
    print("Photo viewer passed on desktop, reduced motion and mobile.")
