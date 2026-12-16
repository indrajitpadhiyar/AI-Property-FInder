import cv2
import numpy as np


image = cv2.imread("../image/image.png")


if image is None:
    print("Image not found.")
else:
    resized_image = cv2.resize(image,(800,900))
    gray_image = cv2.cvtColor(resized_image, cv2.COLOR_BGR2HSV_FULL)
    blur_image = cv2.GaussianBlur(gray_image, (5, 5), 1)
    print("Image loaded successfully.")

# cv2.imshow("Grayscale Room", blur_image)
# cv2.imshow("blure Room", resized_image)
cv2.imshow("Gray Room", gray_image)
# cv2.imshow("original room", image)
    
cv2.waitKey(0)
cv2.destroyAllWindows()