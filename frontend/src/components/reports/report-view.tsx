"use client";

import { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form-controls";
import { cn } from "@/lib/cn";
import { appConfig } from "@/lib/config";
import {
  formatDate,
  formatMoney,
  formatNumber,
  monthShortName,
  periodLabel,
  recordDateLabel,
} from "@/lib/format";
import {
  ChurchReport,
  type EvangelismTotals,
  type MoneyTotals,
} from "@/lib/reports/church-report";
import {
  PAGE_SIZES,
  REPORT_FONTS,
  reportPreferences,
  type PageOrientation,
  type PageSize,
  type ReportPreferences,
} from "@/lib/storage/report-preferences";
import type { Messages } from "@/i18n/sw";
import type { SessionUser } from "@/types/api";
import { useI18n } from "@/providers/language-provider";
import { ReportCustomizer } from "./report-customizer";

const pct = ChurchReport.percent;
const COLUMNS = 9;
const DASH = "—";

/** Ripoti rasmi iliyo tayari kuchapishwa (Print/PDF) au kupakuliwa kama CSV, yenye mwonekano unaoweza kubadilishwa. */
export function ReportView({
  report,
  user,
}: {
  report: ChurchReport;
  user: SessionUser;
}) {
  const { t } = useI18n();
  const r = t.reports;
  const defaultHeading = r.officialTitle(report.title.toUpperCase());
  const [heading, setHeading] = useState(defaultHeading);
  const [preferences, setPreferences] = useState<ReportPreferences>(() =>
    withSigner(reportPreferences.load(user.id), user, t),
  );
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => setHeading(defaultHeading), [defaultHeading]);

  const updatePreferences = (change: Partial<ReportPreferences>) => {
    const next = { ...preferences, ...change };
    setPreferences(next);
    setNotice(
      reportPreferences.save(user.id, next) ? null : r.signatureNotSaved,
    );
  };

  const downloadCsv = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([report.toCsv(t)], { type: "text/csv;charset=utf-8" }),
    );
    link.download = report.fileName(t);
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const theme = {
    "--rc": preferences.color,
    fontFamily: REPORT_FONTS[preferences.font],
  } as React.CSSProperties;

  return (
    <div className="space-y-4">
      <ReportCustomizer
        heading={heading}
        defaultHeading={defaultHeading}
        onHeadingChange={setHeading}
        preferences={preferences}
        onChange={updatePreferences}
        notice={notice}
      />

      <style>
        {printStyles(preferences.pageSize, preferences.orientation)}
      </style>

      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <Button variant="navy" onClick={() => window.print()}>
          <Printer /> {r.print}
        </Button>
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          {r.pageSize}
          <Select
            value={preferences.pageSize}
            onChange={(e) =>
              updatePreferences({ pageSize: e.target.value as PageSize })
            }
            className="w-28"
          >
            {(Object.keys(PAGE_SIZES) as PageSize[]).map((size) => (
              <option key={size} value={size}>
                {size === "letter"
                  ? "Letter"
                  : size === "legal"
                    ? "Legal"
                    : size}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          {r.orientation}
          <Select
            value={preferences.orientation}
            onChange={(e) =>
              updatePreferences({
                orientation: e.target.value as PageOrientation,
              })
            }
            className="w-32"
          >
            {(["portrait", "landscape"] as PageOrientation[]).map(
              (orientation) => (
                <option key={orientation} value={orientation}>
                  {r.orientations[orientation]}
                </option>
              ),
            )}
          </Select>
        </label>
        <Button
          variant="outline"
          onClick={downloadCsv}
          disabled={report.isEmpty}
        >
          <Download /> {r.downloadCsv}
        </Button>
      </div>

      {/* Fremu ya kuchapisha: safu tupu za juu/chini (thead/tfoot) zinajirudia kila ukurasa na kutoa pambizo,
          kwa kuwa @page haina pambizo (ili kivinjari kisiandike link/tarehe/namba za ukurasa). */}
      <table className="print-frame w-full">
        <thead className="hidden print:table-header-group">
          <tr>
            <td className="print-frame-space" />
          </tr>
        </thead>
        <tfoot className="hidden print:table-footer-group">
          <tr>
            <td className="print-frame-space" />
          </tr>
        </tfoot>
        <tbody>
          <tr>
            <td className="print-frame-body">
              <article
                style={theme}
                className="overflow-hidden rounded-lg border bg-white shadow-sm [print-color-adjust:exact] print:overflow-visible print:rounded-none print:border-0 print:shadow-none"
              >
                <header className="border-b-4 border-gold-400 bg-[var(--rc)] px-6 py-5 text-white">
                  <div className="flex items-center gap-4">
                    {preferences.logo ? (
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-white p-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={preferences.logo}
                          alt=""
                          className="max-h-full max-w-full object-contain"
                        />
                      </span>
                    ) : (
                      <BrandLogo className="h-12 w-12 shrink-0 rounded-full bg-white p-1" />
                    )}
                    <div className="min-w-0">
                      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-gold-300">
                        {preferences.orgName.trim() || appConfig.name}
                      </p>
                      <h2 className="text-lg font-bold leading-tight sm:text-xl">
                        {heading}
                      </h2>
                      <p className="mt-1 text-xs text-white/75">
                        {r.meta(
                          report.period,
                          formatDate(),
                          preferences.signerName || user.username,
                        )}
                      </p>
                    </div>
                  </div>
                </header>

                <div className="space-y-6 p-4 sm:p-6">
                  {report.isEmpty ? (
                    <p className="py-8 text-center text-muted-foreground">
                      {r.empty}
                    </p>
                  ) : (
                    <>
                      <ReportTable report={report} t={t} />
                      <Signatures preferences={preferences} t={t} />
                    </>
                  )}
                </div>
              </article>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** Ukubwa na mkao wa karatasi, ukubwa wa maandishi, na pambizo za ndani za kila ukurasa wakati wa kuchapisha. */
function printStyles(size: PageSize, orientation: PageOrientation): string {
  const narrow = size === "A5" && orientation === "portrait";
  const fontPx =
    PAGE_SIZES[size].fontPx + (orientation === "landscape" ? 1 : 0);
  return `
@media print {
  @page { size: ${size} ${orientation}; margin: 0; }
  html { font-size: ${fontPx}px; }
  .print-frame { border-collapse: collapse; }
  .print-frame-space { height: 10mm; padding: 0; }
  .print-frame-body { padding: 0 10mm; vertical-align: top; }
  .report-table { min-width: 0 !important; }
  .report-table th, .report-table td { padding: 0.25rem 0.4rem !important; }
  ${narrow ? ".report-table th, .report-table td { white-space: normal !important; }" : ""}
}`;
}

/** Jina na cheo vya anayesaini vinaanza na vya mtumiaji aliyeingia, mpaka avibadilishe. */
function withSigner(
  preferences: ReportPreferences,
  user: SessionUser,
  t: Messages,
): ReportPreferences {
  return {
    ...preferences,
    signerName: preferences.signerName || user.full_name || user.username,
    signerTitle: preferences.signerTitle || t.roles[user.role],
  };
}

/** Taarifa zote kwenye jedwali moja; kila sehemu ina kichwa kidogo ndani ya jedwali. */
function ReportTable({ report, t }: { report: ChurchReport; t: Messages }) {
  const r = t.reports;
  const money = report.moneyTotals;
  const people = report.evangelismTotals;
  const months = report.byMonth;
  const types = report.byType;
  const mitaa = report.byMtaa;
  const ranking = report.churchRanking;
  const highlights = buildHighlights(report, t);
  const maxMonth = Math.max(1, ...months.map((m) => m.amount));
  const letters = "ABCDEFGH";
  let section = 0;
  const next = () => letters[section++];

  return (
    <div className="scrollbar-thin overflow-x-auto rounded-md border border-[color-mix(in_srgb,var(--rc)_25%,white)] print:overflow-visible">
      <table className="report-table tabular w-full min-w-[900px] border-collapse text-[0.8125rem]">
        <thead className="bg-[var(--rc)] text-white">
          <tr>
            {[
              r.item,
              r.offerings,
              r.share,
              t.fields.church,
              t.fields.jimbo,
              r.baptizedShort,
              r.convertedShort,
              r.visitedShort,
              r.supportedShort,
            ].map((header, index) => (
              <th
                key={index}
                className={cn(
                  "whitespace-nowrap px-3 py-2 text-xs font-semibold",
                  index === 0 ? "text-left" : "text-right",
                )}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          <SectionRow letter={next()} title={r.summary} />
          <DataRow
            label={<strong>{r.periodTotal}</strong>}
            money={money}
            share={100}
            people={people}
            strong
          />
          <NoteRow>
            {r.summaryInfo(
              formatNumber(ranking.length),
              formatNumber(mitaa.length),
              formatNumber(months.length),
            )}
          </NoteRow>

          {highlights.length > 0 && (
            <>
              <SectionRow letter={next()} title={r.highlights} />
              {highlights.map((text) => (
                <NoteRow key={text} bullet>
                  {text}
                </NoteRow>
              ))}
            </>
          )}

          {months.length > 0 && (
            <>
              <SectionRow letter={next()} title={r.byMonth} />
              {months.map((m) => (
                <DataRow
                  key={`${m.year}-${m.month}`}
                  label={
                    <span className="flex items-center gap-3">
                      <span className="w-16 shrink-0">
                        {monthShortName(m.month)} {m.year}
                      </span>
                      <span className="h-1.5 w-28 rounded-full bg-slate-100">
                        <span
                          className="block h-1.5 rounded-full bg-[var(--rc)]"
                          style={{
                            width: `${Math.max(2, Math.round((m.amount / maxMonth) * 100))}%`,
                          }}
                        />
                      </span>
                    </span>
                  }
                  money={m}
                  share={pct(m.amount, money.amount)}
                  people={m}
                />
              ))}
            </>
          )}

          {types.length > 0 && (
            <>
              <SectionRow letter={next()} title={r.byType} />
              {types.map(([name, v]) => (
                <DataRow
                  key={name}
                  label={name}
                  money={v}
                  share={pct(v.amount, money.amount)}
                />
              ))}
            </>
          )}

          {mitaa.length > 1 && (
            <>
              <SectionRow letter={next()} title={r.byMtaa} />
              {mitaa.map((m) => (
                <DataRow
                  key={m.name}
                  label={
                    <>
                      {m.name}{" "}
                      <span className="text-xs text-muted-foreground">
                        ({r.churchesCount(m.churches)})
                      </span>
                    </>
                  }
                  money={m}
                  share={pct(m.amount, money.amount)}
                  people={m}
                />
              ))}
            </>
          )}

          <SectionRow letter={next()} title={r.byChurch} />
          {ranking.map((c, index) => (
            <DataRow
              key={c.name}
              label={
                <>
                  <span className="mr-1.5 text-muted-foreground">
                    {index + 1}.
                  </span>
                  {c.name}
                  <span className="ml-1.5 text-xs text-muted-foreground">
                    · {c.mtaa}
                  </span>
                </>
              }
              money={c}
              share={pct(c.amount, money.amount)}
              people={c}
            />
          ))}

          {report.evangelism.length > 0 && (
            <>
              <SectionRow letter={next()} title={r.evangelismByMonth} />
              {[...report.evangelism]
                .sort((a, b) =>
                  (b.record_date ?? `${b.year}-${b.month}`).localeCompare(
                    a.record_date ?? `${a.year}-${a.month}`,
                  ),
                )
                .map((record) => (
                  <DataRow
                    key={record.id}
                    label={
                      <>
                        <span className="mr-2 whitespace-nowrap text-muted-foreground">
                          {recordDateLabel(record)}
                        </span>
                        {record.church_name}
                        {record.comments && (
                          <span className="block text-xs text-muted-foreground">
                            {record.comments}
                          </span>
                        )}
                      </>
                    }
                    people={record}
                  />
                ))}
            </>
          )}
        </tbody>

        <tfoot>
          <DataRow
            label={<strong>{t.common.totalUpper}</strong>}
            money={money}
            share={100}
            people={people}
            total
          />
        </tfoot>
      </table>
    </div>
  );
}

function SectionRow({ letter, title }: { letter: string; title: string }) {
  return (
    <tr className="break-after-avoid">
      <td
        colSpan={COLUMNS}
        className="border-y border-[color-mix(in_srgb,var(--rc)_20%,white)] bg-[color-mix(in_srgb,var(--rc)_8%,white)] px-3 py-1.5"
      >
        <span className="flex items-center gap-2 text-[0.6875rem] font-bold uppercase tracking-wider text-[var(--rc)]">
          <span className="flex h-4 w-4 items-center justify-center rounded-sm bg-[var(--rc)] text-[0.625rem] text-white">
            {letter}
          </span>
          {title}
        </span>
      </td>
    </tr>
  );
}

function NoteRow({
  children,
  bullet,
}: {
  children: React.ReactNode;
  bullet?: boolean;
}) {
  return (
    <tr className="border-b border-slate-100">
      <td
        colSpan={COLUMNS}
        className="px-3 py-1.5 text-[0.8125rem] text-slate-700"
      >
        <span className="flex gap-2">
          {bullet && (
            <span className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" />
          )}
          <span>{children}</span>
        </span>
      </td>
    </tr>
  );
}

function DataRow({
  label,
  money,
  share,
  people,
  strong,
  total,
}: {
  label: React.ReactNode;
  money?: MoneyTotals;
  share?: number;
  people?: EvangelismTotals;
  strong?: boolean;
  total?: boolean;
}) {
  const cells = [
    money ? formatMoney(money.amount) : DASH,
    share !== undefined ? `${share}%` : DASH,
    money ? formatMoney(money.church) : DASH,
    money ? formatMoney(money.field) : DASH,
    ...(people
      ? [
          people.baptized,
          people.converted,
          people.visited,
          people.supported,
        ].map(formatNumber)
      : [DASH, DASH, DASH, DASH]),
  ];
  return (
    <tr
      className={cn(
        "border-b border-slate-100",
        total
          ? "border-t-2 border-t-[var(--rc)] bg-[color-mix(in_srgb,var(--rc)_10%,white)] font-semibold text-[var(--rc)]"
          : "even:bg-slate-50/60",
        strong && "font-semibold",
      )}
    >
      <td className="px-3 py-1.5">{label}</td>
      {cells.map((cell, index) => (
        <td
          key={index}
          className={cn(
            "whitespace-nowrap px-3 py-1.5 text-right",
            cell === DASH && "text-slate-300",
            index === 0 && cell !== DASH && "font-semibold",
          )}
        >
          {cell}
        </td>
      ))}
    </tr>
  );
}

function Signatures({
  preferences,
  t,
}: {
  preferences: ReportPreferences;
  t: Messages;
}) {
  const r = t.reports;
  const mine = (
    <SignatureLine
      image={preferences.signature}
      caption={r.preparerSignature}
      name={preferences.signerName}
      title={preferences.signerTitle}
    />
  );
  const leader = <SignatureLine caption={r.leaderSignature} />;

  if (preferences.signaturePosition === "center") {
    return <section className="flex justify-center pt-6">{mine}</section>;
  }
  return (
    <section className="grid grid-cols-2 gap-10 pt-6">
      {preferences.signaturePosition === "left" ? (
        <>
          {mine}
          {leader}
        </>
      ) : (
        <>
          {leader}
          {mine}
        </>
      )}
    </section>
  );
}

function SignatureLine({
  image,
  caption,
  name,
  title,
}: {
  image?: string | null;
  caption: string;
  name?: string;
  title?: string;
}) {
  return (
    <div className="flex w-full max-w-xs flex-col items-center justify-self-center text-center text-sm">
      <div className="flex h-20 w-full items-end justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {image && (
          <img
            src={image}
            alt={caption}
            className="max-h-20 max-w-full object-contain"
          />
        )}
      </div>
      <div className="w-full border-t border-[var(--rc)] pt-1.5">
        {name && <p className="font-semibold text-[var(--rc)]">{name}</p>}
        {title && <p className="text-xs text-muted-foreground">{title}</p>}
        <p className="text-xs text-muted-foreground">{caption}</p>
      </div>
    </div>
  );
}

/** Mambo muhimu yanayokokotolewa kutoka kwenye takwimu za ripoti. */
function buildHighlights(report: ChurchReport, t: Messages): string[] {
  const r = t.reports;
  const money = report.moneyTotals;
  const people = report.evangelismTotals;
  const months = report.byMonth;
  const types = report.byType;
  const ranking = report.churchRanking;
  const highlights: string[] = [];
  if (months.length > 0 && money.amount > 0) {
    highlights.push(r.avgPerMonth(formatMoney(money.amount / months.length)));
    const best = months.reduce((top, m) => (m.amount > top.amount ? m : top));
    highlights.push(
      r.bestMonth(periodLabel(best.month, best.year), formatMoney(best.amount)),
    );
    const first = months.find((m) => m.amount > 0);
    const last = [...months].reverse().find((m) => m.amount > 0);
    if (first && last && first !== last)
      highlights.push(r.growth(pct(last.amount - first.amount, first.amount)));
  }
  if (types.length > 0 && money.amount > 0) {
    const [name, top] = types.reduce((best, entry) =>
      entry[1].amount > best[1].amount ? entry : best,
    );
    highlights.push(r.topType(name, pct(top.amount, money.amount)));
  }
  if (ranking.length > 1 && ranking[0].amount > 0) {
    highlights.push(
      r.topChurch(
        ranking[0].name,
        formatMoney(ranking[0].amount),
        pct(ranking[0].amount, money.amount),
      ),
    );
  }
  if (report.evangelism.length > 0) {
    highlights.push(
      r.souls(
        formatNumber(people.converted),
        formatNumber(people.baptized),
        formatNumber(people.visited),
      ),
    );
  }
  return highlights;
}
