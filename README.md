# Google Drive PDF Extractor

A set of tools to bypass Google Drive's "View Only" security and extract high-quality, printable PDFs directly from the browser. It reconstructs the hidden document fragments into a beautiful, formatted print-ready state.

## 1. Chrome Extension (Desktop)
The easiest way to use the extractor on a desktop computer.

### Installation
1. Download or clone this repository.
2. Open Google Chrome and go to `chrome://extensions/`.
3. Toggle on **Developer mode** in the top right corner.
4. Click **Load unpacked** and select the `extension/` folder inside this repository.

### Usage
1. Open a "View Only" PDF or document in Google Drive.
2. Click the puzzle piece icon in the top right of your browser and select **Google Drive PDF Extractor**.
3. Choose whether you want to **Rotate** the images and select your preferred **Paper Orientation** (Portrait, Landscape, or Auto).
4. Click **Extract & Print**. The extension will automatically scroll the document to load all pages, format them, and open the native print dialog perfectly scaled to A4 paper.

---

## 2. Mobile Bookmarklet (iPhone & Android)
Since mobile Safari and Chrome do not support extensions, this bookmarklet injects the exact same logic into your phone's browser.

### Installation & Usage
1. Open the `bookmarklet.txt` file and copy the JavaScript code block at the bottom.
2. On your phone's browser, create a new Bookmark for any page and name it "Extract PDF".
3. Edit the bookmark you just created, delete the URL, and paste the code block into the URL field.
4. Go to the protected Google Drive document on your phone.
5. Tap your URL bar, type "Extract PDF", and select the bookmark you created.
6. A popup will ask you two simple questions:
   - "Rotate images 90 degrees?"
   - "Print in Landscape mode?"
7. The script will run the extraction and open your phone's native "Save as PDF / Print" screen!

### Disclaimer
*This tool is intended for personal use to allow printing of authorized documents that have restrictive UI wrappers. Please respect the copyright of the original authors.*
