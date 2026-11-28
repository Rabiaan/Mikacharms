import type { ReactNode } from "react";
import PageShell from "@/components/site/PageShell";

export interface ContentSection {
  heading: string;
  paragraphs: string[];
}

interface ContentPageProps {
  eyebrow: string;
  title: string;
  breadcrumb: string;
  description: string;
  sections: ContentSection[];
  children?: ReactNode;
}

export default function ContentPage({ eyebrow, title, breadcrumb, description, sections, children }: ContentPageProps) {
  return (
    <PageShell eyebrow={eyebrow} title={title} breadcrumb={breadcrumb} description={description}>
      {children ? <div className="mb-12">{children}</div> : null}
      <div className="space-y-12">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">{section.heading}</h2>
            <div className="mt-4 space-y-4 border-t border-[#E3DDD2] pt-4">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="font-sans text-sm leading-relaxed text-[#4A443C]">
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </PageShell>
  );
}
