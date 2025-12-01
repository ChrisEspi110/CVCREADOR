// PDF Export functionality using html2canvas + jsPDF directly

const pdfExport = {
    /**
     * Export CV to PDF using html2canvas + jsPDF
     * @param {HTMLElement} element - The CV element to export
     * @param {string} filename - The filename for the PDF
     */
    async exportToPDF(element, filename = 'mi-cv.pdf') {
        try {
            utils.showNotification('Generando PDF...', 'info');
            
            // Get the cv-container element
            const cvContainer = element.querySelector('.cv-container');
            if (!cvContainer) {
                throw new Error('No se encontró el contenedor del CV');
            }
            
            // Store original styles
            const originalStyles = {
                container: {
                    width: cvContainer.style.width,
                    maxWidth: cvContainer.style.maxWidth,
                    height: cvContainer.style.height,
                    maxHeight: cvContainer.style.maxHeight,
                    margin: cvContainer.style.margin,
                    aspectRatio: cvContainer.style.aspectRatio
                },
                sidebar: {},
                main: {}
            };
            
            // Hide action buttons
            const itemsToHide = cvContainer.querySelectorAll('.item-actions');
            itemsToHide.forEach(el => el.style.display = 'none');
            
            // Remove editable styles
            const editableElements = cvContainer.querySelectorAll('[contenteditable]');
            editableElements.forEach(el => {
                el.style.outline = 'none';
                el.style.background = 'transparent';
            });
            
            // Set exact A4 dimensions (210mm x 297mm)
            cvContainer.style.width = '210mm';
            cvContainer.style.maxWidth = '210mm';
            cvContainer.style.height = '297mm';
            cvContainer.style.maxHeight = '297mm';
            cvContainer.style.margin = '0';
            cvContainer.style.aspectRatio = 'none';
            cvContainer.style.boxSizing = 'border-box';
            cvContainer.style.overflow = 'hidden';
            
            // Set column heights and ensure content fits
            const sidebar = cvContainer.querySelector('.cv-sidebar');
            const main = cvContainer.querySelector('.cv-main');
            
            if (sidebar) {
                originalStyles.sidebar = {
                    height: sidebar.style.height,
                    maxHeight: sidebar.style.maxHeight,
                    overflow: sidebar.style.overflow,
                    padding: sidebar.style.padding
                };
                sidebar.style.height = '297mm';
                sidebar.style.maxHeight = '297mm';
                sidebar.style.overflow = 'hidden';
                sidebar.style.padding = '25px 20px';
                sidebar.style.boxSizing = 'border-box';
            }
            
            if (main) {
                originalStyles.main = {
                    height: main.style.height,
                    maxHeight: main.style.maxHeight,
                    overflow: main.style.overflow,
                    padding: main.style.padding
                };
                main.style.height = '297mm';
                main.style.maxHeight = '297mm';
                main.style.overflow = 'hidden';
                main.style.padding = '25px 20px';
                main.style.boxSizing = 'border-box';
            }
            
            // Reduce font sizes slightly for PDF to ensure everything fits
            const style = document.createElement('style');
            style.id = 'pdf-export-styles';
            style.textContent = `
                .cv-container {
                    font-size: 0.9em !important;
                }
                .cv-section {
                    margin-bottom: 15px !important;
                }
                .cv-experience-item,
                .cv-education-item {
                    margin-bottom: 12px !important;
                    padding-bottom: 8px !important;
                }
            `;
            document.head.appendChild(style);
            
            // Wait for layout to update
            await new Promise(resolve => setTimeout(resolve, 500));
            cvContainer.offsetHeight; // Force reflow
            
            // Calculate A4 dimensions in pixels (96 DPI)
            const mmToPx = 3.779527559;
            const a4WidthPx = 210 * mmToPx;  // ~794px
            const a4HeightPx = 297 * mmToPx; // ~1123px
            
            console.log('Exporting CV with dimensions:', a4WidthPx, 'x', a4HeightPx);
            
            // Use html2canvas to capture the element
            const canvas = await html2canvas(cvContainer, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff',
                width: a4WidthPx,
                height: a4HeightPx,
                windowWidth: a4WidthPx,
                windowHeight: a4HeightPx,
                x: 0,
                y: 0,
                scrollX: 0,
                scrollY: 0,
                allowTaint: false,
                letterRendering: true,
                onclone: (clonedDoc) => {
                    // Ensure styles are applied in the cloned document
                    const clonedContainer = clonedDoc.querySelector('.cv-container');
                    if (clonedContainer) {
                        clonedContainer.style.width = '210mm';
                        clonedContainer.style.height = '297mm';
                    }
                }
            });
            
            // Get image data
            const imgData = canvas.toDataURL('image/jpeg', 0.98);
            
            // Create PDF using jsPDF
            const pdf = new window.jspdf.jsPDF({
                unit: 'mm',
                format: [210, 297],
                orientation: 'portrait',
                compress: true
            });
            
            // Add image to PDF - ocupar toda la página sin márgenes
            pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
            
            // Save PDF
            pdf.save(filename);
            
            // Restore original styles
            Object.keys(originalStyles.container).forEach(key => {
                cvContainer.style[key] = originalStyles.container[key] || '';
            });
            
            if (sidebar && originalStyles.sidebar) {
                Object.keys(originalStyles.sidebar).forEach(key => {
                    sidebar.style[key] = originalStyles.sidebar[key] || '';
                });
            }
            
            if (main && originalStyles.main) {
                Object.keys(originalStyles.main).forEach(key => {
                    main.style[key] = originalStyles.main[key] || '';
                });
            }
            
            // Remove temporary PDF styles
            const pdfStyles = document.getElementById('pdf-export-styles');
            if (pdfStyles) {
                pdfStyles.remove();
            }
            
            itemsToHide.forEach(el => el.style.display = '');
            editableElements.forEach(el => {
                el.style.outline = '';
                el.style.background = '';
            });
            
            utils.showNotification('PDF generado exitosamente', 'success');
            
            return { success: true };
        } catch (error) {
            console.error('Error generando PDF:', error);
            utils.showNotification('Error al generar el PDF: ' + error.message, 'error');
            return { success: false, error: error.message };
        }
    },

    /**
     * Get optimal filename from CV title
     * @param {string} title - CV title
     * @returns {string} - Sanitized filename
     */
    getFilename(title) {
        if (!title || title.trim() === '') {
            return 'mi-cv.pdf';
        }
        
        // Sanitize filename
        const sanitized = title
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '') // Remove accents
            .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
            .replace(/\s+/g, '-') // Replace spaces with hyphens
            .replace(/-+/g, '-') // Replace multiple hyphens with single
            .trim();
        
        return `${sanitized || 'mi-cv'}.pdf`;
    }
};

// Export for use in other files
window.pdfExport = pdfExport;
