# YS GROUP product images

- Cloudinary cloud name: `km8hcms3`
- Unsigned upload preset: `ys_group_products`
- The admin form supports up to 8 JPG, PNG, or WEBP images per product, with an 8 MB per-file limit.
- The admin can remove images and move any selected image to the first position (the main image).
- Only HTTPS Cloudinary image URLs are stored in Firestore as `products/{productId}.imageUrls`.
- Customers can browse the product gallery using the thumbnails on `products.html`.

## Cloudinary preset configuration

In Cloudinary Console, open **Settings → Upload → Upload presets** and review `ys_group_products`:
- Keep it unsigned only if you accept that anyone who learns the preset name may upload.
- Restrict allowed formats to `jpg,png,webp`.
- Set the maximum file size to 8 MB.
- Set a dedicated folder such as `ys-group/products` in the preset.
- Disable overwrite and avoid allowing public asset deletion.

The browser validates file type and size, but client-side checks are not a security boundary. For stronger protection, replace unsigned uploads with a signed upload endpoint hosted on a trusted server. Never put a Cloudinary API Secret in browser code.

Unsigned uploads cannot delete Cloudinary assets. Removing a photo from a product removes its Firestore URL reference only; the uploaded asset remains in Cloudinary until cleaned up through an authenticated server-side process. If a multi-image upload fails partway through, already uploaded files may also remain unused in Cloudinary.

## Required deployment steps

1. Enable Email/Password in Firebase Authentication.
2. Create the administrator account in Firebase Authentication.
3. Copy its UID and create `admins/{UID}` manually in Firestore with `active: true`, `role`, `email`, and `displayName`.
4. Deploy the updated `firestore.rules`.
5. Sign in at `admin.html`, then add a test product and confirm it appears on `products.html`.
