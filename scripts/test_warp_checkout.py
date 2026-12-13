"""Exercise the production checkout in Chromium without a live backend.

Run after npm install and python -m playwright install chromium. As in
scripts/blender/bake.py, set CHROMIUM to use an existing browser executable.
All requests, including database writes, are fulfilled locally by Playwright.
"""

import json
import os
import subprocess
from pathlib import Path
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


def serve(route, build, writes, case, stay=STAY):
    request = route.request
    url = urlparse(request.url)
    if url.hostname == "localhost":
        path = build / (
            "index.html"
            if url.path.startswith("/listing/")
            else unquote(url.path).lstrip("/")
        )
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
            data = stay if "id=eq." in url.query else [stay]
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
        status=status,
        headers=headers,
        content_type="application/json",
        body=json.dumps(data),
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
      window.taps = []
      navigator.vibrate = ms => { taps.push(ms); return true }
      // Record both the particle-only opening and the handoff to the model.
      document.addEventListener('click', event => {
        const button = event.target.closest('.checkout-confirm')
        if (!button) return
        window.confirmedAt = performance.now()
        const thumb = document.querySelector('.checkout-choice[aria-pressed=true] video')
        const expected = (innerWidth < 880 ? button : thumb).getBoundingClientRect()
        const pressed = button.getBoundingClientRect()
        window.departure = [expected.x+(expected.width-innerWidth)/2,
                            expected.y+(expected.height-innerHeight)/2,scrollY]
        const observer = new MutationObserver(() => {
          const model = document.querySelector('.ride-model')
          if (!model) return
          const first = new DOMMatrix(getComputedStyle(model).transform)
          window.originXY = [first.e,first.f,scrollY]
          const particles = document.querySelector('dialog .warp-particles[aria-hidden=true]')
          const box = particles?.getBoundingClientRect()
          window.buttonWipe = !!box && button.disabled &&
            Math.abs(box.x + box.width/2 - pressed.x - pressed.width/2) < 1 &&
            Math.abs(box.y + box.height/2 - pressed.y - pressed.height/2) < 1
          window.particlesFirst = getComputedStyle(thumb).visibility === 'visible' &&
            model.style.opacity === '0' && document.querySelector('.ride-glass').style.opacity === '0'
          const lift = new MutationObserver(() => {
            if (model.style.opacity === '0') return
            window.firstLift = performance.now() - confirmedAt
            window.thumbDuringLift = getComputedStyle(thumb).visibility
            lift.disconnect()
          })
          lift.observe(model, {attributes:true, attributeFilter:['style']})
          observer.disconnect()
        })
        observer.observe(document.body, {subtree:true,childList:true})
      }, true)
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function(time, offset, duration) {
        playback.push([offset, this.buffer.numberOfChannels, this.context.state, performance.now()-confirmedAt])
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
    if case == "ride":
        expect(page.locator("dialog:not([open]) canvas.ride-film")).to_be_attached()
        assert not page.evaluate("window.playback.length || window.taps.length")
        assert not writes
    button.click()
    dialog = page.locator("dialog.warp-spell-stage[open]")
    expect(dialog).to_have_accessible_name(
        f"Travelling to {STAY['title']} via {VEHICLES[method]}"
    )
    # Names remain available to assistive technology without duplicating
    # the vehicle, date and listing title over the live artwork.
    expect(dialog).to_have_text("")
    if not reduced:
        assert page.evaluate("window.buttonWipe")
        assert page.evaluate("window.particlesFirst")
        expected, origin = page.evaluate("[window.departure, window.originXY]")
        assert origin and all(abs(a - b) < 2 for a, b in zip(expected, origin)), (
            expected,
            origin,
        )
    if reduced:
        expect(dialog.locator("canvas, img, .ride-glass")).to_have_count(0)
    elif case == "skip":
        page.get_by_label("Skip warp transition").click()
    elif case == "late-skip":
        page.wait_for_function("""() => {
              const arrival = document.querySelector('.arrival-reveal')
              return arrival && arrival.style.opacity > 0 && arrival.style.opacity < 1
            }""")
        page.get_by_label("Skip warp transition").click()
    elif case == "failure":
        page.keyboard.press("Escape")
    else:
        expect(page.get_by_label("Skip warp transition")).to_be_focused()
        expect(dialog.locator("canvas.ride-film")).to_be_attached()
        if method == 0:
            page.get_by_label("Mute warp audio", exact=True).click()
            expect(page.get_by_label("Unmute warp audio", exact=True)).to_be_visible()
        page.wait_for_function(
            """stone => {
              const glass = document.querySelector('.ride-glass')
              const arrival = document.querySelector('.arrival-reveal')
              const form = document.querySelector('.checkout-confirm')
              if (!glass || !form?.disabled || !arrival?.inert) return false
              const {opacity,position} = getComputedStyle(arrival)
              const filter = getComputedStyle(glass).backdropFilter
              if (position !== 'fixed' || !filter.includes('blur(')) return false
              if (stone) {
                const clip = getComputedStyle(arrival).clipPath
                return opacity === '1' && clip.startsWith('circle(') &&
                  getComputedStyle(glass).maskImage.includes('radial-gradient') &&
                  !document.querySelector('.stone-bloom, .stone-rim')
              }
              return opacity > 0 && opacity < 1
            }""",
            arg=method == 2,
            timeout=7000,
        )
        expect(dialog.locator(".warp-particles")).to_have_count(0)
        scale = dialog.locator(".ride-model").evaluate(
            "model => new DOMMatrix(getComputedStyle(model).transform).a"
        )
        assert abs(scale - 0.7) < 0.001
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
    assert page.locator(".booking-confirmation").evaluate(
        "page => getComputedStyle(page.parentElement).opacity === '1' && getComputedStyle(page.parentElement).clipPath === 'none'"
    )
    status = page.get_by_role("status")
    if case == "failure":
        expect(status).to_contain_text("couldn't confirm")
    else:
        expect(status).to_contain_text("number 88")
    card = page.locator(".confirmation-listing-card")
    expect(card).to_contain_text(STAY["title"])
    expect(card).to_contain_text("Ξ")
    expect(
        page.locator(".checkout-confirm, .arrival-reveal, .vehicle-charm-card")
    ).to_have_count(0)
    expect(page.get_by_role("button", name="Share booking", exact=True)).to_be_visible()
    final = page.locator(".booking-confirmation").inner_text()
    for text in [
        "Via ",
        "Replay warp",
        "DeLorean",
        "TARDIS",
        "Time Stone",
        "Eye of Agamotto",
    ]:
        assert text not in final
    assert page.evaluate("document.body.scrollWidth <= innerWidth && scrollY === 0")
    playback = page.evaluate("window.playback")
    taps = page.evaluate("window.taps")
    if case == "late-skip":
        # The car's ignition tap precedes the waitlist crossfade.
        assert taps == [9]
    elif reduced or method == 1 or case != "ride":
        assert not taps
    if reduced:
        assert not playback
    elif case == "ride":
        assert page.evaluate("window.firstLift >= 420")
        if width >= 880:
            assert page.evaluate("window.thumbDuringLift") == "hidden"
        assert len(playback) == 2 and playback[1][0] >= 0.76
        assert playback[1][1:3] == [2, "running"]
        assert playback[1][3] >= 760
    assert len(writes) == 1 and writes[0]["listing_id"] == STAY["id"]
    assert not errors, errors
    print("Passed", VEHICLES[method], case, width, height, flush=True)
    page.close()


def check_moments(browser, build, width, title, slug, kind, motion=True):
    """Use the listing and Reserve route, including the real price summary."""
    touch = width < 640
    page = browser.new_page(
        viewport={"width": width, "height": 800},
        has_touch=touch,
        reduced_motion="no-preference" if motion else "reduce",
        service_workers="block",
    )
    page.set_default_timeout(9000)
    listing_id, name, portrait = {
        "atlantis": ("cf84c7ff-aea0-49f3-ad12-3bc09a52326b", "Lord Poseidon", "poseidon"),
        "classified": ("a1b2c3d4-e5f6-7890-abcd-777777777777", "[REDACTED]", "redacted"),
        "bermuda": ("a1b2c3d4-e5f6-7890-abcd-666666666666", "[Signal Lost]", "signal-lost"),
    }[kind]
    stay = {
        **STAY,
        "id": listing_id,
        "title": title,
        "hosts": {
            "name": name, "join_date": "1953-12-05", "total_reviews": 2,
            "profile_picture_url": "/previous-host.webp",
        },
    }
    errors, writes = [], []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.route("**/*", lambda r: serve(r, build, writes, "ride", stay))
    page.add_init_script("""
      window.tones=[]
      const start=AudioParam.prototype.setValueAtTime
      AudioParam.prototype.setValueAtTime=function(...args){
        if(args[0]>200) tones.push(args[0])
        return start.apply(this,args)
      }
    """)
    if touch:
        page.add_init_script("sessionStorage.setItem('warpbnb-muted','true')")
    page.goto("http://localhost/listing/" + slug)
    card = page.locator(".stay-host")
    expect(card).to_have_attribute("data-kind", kind)
    if kind == "bermuda":
        expect(card.locator("h3")).to_have_text("[Signal Lost]")
    portraits = page.locator(".host-photo img")
    expect(portraits).to_have_count(2)
    for i, size in enumerate((56, 96)):
        image = portraits.nth(i)
        expect(image).to_have_attribute("src", f"/images/hosts/{portrait}.webp")
        expect(image).to_have_attribute("alt", name)
        image.evaluate("img => img.decode()")
        assert image.evaluate("img => img.naturalWidth") >= size * 3
    if touch:
        card.tap()
    else:
        card.locator("button").press("Enter")
    expect(card).to_have_attribute("data-playing", "true")
    expect(card.locator("[role=status]")).not_to_be_empty()
    expect(card).to_have_attribute("data-playing", "false")
    trigger = page.locator(".time-compact" if touch else ".time-trigger")
    if touch:
        trigger.tap()
    else:
        trigger.click()
    wheel = page.get_by_role("slider", name="Duration of stay")
    expect(wheel).to_have_attribute("aria-valuetext", "2 hours")
    # Check the stationary readout even during a press, when a transform
    # can move text without registering a LayoutShift entry.
    def readout():
        slots = wheel.evaluate("""el => {
            const {x, y, width} = el.getBoundingClientRect()
            return ['.time-digit', '.time-unit'].map(selector => {
                const box = el.querySelector(selector).getBoundingClientRect()
                return [box.x + box.width/2 - x - width/2, box.y - y, box.width, box.height]
            })
        }""")
        assert all(abs(row[0]) < 0.1 for row in slots), slots
        return [[round(v, 1) for v in row[1:]] for row in slots]

    initial = readout()
    wheel.press("ArrowRight")
    expect(wheel).to_have_attribute("aria-valuetext", "4 hours")
    wheel.press("ArrowRight")
    expect(wheel).to_have_attribute("aria-valuetext", "1 day")
    assert readout() == initial
    wheel.press("Home")
    expect(wheel).to_have_attribute("aria-valuetext", "2 hours")
    box = wheel.bounding_box()
    if touch:
        page.touchscreen.tap(
            box["x"] + box["width"] * 0.84, box["y"] + box["height"] * 0.76
        )
    else:
        for n, (x, y) in enumerate(
            [
                (0.18, 0.72),
                (0.17, 0.46),
                (0.28, 0.21),
                (0.5, 0.21),
                (0.76, 0.19),
                (0.84, 0.48),
                (0.86, 0.75),
            ]
        ):
            page.mouse.move(box["x"] + x * box["width"], box["y"] + y * box["height"])
            if n == 0:
                page.mouse.down()
        assert readout() == initial
        page.mouse.up()
    expect(wheel).to_have_attribute("aria-valuetext", "3 days")
    expect(wheel.locator(".time-digit")).to_have_text("3")
    expect(wheel.locator(".time-unit")).to_have_text("days")
    assert readout() == initial
    expect(page.locator(".time-actions")).to_contain_text("₿0.036720")
    wheel.press("Escape")
    expect(wheel).not_to_be_visible()
    expect(trigger).to_be_focused()
    page.get_by_role("button", name="Reserve", exact=True).last.click()
    cover = page.locator(".extraction-cover")
    checkbox = cover.get_by_role("checkbox")
    expect(checkbox).not_to_be_checked()
    expect(page.get_by_text("₿0.036720", exact=True)).to_be_visible()
    art = cover.locator(".cover-island")
    text_box = cover.locator(".cover-text").bounding_box()
    art_box = art.bounding_box()
    assert text_box["x"] + text_box["width"] <= art_box["x"]
    assert art_box["width"] == (73 if touch else 90)
    # Measure the full dome frame, including the space above the flying butterfly.
    panel = cover.bounding_box()
    frame = art.locator(".cover-art").bounding_box()
    top = frame["y"] - panel["y"]
    right = panel["x"] + panel["width"] - frame["x"] - frame["width"]
    assert abs(top - right) < 1, (top, right)
    assert abs(frame["width"] - 0.9 * art_box["width"]) < 1
    # Only the choice and the illustration can opt in to the paid add-on.
    cover.locator(".cover-summary").click()
    expect(checkbox).not_to_be_checked()
    # Rapid reversals must not strand the glass halfway or ring three times.
    art.click()
    checkbox.press("Space")
    checkbox.press("Space")
    expect(checkbox).to_be_checked()
    shelter = cover.locator(".cover-shelter")
    expect(shelter).to_have_css("opacity", "1")
    expect(cover.locator(".cover-art")).to_have_css("background-position", "80% 100%")
    expect(page.get_by_text("₿0.044724", exact=True)).to_be_visible()
    if touch:
        assert not page.evaluate("tones.length")
    elif motion:
        assert (
            page.evaluate("tones.filter(t=>Math.abs(t-523.25)<1).length") == 1
        ), page.evaluate("tones")
    checkbox.press("Space")
    expect(cover.locator(".cover-art")).to_have_css("background-position", "0% 0%")
    expect(shelter).to_have_css("opacity", "0")
    expect(page.get_by_text("₿0.044664", exact=True)).to_be_visible()
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    assert not writes and not errors, errors
    print(
        "Passed booking interactions",
        kind,
        width,
        "motion" if motion else "reduced",
        flush=True,
    )
    page.close()


def check_all_moments(browser, build):
    check_moments(
        browser,
        build,
        1360,
        "Crystal Villa, Atlantis",
        "crystal-villa-atlantis",
        "atlantis",
    )
    check_moments(
        browser,
        build,
        390,
        "Classified Barracks, Area 51",
        "classified-barracks-area-51",
        "classified",
    )
    check_moments(
        browser,
        build,
        320,
        "Research Platform, Bermuda Triangle",
        "research-platform-bermuda-triangle",
        "bermuda",
        False,
    )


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
            check_all_moments(browser, build)
            check(browser, build, 0, 1280, 820)
            check(browser, build, 1, 390, 844)
            check(browser, build, 2, 1440, 900)
            check(browser, build, 2, 390, 844)
            check(browser, build, 2, 360, 640, "reduced")
            check(browser, build, 0, 390, 844, "skip")
            check(browser, build, 0, 390, 844, "late-skip")
            check(browser, build, 0, 1024, 768, "failure")
            browser.close()


if __name__ == "__main__":
    main()
