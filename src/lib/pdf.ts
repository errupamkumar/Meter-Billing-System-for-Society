/**
 * Element → A4 PDF download. Uses html2canvas-pro (understands the oklab/oklch colours Tailwind 4
 * emits; the html2canvas bundled in html2pdf.js did not, so v1-style export failed after the
 * upgrade) and jsPDF. Tall elements are split across pages.
 */
export async function downloadElementAsPdf(element: HTMLElement, fileName: string) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')]);

  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: '#ffffff',
    useCORS: true,
    logging: false,
    windowWidth: Math.max(element.scrollWidth, 900),
  });

  const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait' });
  const margin = 28;
  const pageWidth = pdf.internal.pageSize.getWidth() - margin * 2;
  const pageHeight = pdf.internal.pageSize.getHeight() - margin * 2;
  const scale = pageWidth / canvas.width;
  const sliceHeightPx = Math.floor(pageHeight / scale);

  for (let y = 0, page = 0; y < canvas.height; y += sliceHeightPx, page++) {
    const h = Math.min(sliceHeightPx, canvas.height - y);
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = h;
    slice.getContext('2d')!.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
    if (page > 0) pdf.addPage();
    pdf.addImage(slice.toDataURL('image/jpeg', 0.95), 'JPEG', margin, margin, pageWidth, h * scale);
  }

  pdf.save(fileName);
}
