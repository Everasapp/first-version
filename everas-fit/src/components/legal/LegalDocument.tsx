import Link from "next/link";
import { Card } from "@/src/components/ui/Card";
import {
  LEGAL_LAST_REVIEWED,
  LEGAL_PENDING_NOTICE,
  LEGAL_PUBLICATION_STATUS,
  type LegalSection,
} from "@/src/content/legal";
import { PRODUCT } from "@/src/content/product";

type Props = {
  title: string;
  intro: string;
  sections: LegalSection[];
  otherHref: string;
  otherLabel: string;
};

export function LegalDocument({
  title,
  intro,
  sections,
  otherHref,
  otherLabel,
}: Props) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 lg:max-w-5xl">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--ef-text-secondary)]">
          {PRODUCT.name}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--ef-text)]">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ef-text-secondary)]">
          {intro}
        </p>
        <p className="mt-2 text-xs text-[var(--ef-text-secondary)]">
          Stato: {LEGAL_PUBLICATION_STATUS === "draft_pending_approval"
            ? "bozza tecnica in revisione"
            : LEGAL_PUBLICATION_STATUS}{" "}
          · aggiornamento {LEGAL_LAST_REVIEWED}
        </p>
      </div>

      <Card className="space-y-2 border-[rgb(248_113_113_/_35%)] p-4 ring-1 ring-[rgb(248_113_113_/_25%)]">
        <p className="text-sm font-semibold text-[var(--ef-text)]">
          Bozza — non ancora approvata
        </p>
        <p className="text-xs leading-relaxed text-[var(--ef-text-secondary)]">
          {LEGAL_PENDING_NOTICE}
        </p>
      </Card>

      {sections.map((section) => (
        <Card key={section.title} className="space-y-2 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-[var(--ef-text)]">
              {section.title}
            </h2>
            {section.pending ? (
              <span className="rounded-full border border-[rgb(248_113_113_/_40%)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--ef-error)]">
                Da confermare
              </span>
            ) : null}
          </div>
          {section.paragraphs.map((paragraph) => (
            <p
              key={paragraph}
              className="text-sm leading-relaxed text-[var(--ef-text-secondary)]"
            >
              {paragraph}
            </p>
          ))}
        </Card>
      ))}

      <p className="text-sm text-[var(--ef-text-secondary)]">
        Vedi anche{" "}
        <Link href={otherHref} className="font-semibold text-[var(--ef-primary)]">
          {otherLabel}
        </Link>
        .
      </p>
    </div>
  );
}
