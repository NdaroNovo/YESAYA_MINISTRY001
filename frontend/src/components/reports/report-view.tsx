"use client"

import { Download, Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDate, formatMoney, formatNumber, periodLabel } from "@/lib/format"
import type { ChurchReport } from "@/lib/reports/church-report"
import { appConfig } from "@/lib/config"
import { useI18n } from "@/providers/language-provider"

/** Ripoti iliyo tayari kuchapishwa (Print/PDF) au kupakuliwa kama CSV. */
export function ReportView({ report, preparedBy }: { report: ChurchReport; preparedBy: string }) {
  const { t } = useI18n()
  const r = t.reports
  const e = t.evangelism
  const money = report.moneyTotals
  const people = report.evangelismTotals
  const churches = report.byChurch

  const downloadCsv = () => {
    const link = document.createElement("a")
    link.href = URL.createObjectURL(new Blob([report.toCsv(t)], { type: "text/csv;charset=utf-8" }))
    link.download = report.fileName(t)
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button variant="navy" onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" /> {r.print}
        </Button>
        <Button variant="outline" onClick={downloadCsv} disabled={report.isEmpty}>
          <Download className="mr-2 h-4 w-4" /> {r.downloadCsv}
        </Button>
      </div>

      <Card className="print:border-0 print:shadow-none">
        <CardHeader className="border-b text-center">
          <p className="text-xs font-semibold tracking-widest text-gold-700">{appConfig.name}</p>
          <CardTitle className="text-xl">{r.officialTitle(report.title.toUpperCase())}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {r.meta(report.period, formatDate(), preparedBy)}
          </p>
        </CardHeader>
        <CardContent className="space-y-6 p-4 sm:p-6">
          {report.isEmpty ? (
            <p className="py-8 text-center text-muted-foreground">{r.empty}</p>
          ) : (
            <>
              <ReportSection title={r.summary}>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <TotalBox label={t.offerings.total} value={formatMoney(money.amount)} />
                  <TotalBox label={t.offerings.churchShare} value={formatMoney(money.church)} />
                  <TotalBox label={t.offerings.fieldShare} value={formatMoney(money.field)} />
                  <TotalBox label={e.baptized} value={formatNumber(people.baptized)} />
                  <TotalBox label={e.converted} value={formatNumber(people.converted)} />
                  <TotalBox label={e.visited} value={formatNumber(people.visited)} />
                  <TotalBox label={e.supported} value={formatNumber(people.supported)} />
                  <TotalBox label={r.churchesReporting} value={formatNumber(churches.length)} />
                </div>
              </ReportSection>

              {report.byType.length > 0 && (
                <ReportSection title={r.byType}>
                  <ReportTable headers={[r.type, t.fields.amount, t.fields.church, t.fields.jimbo]} textColumns={1} minWidth="480px">
                    {report.byType.map(([name, v]) => (
                      <tr key={name} className="border-b">
                        <td className="px-3 py-2">{name}</td>
                        <Num>{formatMoney(v.amount)}</Num>
                        <Num>{formatMoney(v.church)}</Num>
                        <Num>{formatMoney(v.field)}</Num>
                      </tr>
                    ))}
                    <tr className="bg-muted/60 font-semibold">
                      <td className="px-3 py-2">{t.common.totalUpper}</td>
                      <Num>{formatMoney(money.amount)}</Num>
                      <Num>{formatMoney(money.church)}</Num>
                      <Num>{formatMoney(money.field)}</Num>
                    </tr>
                  </ReportTable>
                </ReportSection>
              )}

              <ReportSection title={r.byChurch}>
                <ReportTable
                  headers={[
                    t.fields.church,
                    t.fields.mtaa,
                    r.offerings,
                    t.fields.church,
                    t.fields.jimbo,
                    r.baptizedShort,
                    r.convertedShort,
                    r.visitedShort,
                    r.supportedShort,
                  ]}
                  textColumns={2}
                  minWidth="720px"
                >
                  {churches.map((c) => (
                    <tr key={c.name} className="border-b">
                      <td className="px-3 py-2">{c.name}</td>
                      <td className="px-3 py-2">{c.mtaa}</td>
                      <Num>{formatMoney(c.amount)}</Num>
                      <Num>{formatMoney(c.church)}</Num>
                      <Num>{formatMoney(c.field)}</Num>
                      <Num>{formatNumber(c.baptized)}</Num>
                      <Num>{formatNumber(c.converted)}</Num>
                      <Num>{formatNumber(c.visited)}</Num>
                      <Num>{formatNumber(c.supported)}</Num>
                    </tr>
                  ))}
                </ReportTable>
              </ReportSection>

              {report.evangelism.length > 0 && (
                <ReportSection title={r.evangelismByMonth}>
                  <ReportTable headers={[
                      t.fields.period,
                      t.fields.church,
                      r.baptizedShort,
                      r.convertedShort,
                      r.visitedShort,
                      r.supportedShort,
                    ]} textColumns={2} minWidth="560px">
                    {report.evangelism.map((record) => (
                      <tr key={record.id} className="border-b">
                        <td className="px-3 py-2">{periodLabel(record.month, record.year)}</td>
                        <td className="px-3 py-2">{record.church_name}</td>
                        <Num>{record.baptized}</Num>
                        <Num>{record.converted}</Num>
                        <Num>{record.visited}</Num>
                        <Num>{record.supported}</Num>
                      </tr>
                    ))}
                  </ReportTable>
                </ReportSection>
              )}

              <section className="grid grid-cols-2 gap-8 pt-8 text-sm">
                <div className="border-t pt-2 text-center text-muted-foreground">{r.preparerSignature}</div>
                <div className="border-t pt-2 text-center text-muted-foreground">{r.leaderSignature}</div>
              </section>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function ReportSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 font-semibold text-navy">{title}</h3>
      {children}
    </section>
  )
}

/** Jedwali la ripoti: safu `textColumns` za kwanza ni maandishi (kushoto), zilizobaki ni namba (kulia). */
function ReportTable({
  headers,
  textColumns,
  minWidth,
  children,
}: {
  headers: string[]
  textColumns: number
  minWidth: string
  children: React.ReactNode
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border text-sm" style={{ minWidth }}>
        <thead className="bg-navy text-white">
          <tr>
            {headers.map((header, index) => (
              <th
                key={`${header}-${index}`}
                className={`px-3 py-2 ${index < textColumns ? "text-left" : "text-right"}`}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

function Num({ children }: { children: React.ReactNode }) {
  return <td className="px-3 py-2 text-right">{children}</td>
}

function TotalBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-bold text-navy">{value}</p>
    </div>
  )
}
