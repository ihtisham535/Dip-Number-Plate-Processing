import argparse
import json
import os
from pathlib import Path

import cv2
import numpy as np
import pytesseract


tesseract_path = os.getenv('TESSERACT_PATH', r"C:\Program Files\Tesseract-OCR\tesseract.exe")
pytesseract.pytesseract.tesseract_cmd = tesseract_path


def order_points(pts):
    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]
    rect[2] = pts[np.argmax(s)]
    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]
    rect[3] = pts[np.argmax(diff)]
    return rect


def four_point_transform(image, pts):
    rect = order_points(pts)
    (tl, tr, br, bl) = rect
    width_a = np.linalg.norm(br - bl)
    width_b = np.linalg.norm(tr - tl)
    max_width = max(int(width_a), int(width_b))
    height_a = np.linalg.norm(tr - br)
    height_b = np.linalg.norm(tl - bl)
    max_height = max(int(height_a), int(height_b))
    dst = np.array([
        [0, 0],
        [max_width - 1, 0],
        [max_width - 1, max_height - 1],
        [0, max_height - 1],
    ], dtype="float32")
    matrix = cv2.getPerspectiveTransform(rect, dst)
    return cv2.warpPerspective(image, matrix, (max_width, max_height))


def preprocess_image(img):
    img = cv2.resize(img, (800, int(img.shape[0] * (800 / img.shape[1]))))
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
    gray = clahe.apply(gray)
    bfilter = cv2.bilateralFilter(gray, 11, 17, 17)
    edged = cv2.Canny(bfilter, 30, 200)
    return img, gray, edged


def find_plate_contour(edged):
    contours, _ = cv2.findContours(edged.copy(), cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
    contours = sorted(contours, key=cv2.contourArea, reverse=True)[:30]
    for contour in contours:
        peri = cv2.arcLength(contour, True)
        approx = cv2.approxPolyDP(contour, 0.03 * peri, True)
        if len(approx) == 4:
            x, y, w, h = cv2.boundingRect(approx)
            aspect_ratio = w / float(h)
            if 2 < aspect_ratio < 6 and w > 60 and h > 20:
                return approx
    return None


def extract_plate_text(warped_plate):
    config = '--oem 3 --psm 7 -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    return pytesseract.image_to_string(warped_plate, config=config).strip()


def blur_plate_on_original(image, contour):
    mask = np.zeros_like(image)
    cv2.drawContours(mask, [contour], -1, (255, 255, 255), -1)
    blurred = cv2.GaussianBlur(image, (51, 51), 0)
    return np.where(mask == np.array([255, 255, 255]), blurred, image)


def process_image(image_path, action, output_dir):
    original_img = cv2.imread(image_path)
    if original_img is None:
        raise ValueError('Failed to load image.')

    img, gray, edged = preprocess_image(original_img)
    plate_contour = find_plate_contour(edged)

    if plate_contour is None:
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
        dilated = cv2.dilate(edged, kernel, iterations=1)
        plate_contour = find_plate_contour(dilated)

    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    base_name = Path(image_path).stem

    if plate_contour is None:
        return {
            'detected': False,
            'action': action,
            'plate_text': '',
            'notes': 'Number plate could not be detected.',
            'processed_path': '',
            'processed_url': ''
        }

    if action == 'blur':
        blurred_img = blur_plate_on_original(img, plate_contour)
        output_file = output_dir / f'{base_name}_blurred.jpg'
        cv2.imwrite(str(output_file), blurred_img)
        return {
            'detected': True,
            'action': action,
            'plate_text': '',
            'notes': 'Blurred plate generated successfully.',
            'processed_path': str(output_file),
            'processed_url': f'/outputs/{output_file.name}'
        }

    warped = four_point_transform(img, plate_contour.reshape(4, 2))
    output_file = output_dir / f'{base_name}_plate.jpg'
    cv2.imwrite(str(output_file), warped)
    text = extract_plate_text(warped)
    return {
        'detected': True,
        'action': action,
        'plate_text': text,
        'notes': 'Plate extracted successfully.' if text else 'Plate detected, but OCR returned no text.',
        'processed_path': str(output_file),
        'processed_url': f'/outputs/{output_file.name}'
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--input', required=True)
    parser.add_argument('--action', choices=['extract', 'blur'], default='extract')
    parser.add_argument('--output-dir', required=True)
    args = parser.parse_args()

    try:
        result = process_image(args.input, args.action, args.output_dir)
        print(json.dumps(result))
    except Exception as exc:
        print(json.dumps({'error': str(exc)}))
        raise


if __name__ == '__main__':
    main()