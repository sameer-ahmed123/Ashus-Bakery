"use client";

import { captureAppError } from "@/lib/analytics";

export async function uploadToCloudinary(file: File): Promise<string> {
  try {
    const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
    if (!cloud || !preset) throw new Error("Set the Cloudinary cloud name and unsigned upload preset.");

    const image = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const compressed = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not compress image.")), "image/webp", 0.82),
    );
    const data = new FormData();
    data.append("file", compressed, `${Date.now()}.webp`);
    data.append("upload_preset", preset);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: data });
    if (!response.ok) throw new Error("Cloudinary image upload failed.");
    const result = await response.json() as { secure_url: string };
    return result.secure_url.replace("/upload/", "/upload/f_auto,q_auto/");
  } catch (error) {
    captureAppError(error, { feature: "cloudinary_upload" });
    throw error;
  }
}
