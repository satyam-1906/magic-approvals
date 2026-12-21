"""
Upload and synchronize Magic Approvals landing page tutorial videos and thumbnails
to Cloudinary CDN (`magic-approvals/landing/...`).

Usage (from backend/):
    python -m scripts.upload_landing_media

Requires CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET
in backend/.env or environment variables.
"""

import json
import sys
from pathlib import Path

import cloudinary
import cloudinary.uploader

# Ensure backend/ is importable
BACKEND_DIR = Path(__file__).resolve().parents[1]
ROOT_DIR = BACKEND_DIR.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings  # noqa: E402

TUTORIAL_ASSETS = [
    {
        "env_var": "VITE_TUTORIAL_VIDEO_1_URL",
        "poster_var": "VITE_TUTORIAL_POSTER_1_URL",
        "public_id": "tutorial-category-workflow",
        "file": ROOT_DIR / "assets" / "videos" / "tutorials" / "Category creation workflow.mp4",
    },
    {
        "env_var": "VITE_TUTORIAL_VIDEO_2_URL",
        "poster_var": "VITE_TUTORIAL_POSTER_2_URL",
        "public_id": "tutorial-new-approval",
        "file": ROOT_DIR / "assets" / "videos" / "tutorials" / "New Approval Creation.mp4",
    },
]


def main() -> int:
    settings = get_settings()
    if not (
        settings.CLOUDINARY_CLOUD_NAME
        and settings.CLOUDINARY_API_KEY
        and settings.CLOUDINARY_API_SECRET
    ):
        print(
            "ERROR: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET "
            "must be set in backend/.env.",
            file=sys.stderr,
        )
        return 1

    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True,
    )

    manifest = {}
    for item in TUTORIAL_ASSETS:
        path: Path = item["file"]
        if not path.exists():
            print(f"SKIP: Missing file {path}", file=sys.stderr)
            continue

        print(f"Uploading {path.name} ({path.stat().st_size / (1024 * 1024):.1f} MB)...")
        res = cloudinary.uploader.upload_large(
            str(path),
            folder="magic-approvals/landing/tutorials",
            public_id=item["public_id"],
            resource_type="video",
            overwrite=True,
            chunk_size=6_000_000,
            eager=[
                {"format": "mp4", "video_codec": "auto", "quality": "auto"},
            ],
            eager_async=True,
        )
        secure_url: str = res["secure_url"]
        # Generate optimized WebP/JPG poster URL from frame at 2s via Cloudinary transformation
        poster_url = secure_url.replace("/video/upload/", "/video/upload/so_2,f_webp,q_auto,w_1280/")
        if poster_url.endswith(".mp4"):
            poster_url = poster_url[:-4] + ".webp"

        manifest[item["env_var"]] = secure_url
        manifest[item["poster_var"]] = poster_url
        print(f"  -> Video URL : {secure_url}")
        print(f"  -> Poster URL: {poster_url}")

    out_path = ROOT_DIR / "assets" / "cdn-manifest.json"
    out_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"\nSaved CDN manifest to {out_path}")
    print("\nAdd these to frontend/.env (or Vercel environment variables):")
    for k, v in manifest.items():
        print(f"{k}={v}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
