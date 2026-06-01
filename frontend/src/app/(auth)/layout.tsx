import { useBranding } from '../../context/BrandingContext';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen flex items-center justify-center bg-background overflow-hidden px-4 transition-colors duration-500">
      {/* Animated gradient orbs */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/30 blur-[100px] animate-blob mix-blend-multiply dark:mix-blend-screen" />
        <div className="absolute top-[20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/20 blur-[120px] animate-blob animation-delay-2000 mix-blend-multiply dark:mix-blend-screen" />
        <div className="absolute bottom-[-20%] left-[20%] w-[60%] h-[60%] rounded-full bg-violet-500/20 blur-[150px] animate-blob animation-delay-4000 mix-blend-multiply dark:mix-blend-screen" />
      </div>
      
      {/* Content wrapper */}
      <div className="relative z-10 w-full max-w-md animate-in fade-in zoom-in duration-500">
        {children}
      </div>
    </div>
  );
}
