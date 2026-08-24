document.getElementById('extractBtn').addEventListener('click', async () => {
    const rotate = document.getElementById('rotate').value === 'true';
    const orientation = document.getElementById('orientation').value;
    
    const statusEl = document.getElementById('status');
    statusEl.style.display = 'block';
    statusEl.style.color = '#059669';
    statusEl.innerText = 'Extracting... Please wait!';

    try {
        // Get the active tab
        let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        // Ensure we are on a Google Drive page
        if (!tab.url.includes("drive.google.com")) {
            statusEl.style.color = '#dc2626'; // Red
            statusEl.innerText = 'Error: Open a Google Drive document first.';
            return;
        }

        // Execute the content script in the current tab
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: extractPDF,
            args: [rotate, orientation] // Pass settings to script
        });
        
    } catch (error) {
        statusEl.style.color = '#dc2626';
        statusEl.innerText = 'Failed to run script. Refresh page.';
        console.error(error);
    }
});

// This function is injected securely into the Google Drive page
async function extractPDF(ROTATE_IMAGES, PAGE_ORIENTATION) {
    console.log("Starting PDF Extraction...");
    
    // Check if we already ran this. If so, remove the old print container.
    let existingContainer = document.getElementById('pdf-extractor-container');
    if (existingContainer) {
        existingContainer.remove();
    }
    
    // Auto-Scroll Logic (only scroll if the container is visible/exists)
    let scrollContainer = document.querySelector('.drive-viewer-paginated-scrollable') 
                       || document.querySelector('.ndfHFb-c4YZDc-Wrql6b') 
                       || window;
    
    let lastScrollTop = -1;
    let currentScrollTop = 0;
    
    while (true) {
        if (scrollContainer === window) {
            window.scrollBy(0, 1000);
            currentScrollTop = document.documentElement.scrollTop;
        } else {
            scrollContainer.scrollTop += 1000;
            currentScrollTop = scrollContainer.scrollTop;
        }
        
        await new Promise(r => setTimeout(r, 600)); 
        
        if (currentScrollTop === lastScrollTop) {
            break; 
        }
        lastScrollTop = currentScrollTop;
    }
    
    console.log("Finished scrolling. Extracting images...");

    let allDataURLs = [];
    let autoOrientation = 'portrait';
    let processedSrcs = new Set(); 

    document.querySelectorAll('img').forEach(img => {
        if (img.src && img.src.startsWith('blob:') && !processedSrcs.has(img.src)) {
            processedSrcs.add(img.src);
            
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
            
            if (allDataURLs.length === 0) {
                autoOrientation = canvas.width > canvas.height ? 'landscape' : 'portrait';
            }
            
            allDataURLs.push(canvas.toDataURL('image/png'));
        }
    });

    document.querySelectorAll('canvas').forEach(oldCanvas => {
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
            
            if (allDataURLs.length === 0) {
                autoOrientation = canvas.width > canvas.height ? 'landscape' : 'portrait';
            }
            
            let dataUrl = canvas.toDataURL('image/png');
            if (!processedSrcs.has(dataUrl)) {
                processedSrcs.add(dataUrl);
                allDataURLs.push(dataUrl);
            }
        }
    });

    // Instead of deleting the Google Drive UI (which breaks it for a second run), 
    // we simply hide everything that is currently on the page.
    Array.from(document.body.children).forEach(child => {
        child.style.display = 'none';
    });

    // Create a master container for our print images
    let printContainer = document.createElement('div');
    printContainer.id = 'pdf-extractor-container';
    document.body.appendChild(printContainer);

    let finalOrientation = PAGE_ORIENTATION === 'auto' ? autoOrientation : PAGE_ORIENTATION;
    
    let widthMM = finalOrientation === 'landscape' ? 297 : 210;
    let heightMM = finalOrientation === 'landscape' ? 210 : 297;

    let style = document.createElement('style');
    style.textContent = `
        @page { 
            size: A4 ${finalOrientation}; 
            margin: 0mm; 
        }
        body { 
            margin: 0; 
            padding: 0; 
            background: white; 
        }
        .print-page { 
            width: ${widthMM}mm; 
            height: ${heightMM}mm; 
            object-fit: contain; 
            display: block; 
            page-break-after: always;
            page-break-inside: avoid;
            margin: 0;
        }
    `;
    printContainer.appendChild(style);

    allDataURLs.forEach(src => {
        let newImg = document.createElement('img');
        newImg.src = src;
        newImg.className = 'print-page';
        printContainer.appendChild(newImg);
    });

    console.log("Ready! Auto-triggering print.");
    setTimeout(() => {
        window.print();
    }, 1000);
}
