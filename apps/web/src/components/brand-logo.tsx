import Image from 'next/image';
export function BrandLogo({ dark = false }: { dark?: boolean }) {
  return (
    <Image
      className="brand-image"
      src={
        dark
          ? '/brand/public/brand/scholara-logo-dark.svg'
          : '/brand/scholara-logo.svg'
      }
      alt="Scholara"
      width={168}
      height={36}
      priority={!dark}
    />
  );
}
