import sizeOf from "image-size";
import type { FormMediaImageCheck } from "./form-media-rules";

export function readImageDimensions(buffer: Buffer): FormMediaImageCheck | null {
  try {
    const result = sizeOf(buffer);
    if (!result.width || !result.height) {
      return null;
    }
    return { width: result.width, height: result.height };
  } catch {
    return null;
  }
}