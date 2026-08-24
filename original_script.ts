// --- CONFIGURATION ---
// Set this to true to rotate images 90 degrees, or false to keep them normal.
const ROTATE_IMAGES = false;
// Set this to 'portrait' or 'landscape' for the printed page orientation.
const PAGE_ORIENTATION = 'portrait';
// ---------------------

(async function run() {
    console.log("Starting Auto-Scroll... Please wait.");
    
    // 1. AUTO-SCROLL LOGIC
    // Find Google Drive's specific scrollable container, fallback to window
    let scrollContainer = document.querySelector('.drive-viewer-paginated-scrollable') 
                       || document.querySelector('.ndfHFb-c4YZDc-Wrql6b') 
                       || window;
    
    let lastScrollTop = -1;
    let currentScrollTop = 0;
    
    // Scroll down automatically to load all pages
    while (true) {
        if (scrollContainer === window) {
            window.scrollBy(0, 1000);
            currentScrollTop = document.documentElement.scrollTop;
        } else {
            scrollContainer.scrollTop += 1000;
            currentScrollTop = scrollContainer.scrollTop;
        }
        
        // Wait for lazy-loaded images to pop up
        await new Promise(r => setTimeout(r, 600)); 
        
        if (currentScrollTop === lastScrollTop) {
            break; // Reached the bottom
        }
        lastScrollTop = currentScrollTop;
    }
    
    console.log("Finished scrolling. Extracting images...");

    let allDataURLs = [];
    
    // 4. DUPLICATE FILTERING
    let processedSrcs = new Set(); 

    // Extract and process blob images
    document.querySelectorAll('img').forEach(img => {
        // Only process unique blob images
        if (img.src && img.src.startsWith('blob:') && !processedSrcs.has(img.src)) {
            processedSrcs.add(img.src);
            
            // Ignore tiny thumbnail icons
            if (img.naturalWidth < 200) return; 
            
            let width = img.naturalWidth || img.width || 800;
            let height = img.naturalHeight || img.height || 1100;
            
            let canvas = document.createElement('canvas');
            let ctx = canvas.getContext('2d');
            
            if (ROTATE_IMAGES) {
                canvas.width = height; 
                canvas.height = width;
                if (ctx) {
                    ctx.translate(canvas.width / 2, canvas.height / 2);
                    ctx.rotate(90 * Math.PI / 180);
                    ctx.drawImage(img, -width / 2, -height / 2, width, height);
                }
            } else {
                canvas.width = width;
                canvas.height = height;
                if (ctx) {
                    ctx.drawImage(img, 0, 0, width, height);
                }
            }
            
            // 3. BETTER QUALITY (PNG)
            allDataURLs.push(canvas.toDataURL('image/png'));
        }
    });

    // Extract canvases (if Drive used canvas for high-res text layers)
    document.querySelectorAll('canvas').forEach(oldCanvas => {
        // Ignore small UI canvases
        if (oldCanvas.width > 200 && oldCanvas.height > 200) { 
            let canvas = document.createElement('canvas');
            let ctx = canvas.getContext('2d');
            
            if (ROTATE_IMAGES) {
                canvas.width = oldCanvas.height;
                canvas.height = oldCanvas.width;
                if (ctx) {
                    ctx.translate(canvas.width / 2, canvas.height / 2);
                    ctx.rotate(90 * Math.PI / 180);
                    ctx.drawImage(oldCanvas, -oldCanvas.width / 2, -oldCanvas.height / 2, oldCanvas.width, oldCanvas.height);
                }
            } else {
                canvas.width = oldCanvas.width;
                canvas.height = oldCanvas.height;
                if (ctx) {
                    ctx.drawImage(oldCanvas, 0, 0, oldCanvas.width, oldCanvas.height);
                }
            }
            
            // Avoid duplicate canvas by checking the data URL itself
            let dataUrl = canvas.toDataURL('image/png');
            if (!processedSrcs.has(dataUrl)) {
                processedSrcs.add(dataUrl);
                allDataURLs.push(dataUrl);
            }
        }
    });

    // Erase the Google Drive UI safely
    while (document.body.firstChild) {
        document.body.removeChild(document.body.firstChild);
    }

    // Add strict CSS to force paper mode
    let style = document.createElement('style');
    style.textContent = `
        @page { 
            size: ${PAGE_ORIENTATION}; 
            margin: 0mm; 
        }
        body { 
            margin: 0; 
            padding: 0; 
            background: white; 
        }
        .print-page { 
            width: 100vw; 
            height: 100vh; 
            object-fit: contain; 
            display: block; 
            page-break-after: always;
            page-break-inside: avoid;
        }
    `;
    document.head.appendChild(style);

    // Paste the images back
    allDataURLs.forEach(src => {
        let newImg = document.createElement('img');
        newImg.src = src;
        newImg.className = 'print-page';
        document.body.appendChild(newImg);
    });

    console.log("Done! You can now press Ctrl + P to save this as a PDF.");

})();
