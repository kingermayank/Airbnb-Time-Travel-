# WarpBnB checkout scenes

The booking page measures the selected illustration when the guest presses **Confirm and Warp**. The first frame of the chosen camera move lifts out of that spot. If the original card is above the viewport, the phone layout has a second copy beside the button. The final view is the actual booking status and listing card.

The three scenes share a 500 ms lift and the same arrival chime. The values below are relative to the button press with assets ready. An unprepared renderer can hold the first pose between the lift and the ride.

| Ride | Visual cue | Approximate time until interaction resumes |
| --- | --- | --- |
| DeLorean | The doors latch, the dashboard reaches 88, the camera clears the roof, then both rear vents fire. | 4.84 s |
| TARDIS | The lamp brightens and traces a tightening spiral as the box banks away. | 3.82 s |
| Time Stone | Four leaves retract and the camera passes through the centre of the gem. | 3.46 s |

## Changing the motion

- Edit the paths, framing and timing in `src/components/warp/journey.ts`. `ticks` and `frames` count 1/30 s intervals. Live WebGL samples the curves at display refresh.
- `VehicleModel3D.tsx` drives the Blender parts. `VehicleCanvas.tsx` loads the live studio. `WarpDesignSpell.tsx` composes the scene with the checkout and waitlist.
- `useWarpClock.ts` controls the handoff, playback, vibration and focus timing. If a scene changes, realign the matching events in `scripts/warp_foley.py` before rebuilding its sound. The mixing functions use seconds from the end of the lift.
- Booking submission belongs to `ConfirmationPage.tsx`. Replaying can change the vehicle shown in the miniature, but the original vehicle stays on the submitted trip card.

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

Run `python scripts/test_warp_checkout.py` with Python Playwright and Chromium installed. The script makes an isolated production build, intercepts every network request and tests all three rides with WebGL disabled, including payment selection, replay, reduced motion and a failed booking. It never submits a reservation to a real backend.

For a visual check on an accelerated device, use a development data source. Confirm a stay, then use the three buttons beside the miniature and **Replay warp**. Check the speedometer and jet alignment, the lantern trail and the open centre of the gem. Escape and **Skip** both dismiss the scene and return keyboard focus. Reduced motion uses a short silent dissolve.
