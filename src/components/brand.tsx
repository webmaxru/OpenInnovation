import Image from "next/image";

export function BrandMark({ size = 36 }: { size?: number }) {
  const detail = size >= 48;
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 96 96"
      aria-hidden="true"
      focusable="false"
    >
      <rect className="brand-mark-tile" width="96" height="96" rx="22" />
      <path
        className="brand-contour"
        d="M9 19H20V46a28 28 0 0 0 56 0V19H87"
        fill="none"
        strokeWidth={detail ? 5 : 7.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {detail && (
        <path
          className="brand-contour"
          d="M32 19V46a16 16 0 0 0 32 0V19"
          fill="none"
          strokeOpacity=".55"
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}
      <path
        className="brand-plumb"
        d="M48 10V44"
        strokeWidth={detail ? 2.4 : 3.5}
        strokeLinecap="round"
      />
      <circle
        className="brand-sounding"
        cx="48"
        cy={detail ? 50 : 51}
        r={detail ? 6.5 : 8}
      />
    </svg>
  );
}

export function FjordScene() {
  return (
    <figure className="fjord-scene">
      <div className="fjord-photograph">
        <Image
          src="/brand/fjord-landscape.webp"
          alt="Still fjord water beneath green mountain walls, with a small red boathouse on the shore"
          fill
          sizes="(max-width: 800px) 640px, 1024px"
          preload
        />
      </div>
      <div className="submission-bridge">
        <div>
          <strong>Live workspace</strong>
          <span>Room to keep building</span>
        </div>
        <span className="bridge-arrow" aria-hidden="true">
          &rarr;
        </span>
        <div>
          <strong className="official-label">Official submission</strong>
          <span>Fixed for a fair review</span>
        </div>
      </div>
      <figcaption>
        Your work can evolve. Your submitted record stays put.
      </figcaption>
    </figure>
  );
}
