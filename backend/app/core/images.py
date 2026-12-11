"""Kusoma picha iliyotumwa kama data URL na kuhakikisha ni picha halali (si faili nyingine iliyojificha)."""

import base64
import binascii
from dataclasses import dataclass

# Mwanzo wa bytes ("magic numbers") wa kila aina ya picha tunayoikubali.
SIGNATURES: dict[str, tuple[bytes, ...]] = {
    "image/jpeg": (b"\xff\xd8\xff",),
    "image/png": (b"\x89PNG\r\n\x1a\n",),
    "image/webp": (b"RIFF",),
}


class InvalidImageError(ValueError):
    pass


@dataclass(frozen=True)
class DecodedImage:
    content_type: str
    data: bytes


def decode_data_url(data_url: str, max_bytes: int) -> DecodedImage:
    header, _, encoded = data_url.partition(",")
    if not header.startswith("data:") or ";base64" not in header or not encoded:
        raise InvalidImageError("format")
    content_type = header[5:].split(";")[0].lower()
    if content_type not in SIGNATURES:
        raise InvalidImageError("type")
    if len(encoded) * 3 // 4 > max_bytes + 3:
        raise InvalidImageError("size")
    try:
        data = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError) as error:
        raise InvalidImageError("format") from error
    if len(data) > max_bytes:
        raise InvalidImageError("size")
    if not data.startswith(SIGNATURES[content_type]) or (content_type == "image/webp" and data[8:12] != b"WEBP"):
        raise InvalidImageError("type")
    return DecodedImage(content_type=content_type, data=data)
