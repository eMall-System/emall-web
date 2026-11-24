'use client';

import { useEffect, useState } from 'react';
import { Download, ExternalLink, FileWarning } from 'lucide-react';
import { UploadedDocument } from '@/lib/authTypes';

function base64ToBlob(base64: string, contentType: string): Blob {
  const bytes = atob(base64);
  const buffer = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) buffer[i] = bytes.charCodeAt(i);
  return new Blob([buffer], { type: contentType });
}

// Renders one uploaded document inline: PDFs in an iframe, images as <img>.
// Uses a blob: URL rather than a data: URL because browsers block data: PDFs in iframes.
export default function DocumentViewer({ doc }: { doc: UploadedDocument }) {
  const [url, setUrl] = useState<string | null>(null);

  // Created and revoked in the same effect so Strict Mode's double-run can't leave a revoked URL.
  useEffect(() => {
    if (!doc.content) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(base64ToBlob(doc.content, doc.contentType));
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [doc.content, doc.contentType]);

  const isPdf = doc.contentType === 'application/pdf';
  const isImage = doc.contentType.startsWith('image/');

  return (
    <div className="border rounded-lg overflow-hidden bg-white">
      <div className="flex items-center justify-between px-3 py-2 bg-gray-50 border-b text-sm">
        <span className="font-medium text-gray-900">{doc.docType}</span>
        {url && (
          <div className="flex items-center gap-3">
            <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-gray-600 hover:text-gray-900">
              <ExternalLink className="h-3.5 w-3.5" /> Open
            </a>
            <a href={url} download={doc.fileName} className="flex items-center gap-1 text-gray-600 hover:text-gray-900">
              <Download className="h-3.5 w-3.5" /> Download
            </a>
          </div>
        )}
      </div>

      {!url ? (
        <div className="flex items-center gap-2 p-6 text-sm text-gray-500">
          <FileWarning className="h-5 w-5 text-amber-500" />
          The file for this document could not be found in storage.
        </div>
      ) : isPdf ? (
        <iframe src={url} title={doc.docType} className="w-full h-[480px]" />
      ) : isImage ? (
        <img src={url} alt={doc.docType} className="max-h-[480px] w-full object-contain bg-gray-100" />
      ) : (
        <p className="p-6 text-sm text-gray-500">Preview not available - use Download to view {doc.fileName}.</p>
      )}
    </div>
  );
}
