export async function exportToPdf(
  elementId: string,
  filename: string
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error('找不到要导出的内容元素');
  }

  // 动态导入（仅客户端）
  const html2PDF = (await import('jspdf-html2canvas')).default;

  // 导出前临时移除滚动限制，确保截取完整内容
  const originalMaxHeight = element.style.maxHeight;
  const originalOverflow = element.style.overflow;
  element.style.maxHeight = 'none';
  element.style.overflow = 'visible';

  try {
    await html2PDF(element, {
      jsPDF: {
        unit: 'pt',
        format: 'a4',
      },
      html2canvas: {
        scale: 2,
        useCORS: true,
        scrollX: 0,
        scrollY: 0,
      },
      imageType: 'image/jpeg',
      imageQuality: 0.95,
      margin: {
        top: 40,
        right: 40,
        bottom: 40,
        left: 40,
      },
      output: `${filename}.pdf`,
    });
  } finally {
    // 恢复原始样式
    element.style.maxHeight = originalMaxHeight;
    element.style.overflow = originalOverflow;
  }
}
