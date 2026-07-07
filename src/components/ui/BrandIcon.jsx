import Image from 'next/image';

function BrandIcon({ className = 'h-10 w-10' }) {
  return (
    <Image
      src="/gullak-guru-icon.png"
      alt="Gullak Guru"
      width={1254}
      height={1254}
      className={className}
      priority
    />
  );
}

export default BrandIcon;
