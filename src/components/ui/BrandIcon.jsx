import Image from 'next/image';

function BrandIcon({ className = 'h-11 w-11' }) {
  return (
    <Image
      src="/gullak-guru-icon.png"
      alt="Gullak Guru"
      width={860}
      height={860}
      className={className}
      priority
    />
  );
}

export default BrandIcon;
