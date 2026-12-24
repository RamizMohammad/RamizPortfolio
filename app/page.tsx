import About from "@/components/home/About";
import Activity from "@/components/home/Activity";
import Awards from "@/components/home/Awards";
import Companies from "@/components/home/Companies";
import Architecture from "@/components/home/Architecture";
import Contact from "@/components/home/Contact";
import Experience from "@/components/home/Experience";
import Hero from "@/components/home/Hero";
import Moments from "@/components/home/Moments";
import { Papers, Patents } from "@/components/home/Publications";
import Running from "@/components/home/Running";
import Stack from "@/components/home/Stack";
import Work from "@/components/home/Work";
import { profile } from "@/content/profile";
import { JsonLd, personLd, websiteLd } from "@/lib/seo";

export default function Home() {
  return (
    <main id="main">
      <JsonLd data={{ "@type": "ProfilePage", "@id": `${profile.siteUrl}/#profile`, url: profile.siteUrl, isPartOf: { "@id": websiteLd["@id"] }, mainEntity: { "@id": personLd["@id"] } }} />
      <Hero />
      <About />
      <Moments />
      <Experience />
      <Work />
      <Architecture />
      <Stack />
      <Activity />
      <Running />
      <Awards />
      <Patents />
      <Papers />
      <Companies />
      <Contact />
    </main>
  );
}
