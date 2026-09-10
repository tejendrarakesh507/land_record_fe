import { Badge, Input, Table, Td, Tr } from "@/components/ui";
import { ConfidenceBar } from "@/components/records/ConfidenceBar";
import { humanize } from "@/lib";
import type { BadgeTone } from "@/components/ui";
import type { FieldExtraction } from "@/api/records";

/** The 10 canonical fields — mirrors backend app/core/config.py FIELDS. */
const CANONICAL_FIELDS = [
  "owner_name", "survey_number", "khata_number", "area", "village", "tehsil",
  "district", "land_classification", "mutation_number", "registration_date",
] as const;

const SOURCE_TONES: Record<string, BadgeTone> = {
  ocr: "sky",
  regex: "violet",
  human: "emerald",
};

export interface FieldsTableProps {
  fields: Record<string, FieldExtraction> | null | undefined;
  /** Reviewer edit mode: values become editable inputs reporting through onChange. */
  editing?: boolean;
  onChange?: (name: string, value: string) => void;
}

export function FieldsTable({ fields, editing = false, onChange }: FieldsTableProps) {
  return (
    <Table head={["Field", "Value", "Confidence", "Source"]}>
      {CANONICAL_FIELDS.map((name) => {
        const field = fields?.[name];
        return (
          <Tr key={name}>
            <Td className="whitespace-nowrap font-medium text-ink-2">{humanize(name)}</Td>
            <Td className="min-w-56">
              {editing ? (
                <>
                  <Input
                    aria-label={humanize(name)}
                    defaultValue={field?.value ?? ""}
                    placeholder="—"
                    onChange={(e) => onChange?.(name, e.target.value)}
                  />
                  {field?.issue ? <p className="text-xs text-warn">{field.issue}</p> : null}
                </>
              ) : (
                <>
                  <span>{field?.value ?? "—"}</span>
                  {field?.issue ? <p className="text-xs text-warn">{field.issue}</p> : null}
                </>
              )}
            </Td>
            <Td className="w-44">
              <ConfidenceBar value={field?.confidence ?? null} />
            </Td>
            <Td>
              {field?.source ? (
                <Badge tone={SOURCE_TONES[field.source] ?? "slate"}>{field.source}</Badge>
              ) : (
                "—"
              )}
            </Td>
          </Tr>
        );
      })}
    </Table>
  );
}
