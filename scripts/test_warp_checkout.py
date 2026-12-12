"""Exercise the production checkout in Chromium without a live backend.

Run after npm install and python -m playwright install chromium. As in
scripts/blender/bake.py, set CHROMIUM to use an existing browser executable.
All requests, including database writes, are fulfilled locally by Playwright.
"""

import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import unquote, urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ROUTE = "/listing/ancient-nile-villa/confirm"
API = "warp-test.invalid"
STAY = {
    "id": "11712345-8800-4dc4-8888-e35006536374",
    "title": "Ancient Nile Villa",
    "main_image": "/images/vehicles/delorean.png",
    "price_per_night": 340,
    "guest_capacity": 5,
    "date": "Egypt, 2600 BCE",
    "overall_rating": 4.9,
    "total_reviews": 155,
}
VEHICLES = ["DeLorean DMC-12", "TARDIS Unit", "Eye of Agamotto"]


def serve(route, build, writes, case):
    request = route.request
    url = urlparse(request.url)
    if url.hostname == "localhost":
        path = build / ("index.html" if url.path == ROUTE else unquote(url.path).lstrip("/"))
        if path.is_file() and path.resolve().is_relative_to(build):
            return route.fulfill(path=path)
    # Exclude external fonts, preloads and analytics from the test.
    if url.hostname != API:
        return route.fulfill(status=204, body="")

    headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS, HEAD",
        "Access-Control-Expose-Headers": "Content-Range",
    }
    data = []
    status = 200
    if request.method != "OPTIONS":
        table = url.path.split("/")[-1]
        if table == "listings":
            data = STAY if "id=eq." in url.query else [STAY]
        if table == "bookings":
            if request.method == "POST":
                writes.append(request.post_data_json)
                if case == "failure":
                    status, data = 400, {"message": "Simulated booking error"}
                else:
                    data = {"id": "test", **writes[-1]}
            else:
                headers["Content-Range"] = "0-87/88"
    route.fulfill(
        status=status, headers=headers, content_type="application/json", body=json.dumps(data)
    )


def check(browser, build, method, width, height, case="ride"):
    reduced = case == "reduced"
    page = browser.new_page(
        viewport={"width": width, "height": height},
        reduced_motion="reduce" if reduced else "no-preference",
        service_workers="block",
    )
    page.set_default_timeout(12000)
    writes, errors = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", lambda route: serve(route, build, writes, case))
    page.add_init_script("""
      window.playback = []
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function(time, offset, duration) {
        playback.push([offset, this.buffer.numberOfChannels, this.context.state])
        return start.apply(this, arguments)
      }
    """)
    page.goto("http://localhost" + ROUTE)
    page.get_by_role("button", name="Change", exact=True).first.click()
    page.get_by_role("button", name="Ethereum Classic").press("Space")
    page.get_by_role("button", name="Done", exact=True).click()
    choice = page.locator(".checkout-choice").nth(method)
    choice.press("Space")
    expect(choice).to_have_attribute("aria-pressed", "true")
    button = page.locator(".checkout-confirm")
    button.click()
    dialog = page.locator("dialog.warp-spell-stage[open]")
    expect(dialog).to_have_accessible_name(f"Travelling to {STAY['title']} via {VEHICLES[method]}")
    if reduced:
        expect(dialog.locator("canvas, img")).to_have_count(0)
    elif case == "failure":
        page.keyboard.press("Escape")
    else:
        expect(page.get_by_label("Skip warp transition")).to_be_focused()
        expect(dialog.locator("canvas.ride-film")).to_be_attached()
        if method == 0:
            page.get_by_label("Mute warp audio", exact=True).click()
            expect(page.get_by_label("Unmute warp audio", exact=True)).to_be_visible()
        if method == 2:
            page.wait_for_function(
                """() => {
              const mask = document.querySelector('.ride-window')?.style.maskImage
              return mask?.includes('radial-gradient') && document.querySelector('.confirmation-listing-card')
            }""",
                timeout=7000,
            )

    expect(dialog).to_have_count(0, timeout=10000)
    expect(page.locator("h1")).to_be_focused()
    status = page.get_by_role("status")
    if case == "failure":
        expect(status).to_contain_text("couldn't confirm")
    else:
        expect(status).to_contain_text("number 88")
    card = page.locator(".confirmation-listing-card")
    expect(card).to_contain_text(STAY["title"])
    expect(card).to_contain_text("Ξ")
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    playback = page.evaluate("window.playback")
    if reduced:
        assert not playback
    elif case == "ride":
        assert len(playback) == 2 and playback[1][0] >= 0.5
        assert playback[1][1:] == [2, "running"]
        original = card.text_content()
        other = (method + 1) % len(VEHICLES)
        page.get_by_role("group", name="Choose a vehicle to replay").get_by_role("button").nth(
            other
        ).click()
        replay = page.get_by_label("Replay warp sequence")
        replay.click()
        expect(dialog).to_have_accessible_name(
            f"Travelling to {STAY['title']} via {VEHICLES[other]}"
        )
        page.get_by_label("Skip warp transition").click()
        expect(replay).to_be_focused()
        assert card.text_content() == original
    assert len(writes) == 1 and writes[0]["listing_id"] == STAY["id"]
    assert not errors, errors
    print("Passed", VEHICLES[method], case, width, height, flush=True)
    page.close()


def main():
    with TemporaryDirectory() as folder:
        build = Path(folder).resolve()
        subprocess.run(
            ["npm", "run", "build", "--", "--outDir", folder],
            cwd=ROOT,
            env={
                **os.environ,
                "VITE_SUPABASE_URL": f"https://{API}",
                "VITE_SUPABASE_ANON_KEY": "test-only",
            },
            check=True,
        )
        with sync_playwright() as pw:
            browser = pw.chromium.launch(
                executable_path=os.getenv("CHROMIUM"), args=["--disable-webgl"]
            )
            check(browser, build, 0, 1280, 820)
            check(browser, build, 1, 390, 844)
            check(browser, build, 2, 1440, 900)
            check(browser, build, 2, 360, 640, "reduced")
            check(browser, build, 0, 1024, 768, "failure")
            browser.close()


if __name__ == "__main__":
    main()
