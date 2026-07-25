interface GoogleMapProps {
  address: string;
  label?: string;
}

export default function GoogleMap({ address, label = "新址位置" }: GoogleMapProps) {
  const encodedAddress = encodeURIComponent(address);
  const mapSrc = `https://maps.google.com/maps?q=${encodedAddress}&output=embed&hl=zh-TW`;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="p-6 pb-4">
        <h2 className="text-lg font-bold text-gray-900">{label}</h2>
        <p className="text-sm text-gray-500 mt-1">{address}</p>
      </div>
      <div className="relative w-full h-72 sm:h-80">
        <iframe
          title={`${label} - ${address}`}
          src={mapSrc}
          className="absolute inset-0 w-full h-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
      <div className="p-4 border-t border-gray-50">
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-medium text-accent hover:text-accent-dark transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
            />
          </svg>
          在 Google Maps 中開啟
        </a>
      </div>
    </div>
  );
}
