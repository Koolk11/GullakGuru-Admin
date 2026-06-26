import Image from 'next/image';
import { cn } from '../../utils/cn';

function BrandLogo({ className = 'w-56', withTagline = true }) {
  const src = withTagline ? '/gullak-guru-logo.png' : '/gullak-guru-icon.png';
  const width = withTagline ? 1290 : 860;
  const height = withTagline ? 1219 : 860;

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
