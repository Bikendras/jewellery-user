import { Sparkles } from "lucide-react";

export default function BestsellerBadge() {
  return (
    <div className="absolute top-0 left-0 z-20 pointer-events-none select-none">
      <div
        className="
    inline-flex items-center gap-1.5
    px-3 py-2    
    text-white
    text-[12px]
    font-semibold
    tracking-[1.2px]   
    shadow-md
    rounded-br-2xl 
    backdrop-blur-sm
    bg-gradient-to-r
    from-primary
    to-secondary
  "
      >

        <span className="leading-none">Best Seller</span>
      </div>
    </div>
  );
}
