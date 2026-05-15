import React, { useRef } from 'react';
import Barcode from 'react-barcode';

type BarcodePrintSectionProps = {
  barcodeValue: string;
  format: string;
  onFormatChange: (format: string) => void;
};


const BarcodePrintSection: React.FC<BarcodePrintSectionProps> = ({
  barcodeValue,
  format,
}) => {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    if (!printRef.current) return;
    const printContents = printRef.current.innerHTML;
    const win = window.open('', '', 'height=400,width=600');
    if (!win) return;
    win.document.write('<html><head><title>Print Barcode</title></head><body>');
    win.document.write(printContents);
    win.document.write('</body></html>');
    win.document.close();
    win.print();
  };

  return (
    <div>
      <div ref={printRef}>
        <Barcode value={barcodeValue} format={format} />
      </div>
      <button
        type="button"
        onClick={handlePrint}
        className="mt-2 px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
      >
        Print Barcode
      </button>
    </div>
  );
};

export default BarcodePrintSection;