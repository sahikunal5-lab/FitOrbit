import base64
from io import BytesIO

from PIL import Image, ImageOps, UnidentifiedImageError




MAX_IMAGE_SIZE = 3 * 1024 * 1024

MAX_IMAGE_PIXELS = 12_000_000

MAX_DIMENSION = 1280

SUPPORTED_FORMATS = (
    "JPEG",
    "PNG",
    "WEBP",
    "BMP",
    "GIF",
    "TIFF",
    "AVIF"
)





def process_image(image_bytes: bytes) -> str:

    #  Validate image size

    if not image_bytes:
        raise ValueError("Image is empty.")

    if len(image_bytes) > MAX_IMAGE_SIZE:
        raise ValueError("Image size must not exceed 3 MB.")

    try:

        #  Detect actual image format

        with Image.open(
            BytesIO(image_bytes),
            formats=SUPPORTED_FORMATS
        ) as image:

            #  Validate image dimensions

            if image.width * image.height > MAX_IMAGE_PIXELS:
                raise ValueError("Image resolution is too large.")

            #  Use first frame for animated images

            image.seek(0)

            #  Correct image orientation

            image = ImageOps.exif_transpose(image)

            #  Resize image while maintaining aspect ratio

            image.thumbnail(
                (MAX_DIMENSION, MAX_DIMENSION),
                Image.Resampling.LANCZOS
            )

            #  Handle transparent backgrounds

            rgba_image = image.convert("RGBA")

            background = Image.new(
                "RGB",
                rgba_image.size,
                "white"
            )

            background.paste(
                rgba_image,
                mask=rgba_image.getchannel("A")
            )

            # Convert image into JPEG in memory

            buffer = BytesIO()

            background.save(
                buffer,
                format="JPEG",
                quality=85,
                optimize=True
            )

            jpeg_bytes = buffer.getvalue()

    except (
        UnidentifiedImageError,
        OSError,
        Image.DecompressionBombError
    ):

        raise ValueError(
            "Invalid or unsupported image."
        ) from None

    #  Convert JPEG bytes into Base64

    encoded_image = base64.b64encode(
        jpeg_bytes
    ).decode("utf-8")



    return f"data:image/jpeg;base64,{encoded_image}"