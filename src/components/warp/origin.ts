import { fit } from './journey';
import type { TeleportationMethodId, WarpOrigin } from './types';

// Height of the object within the original square illustration, relative
// to the same silhouette in the studio camera (excluding the contact shadow).
const heightRatio = {
  delorean: 0.621 / 0.528,
  tardis: 0.875 / 0.605,
  'time-stone': 0.844 / 0.65,
};

// Measure on the actual click. The user may have scrolled the choice under
// the sticky header, changed a payment method or rotated their phone.
export function warpOrigin(
  method: TeleportationMethodId,
  button: HTMLElement,
  image?: HTMLElement | null
): WarpOrigin {
  const { innerHeight: h, innerWidth: w } = window;
  const artwork = image?.getBoundingClientRect();
  const hit =
    artwork &&
    document.elementFromPoint(artwork.x + artwork.width / 2, artwork.y + artwork.height / 2);
  const visible = artwork && image && hit && (image.contains(hit) || hit.contains(image));
  const pressed = button.getBoundingClientRect();
  const style = getComputedStyle(button);
  const rect = visible ? artwork : pressed;
  const size = visible ? rect.height * heightRatio[method] : 24;
  return {
    x: rect.x + (rect.width - w) / 2,
    y: rect.y + (rect.height - h) / 2,
    scale: Math.min(1, size / (h * fit(method, w / h, 0))),
    fromButton: !visible,
    button: {
      rect: pressed,
      label: button.textContent?.trim() ?? '',
      font: `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
      background: style.backgroundColor,
      color: style.color,
    },
  };
}
