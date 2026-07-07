import Image from 'next/image';
import { cn } from '../../utils/cn';

function BrandLogo({ className = 'w-48', withTagline = true }) {
  const src = withTagline ? '/gullak-guru-logo.png' : '/gullak-guru-icon.png';
  const width = 1254;
  const height = 1254;

  return (
    <Image
      src={src}
      alt="Gullak Guru"
      width={width}
      height={height}
      className={cn('h-auto', className)}
      priority
    />
  );
}

export default BrandLogo;
