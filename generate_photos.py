import json
import os
import re
from pathlib import Path

IMAGES_DIR = Path("images")
OUTPUT_FILE = Path("photos.json")
ALLOWED_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}

# Category keywords matched against filenames (case-insensitive)
CATEGORY_MAP = {
    "field": "Field Commands",
    "op": "Operations",
    "ops": "Operations",
    "operation": "Operations",
    "ceremony": "Ceremonies",
    "parade": "Ceremonies",
    "handover": "Ceremonies",
    "portrait": "Official Portraits",
    "brief": "Strategic Briefings",
    "briefing": "Strategic Briefings",
    "meeting": "Strategic Briefings",
}


def detect_year(filename: str) -> int:
    match = re.search(r"\b(19\d{2}|20\d{2})\b", filename)
    return int(match.group(1)) if match else 2026


def detect_category(filename: str) -> str:
    lower = filename.lower()
    for keyword, category in CATEGORY_MAP.items():
        if re.search(rf"(^|[^a-z]){keyword}([^a-z]|$)", lower):
            return category
    return "Field Commands"


def make_title(stem: str, year: int) -> str:
    cleaned = re.sub(r"(?:19|20)\d{2}[-_]\d{2}[-_]\d{2}[_-]\d{2}[-_]\d{2}[-_]\d{2}", "", stem)
    cleaned = re.sub(r"[-_]+", " ", cleaned)
    cleaned = re.sub(r"\b(19\d{2}|20\d{2})\b", "", cleaned).strip()
    cleaned = re.sub(r"\s+", " ", cleaned)
    if not cleaned:
        return f"{year} - Archive Photograph"
    return f"{year} - {cleaned.title()}"


def main():
    if not IMAGES_DIR.exists():
        IMAGES_DIR.mkdir(parents=True)
        print(f"Created '{IMAGES_DIR}/'. Add your photos there and re-run this script.")
        return

    files = sorted(
        [f for f in IMAGES_DIR.iterdir() if f.is_file() and f.suffix.lower() in ALLOWED_EXTS],
        key=lambda p: p.name.lower(),
    )

    entries = []
    for idx, file_path in enumerate(files, start=1):
        # Skip the banner portrait if you don't want it duplicated in the grid
        if file_path.stem.lower() == "portrait":
            continue

        year = detect_year(file_path.stem)
        category = detect_category(file_path.stem)
        title = make_title(file_path.stem, year)

        entries.append(
            {
                "id": idx,
                "year": year,
                "title": title,
                "description": "Archived photograph.",
                "location": "Command Archive",
                "category": category,
                "image": f"{IMAGES_DIR.as_posix()}/{file_path.name}",
            }
        )

    # Sort newest first
    entries.sort(key=lambda x: (-x["year"], x["title"]))

    OUTPUT_FILE.write_text(json.dumps(entries, indent=2), encoding="utf-8")
    print(f"Generated {OUTPUT_FILE} with {len(entries)} photo(s).")


if __name__ == "__main__":
    main()
