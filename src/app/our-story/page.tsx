"use client";

import Image from "next/image";
import Link from "next/link";
// import Loader from "@/components/common/Loader";
import { useGetHomeContentQuery } from "@/features/home/homeApi";

function isVideoUrl(url?: string): boolean {
  if (!url) return false;
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url);
}

export default function OurStoryPage() {
  const { data, isLoading } = useGetHomeContentQuery();

  // if (isLoading) return <Loader />;

  const story = data?.ourStory;

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-luxury text-4xl sm:text-5xl">{story?.title || "Our Story"}</h1>
      {story?.subtitle && <p className="mt-2 max-w-3xl text-[var(--color-muted-text)]">{story.subtitle}</p>}

      <div className="mt-8 grid gap-8 md:grid-cols-[1.1fr_1fr]">
        <div className="card-luxury rounded-xl p-6 sm:p-8">
          <p className="whitespace-pre-line text-sm leading-7 text-[var(--color-text)] sm:text-base">
            {story?.story || "Our story content is coming soon."}
          </p>
          {story?.stats && story.stats.length > 0 && (
            <div className="mt-8 grid grid-cols-2 gap-3">
              {story.stats.slice(0, 4).map((item) => (
                <div key={item.label} className="rounded-xl border border-[var(--color-border)] bg-white p-4">
                  <p className="text-xl font-semibold text-[var(--color-text)]">{item.value}</p>
                  <p className="mt-1 text-xs text-[var(--color-muted-text)]">{item.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="relative min-h-[320px] overflow-hidden rounded-xl border border-[var(--color-border)] bg-stone-100">
          {story?.image ? (
            isVideoUrl(story.image) ? (
              <video
                src={story.image}
                className="h-full w-full object-cover"
                autoPlay
                muted
                loop
                playsInline
                controls
              />
            ) : (
              <Image
                src={story.image}
                alt="Our story"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 40vw"
              />
            )
          ) : (
            <div className="grid h-full place-items-center text-sm text-[var(--color-muted-text)]">Story image unavailable</div>
          )}
        </div>
      </div>

      {story?.highlights && story.highlights.length > 0 && (
        <section className="mt-12">
          <h2 className="font-luxury text-3xl">Story Highlights</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {story.highlights.slice(0, 3).map((item) => (
              <article key={item.title} className="card-luxury overflow-hidden rounded-xl">
                <div className="relative h-40 overflow-hidden">
                  {item.image ? (
                    isVideoUrl(item.image) ? (
                      <video src={item.image} className="h-full w-full object-cover" muted loop playsInline controls />
                    ) : (
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 33vw"
                      />
                    )
                  ) : (
                    <div className="grid h-full place-items-center bg-stone-100 text-xs text-[var(--color-muted-text)]">
                      No image
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <p className="text-xs   tracking-[0.12em] text-[var(--color-gold)]">{item.category}</p>
                  <h3 className="mt-2 line-clamp-2 text-base font-semibold">{item.title}</h3>
                  {item.url && (
                    <Link href={item.url} className="mt-3 inline-block text-sm font-medium text-[var(--color-gold)]">
                      Read more
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
