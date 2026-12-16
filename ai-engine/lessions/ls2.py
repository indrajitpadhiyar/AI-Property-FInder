import cv2
import numpy as np 

image = cv2.imread("../image/image.png")

if image is None:
    print("Image not found.")
else:
    resized_image = cv2.resize(image,(400,300))

    gray = cv2.cvtColor(resized_image, cv2.COLOR_BGR2GRAY)

    blurred = cv2.GaussianBlur(gray, (5, 5), 0)

    edges = cv2.Canny(blurred, 50, 150)
    print("Image loaded successfully.")


cv2.imshow("original room", edges)

cv2.waitKey(0)
cv2.destroyAllWindows()