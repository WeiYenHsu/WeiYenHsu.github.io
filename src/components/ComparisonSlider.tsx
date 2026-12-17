import { useState } from 'preact/hooks';

interface Props {
  beforeSrc: string;
  afterSrc: string;
  beforeAlt: string;
  afterAlt: string;
  beforeLabel?: string;
  afterLabel?: string;
  caption?: string;
}

export default function ComparisonSlider({
  beforeSrc,
  afterSrc,
  beforeAlt,
  afterAlt,
  beforeLabel = 'Input',
  afterLabel = 'Restored',
  caption,
}: Props) {
  const [position, setPosition] = useState(50);

  return (
    <figure class="academic-card space-y-3">
      <div class="relative w-full overflow-hidden rounded-lg border select-none" style={{ borderColor: 'var(--color-border)' }}>
        <img
          src={afterSrc}
          alt={afterAlt}
          class="block w-full h-auto object-contain"
          loading="lazy"
        />
        <div
          class="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <img
            src={beforeSrc}
            alt={beforeAlt}
            class="block w-full h-auto object-contain"
            loading="lazy"
          />
        </div>
        <div
          class="absolute top-0 bottom-0 w-0.5 pointer-events-none"
          style={{ left: `${position}%`, backgroundColor: 'var(--color-accent)' }}
        />
        <span
          class="absolute top-3 left-3 text-xs font-bold px-2.5 py-1 rounded-full"
          style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-on-primary)' }}
        >
          {beforeLabel}
        </span>
        <span
          class="absolute top-3 right-3 text-xs font-bold px-2.5 py-1 rounded-full"
          style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-on-accent)' }}
        >
          {afterLabel}
        </span>
      </div>

      <div class="flex items-center gap-3">
        <label for="comparison-range" class="text-xs font-bold shrink-0" style={{ color: 'var(--color-heading)' }}>
          Compare ({position}%)
        </label>
        <input
          id="comparison-range"
          type="range"
          min={0}
          max={100}
          value={position}
          onInput={(e) => setPosition(Number((e.target as HTMLInputElement).value))}
          class="w-full accent-[#8A6A1F] cursor-pointer"
        />
      </div>

      {caption && (
        <figcaption class="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
