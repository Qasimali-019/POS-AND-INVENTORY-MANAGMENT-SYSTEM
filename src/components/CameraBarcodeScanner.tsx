// CameraBarcodeScanner.tsx
import React from 'react';
import QrBarcodeScanner from 'react-qr-barcode-scanner';

interface CameraBarcodeScannerProps {
  onDetected: (value: string) => void;
  onClose: () => void;
}

const CameraBarcodeScanner: React.FC<CameraBarcodeScannerProps> = ({ onDetected, onClose }) => (
  <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
    <div className="bg-white p-6 rounded-lg shadow-lg">
      <button onClick={onClose} className="mb-2 text-red-500">Close</button>
      <div style={{ width: 400 }}>
        <QrBarcodeScanner
          onUpdate={(err, result) => {
            if (result) onDetected(result.getText());
          }}
          facingMode="environment"
        />
      </div>
s    </div>
  </div>
);

export default CameraBarcodeScanner;