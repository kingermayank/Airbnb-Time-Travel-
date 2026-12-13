# WarpBnB checkout scenes

When the guest presses **Confirm and Warp**, the button dissolves into particles. As the last particles drift away, the first frame lifts out of the selected illustration. If the illustration is off screen, the model lifts from the button. A transparent layer blurs the live form while the listing card and booking status come into view underneath. Only the speaker and skip controls sit above the scene.

The 460 ms wipe leads. At 420 ms the selection starts a 340 ms lift, easing into the studio camera at 760 ms. The opening cue has a button click and a separate rising brush aligned to the lift. All three scenes share the same arrival chime.

Checkout warms the selected renderer in advance and pauses it until the lift ends. If two post-compilation frames take over 100 ms together, the player uses the transparent 30 fps sequence instead. Reduced motion skips preparation, sound, particles and camera movement.

Times below start at the button press with assets ready. On a cold load the first pose holds until the renderer is ready. The main sound cue waits with it.

| Ride | Visual cue | Approximate time until interaction resumes |
| --- | --- | --- |
| DeLorean | The camera swings around the outside as the doors latch. Eight shutters open in pairs, the jets fire and the car accelerates away. | 3.57 s |
| TARDIS | The box banks, swings close and spins on its own axis as it spirals away. The lamp leaves a faint trace along its path. | 3.49 s |
| Time Stone | The iris opens. The gold setting recedes as the emerald aperture reveals the waitlist inside the ring. Checkout stays visible outside until the light reaches the corners. | 3.42 s |

## Changing the motion

- Edit the paths, framing and timing in `src/components/warp/journey.ts`. `ticks` and `frames` count 1/30 s intervals. Live WebGL samples the curves at display refresh.
- `MODEL_SCALE` sets the presentation size of the poster, live camera, fallback frames and stone aperture. Changing it requires no new renders. After changing `flight` or `BEACON_FLARE`, rebuild the TARDIS frames.
- `VehicleModel3D.tsx` drives the Blender parts. `VehicleCanvas.tsx` loads the live studio. `WarpDesignSpell.tsx` composes the scene with the checkout and waitlist.
- `useWarpClock.ts` controls the handoff, playback, vibration and focus timing. If a scene changes, realign the matching events in `scripts/warp_foley.py` before rebuilding its sound. The mixing functions use seconds from the end of the lift.
- Booking submission belongs to `ConfirmationPage.tsx`. It starts once on confirm. The waitlist remains inert until the transition ends. The ride leaves no transport controls or labels on the confirmation page.

## Rebuilding from the project root

Use the project's installed npm dependencies. The checked-in GLBs, posters, sequences and MP3s are ready to use. Rebuild only the assets affected by an edit.

1. For geometry changes, run the relevant Blender script. Blender 4.3.2 was used for these scenes. Each exports an articulated GLB to `public/models` and a studio scene and preview to `/tmp`. The browser supplies the animated timeline.

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/blender/build_delorean.py
blender -b --factory-startup --python-exit-code 1 -P scripts/blender/build_tardis.py
blender -b --factory-startup --python-exit-code 1 -P scripts/blender/build_timestone.py
```

2. After changing camera paths, geometry, materials or lighting, render new posters and fallback frames. Python Playwright needs Chromium with WebGL 2. Set `CHROMIUM` to use a specific executable.

```sh
python -m pip install Pillow playwright
python -m playwright install chromium
python scripts/blender/bake.py
```

Append `delorean`, `tardis` or `time-stone` to rebuild just one sequence. `capture.tsx` uses the same model rig and softboxes as the live renderer. Each .bin file holds an index and individually cropped WebP frames so browsers without GPU acceleration need only decode a few frames ahead.

3. Rebuild sound with NumPy, SciPy and FFmpeg with libmp3lame. The optional stems folder receives 48 kHz stereo WAVs, including each master mix.

```sh
python -m pip install numpy scipy
python scripts/warp_foley.py --stems /tmp/warp-audio
```

## Verification

Run `python scripts/test_warp_checkout.py` with Python Playwright and Chromium installed. The script makes an isolated production build, intercepts every network request and tests all three rides with WebGL disabled. It checks payment selection, the overlap between checkout and the waitlist, stereo playback, skipping, reduced motion and a failed booking. All reservations use a test backend.

For a visual check on an accelerated device, use a development data source. Run a separate checkout with each vehicle. Check the rear shutters and jet alignment, the attachment of the trail to the lamp and the open centre of the gem. Escape and the skip button both dismiss the scene and return keyboard focus to the status heading. Reduced motion uses a short silent dissolve.
