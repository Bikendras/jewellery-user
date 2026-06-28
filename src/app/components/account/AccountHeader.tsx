export default function AccountHeader() {
  return (
    <header className="pb-8 md:pb-10 border-b border-secondary/10">
      {/* Top Label */}
      <p className="  tracking-[4px] text-sm text-text-secondary mb-4">
        Client Portal
      </p>

      {/* Heading Row */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        
        {/* Left */}
        <div>
          <h1 className="heading-font text-5xl sm:text-6xl md:text-7xl text-secondary leading-none">
            My Account
          </h1>

          <p className="mt-4 text-sm md:text-base text-text-secondary max-w-xl leading-7">
            Manage your orders, saved addresses, wishlist and private client preferences.
          </p>
        </div>

        {/* Right Badge */}
        <div className="self-start lg:self-end">
          <div className="px-5 h-12 rounded-full border border-secondary/15 bg-white flex items-center gap-3 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-secondary" />

            <span className="  tracking-[3px] text-sm text-secondary font-medium">
              Premier Member
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}