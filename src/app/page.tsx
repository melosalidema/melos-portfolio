import type { Metadata } from "next";
import { InteractiveInkHero } from "@/components/sections/InteractiveInkHero";
import { Work } from "@/components/sections/Work";
import { About } from "@/components/sections/About";
import { Experience } from "@/components/sections/Experience";
import { Skills } from "@/components/sections/Skills";
import { Education } from "@/components/sections/Education";
import { Contact } from "@/components/sections/Contact";
import { site } from "@/content/site";
import { SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  url: `${SITE_URL}/`,
  image: `${SITE_URL}/og.png`,
  jobTitle: site.role,
  email: site.email,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Pozheran",
    addressRegion: "Kosovo",
  },
  sameAs: [site.links.github, site.links.linkedin, site.links.instagram],
  knowsAbout: ["TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "Prisma"],
};

export default function Home() {
  return (
    <main id="main" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <InteractiveInkHero />
      <Work />
      <About />
      <Experience />
      <Skills />
      <Education />
      <Contact />
    </main>
  );
}
