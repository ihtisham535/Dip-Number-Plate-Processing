import cv2 #Contouring aur Gaussian Blur
import numpy as np #Mathematical Transformations
import pytesseract #Data extraction
import csv  #File write
import os #file Check
import matplotlib.pyplot as plt #Gui
import time #Time Complexity
import sys #File check
from tkinter import Tk, Button, filedialog, Label, StringVar, Radiobutton, messagebox #GUI
from tkinter.ttk import Style #GUI

# Configure Tesseract path
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

# === Utility Functions ===
def order_points(pts): #ordering and sorting points
    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)] #minimum point of sum
    rect[2] = pts[np.argmax(s)] #maximum point of sum
    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]  #minimum point of difference
    rect[3] = pts[np.argmax(diff)] #maximum point of difference
    return rect

def four_point_transform(image, pts):#rectangular transformation
    rect = order_points(pts)
    (tl, tr, br, bl) = rect
    widthA = np.linalg.norm(br - bl) #linear algorithm for transformation
    widthB = np.linalg.norm(tr - tl)
    maxWidth = max(int(widthA), int(widthB))
    heightA = np.linalg.norm(tr - br)
    heightB = np.linalg.norm(tl - bl)
    maxHeight = max(int(heightA), int(heightB))
    dst = np.array([[0, 0], [maxWidth - 1, 0],
                    [maxWidth - 1, maxHeight - 1], [0, maxHeight - 1]], dtype="float32")
    M = cv2.getPerspectiveTransform(rect, dst)
    return cv2.warpPerspective(image, M, (maxWidth, maxHeight))#returning transformed image with max width and height

def preprocess_image(img): #data preprocessing for better working of algorithm
    img = cv2.resize(img, (800, int(img.shape[0] * (800 / img.shape[1])))) #resizing image to a more reasonable image
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) #converting to gray
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))#reduce noise through contrast limited Adaptive histogram equalization
    gray = clahe.apply(gray)# equalization
    bfilter = cv2.bilateralFilter(gray, 11, 17, 17) #reducing noise for image pre processing
    edged = cv2.Canny(bfilter, 30, 200)#canny edge detector filter for detecting edges
    return img, gray, edged

def find_plate_contour(edged, gray, original_img): #for applying contours to identify number plates
    contours, _ = cv2.findContours(edged.copy(), cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)# locating contours
    contours = sorted(contours, key=cv2.contourArea, reverse=True)[:30] #sorting all the contours
    for contour in contours:
        peri = cv2.arcLength(contour, True) #checking boundary
        approx = cv2.approxPolyDP(contour, 0.03 * peri, True) #approximation of contour area
        if len(approx) == 4:
            x, y, w, h = cv2.boundingRect(approx) #locating rectangular contours if approximation length is 4
            aspect_ratio = w / float(h) #defining aspect ratio by dividing width by height
            if 2 < aspect_ratio < 6 and w > 60 and h > 20:
                return approx #returning approxmated value if the ratio, width and height meet the criteria
    return None

#Extraction
def extract_plate_text(warped_plate):
    config = '--oem 3 --psm 7 -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    return pytesseract.image_to_string(warped_plate, config=config).strip()

def save_to_csv(text, csv_file="number_plate_text.csv"):
    file_exists = os.path.isfile(csv_file)
    with open(csv_file, mode='a', newline='') as file:
        writer = csv.writer(file)
        if not file_exists:
            writer.writerow(["Number Plate Text"])
        writer.writerow([text])

def visualize(img, title="Image"): # for displaying output using matplotlib
    plt.imshow(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    plt.title(title)
    plt.axis('off')
    plt.show()

#blurring
def blur_plate_on_original(image, contour): #for blurring
    mask = np.zeros_like(image)
    cv2.drawContours(mask, [contour], -1, (255, 255, 255), -1) #applying contours and mask in the image on number plate
    blurred = cv2.GaussianBlur(image, (51, 51), 0) #using gaussian blur technique to blur number plate
    out = np.where(mask == np.array([255, 255, 255]), blurred, image) #blurring the area where mask was applied(on plate)
    return out #returning the blurred area

# === Complexity Display ===
def display_complexities(start_time, image, edged, contour_count):
    time_taken = time.time() - start_time
    space_img = sys.getsizeof(image)
    space_edges = sys.getsizeof(edged)
    space_total = space_img + space_edges

    complexity_info = (
        f"⏱️ Time Taken: {time_taken:.3f} seconds\n"
        f"💾 Estimated Space Used: {space_total / 1024:.2f} KB\n"
        f"📈 Theoretical Complexities:\n"
        f"   - Time: O(n + m) where n = number of pixels, m = number of contours\n"
        f"   - Space: O(n) for image processing\n"
        f"   - Contours Checked: {contour_count}"
    )
    messagebox.showinfo("Performance & Complexity", complexity_info)

# === GUI FUNCTIONS ===
def process_image():
    img_path = filedialog.askopenfilename(title="Select an Image",
                                          filetypes=[("Image Files", "*.jpg *.jpeg *.png")])
    if not img_path:
        return

    start_time = time.time()

    original_img = cv2.imread(img_path)
    if original_img is None:
        messagebox.showerror("Error", "Failed to load image.")
        return

    img, gray, edged = preprocess_image(original_img)
    plate_contour = find_plate_contour(edged, gray, img)

    contour_count = 30  # as we sort top 30 contours in find_plate_contour

    if plate_contour is None:
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
        dilated = cv2.dilate(edged, kernel, iterations=1)
        plate_contour = find_plate_contour(dilated, gray, img)

    if plate_contour is not None:
        if action.get() == "extract":
            warped = four_point_transform(img, plate_contour.reshape(4, 2))
            cv2.imwrite("number_plate.jpg", warped)
            text = extract_plate_text(warped)
            save_to_csv(text)
            visualize(warped, "Extracted Plate")
            messagebox.showinfo("Success", f"Extracted Number Plate: {text}")

        elif action.get() == "blur":
            blurred_img = blur_plate_on_original(img, plate_contour)
            output_path = "car_with_blurred_plate.jpg"
            cv2.imwrite(output_path, blurred_img)
            visualize(blurred_img, "Blurred Number Plate")
            messagebox.showinfo("Success", f"Blurred image saved to {output_path}")

        # Show complexity info
        display_complexities(start_time, img, edged, contour_count)

    else:
        messagebox.showwarning("Detection Failed", "Number plate could not be detected.")

# === GUI SETUP ===
root = Tk()
root.title("Number Plate Processor")
root.geometry("400x300")
root.configure(bg="#f0f0f5")

style = Style()#styling
style.configure("TRadiobutton", font=("Segoe UI", 11))#radio button
style.configure("TButton", font=("Segoe UI", 11, "bold")) #button

# Header
header = Label(root, text="Number Plate Processor", font=("Segoe UI", 16, "bold"), fg="#003366", bg="#f0f0f5")
header.pack(pady=20)

# Action Selection
Label(root, text="Choose Action:", font=("Segoe UI", 12), bg="#f0f0f5").pack(pady=5)

action = StringVar(value="extract")
Radiobutton(root, text="Extract Plate Text", variable=action, value="extract", bg="#f0f0f5").pack()#radio button of extraction
Radiobutton(root, text="Blur Number Plate", variable=action, value="blur", bg="#f0f0f5").pack()#radio button of extraction

# Process Button
Button(root, text="Select and Process Image", command=process_image,
       bg="#003366", fg="white", padx=20, pady=8).pack(pady=30)#button after selecting operation

root.mainloop() #execution using gui
