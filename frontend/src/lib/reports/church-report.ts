import type { Messages } from "@/i18n/sw"
import { appConfig } from "@/lib/config"
import type { EvangelismRecord, Offering, OfferingType } from "@/types/api"

export interface MoneyTotals {
  amount: number
  church: number
  field: number
}

export interface EvangelismTotals {
  baptized: number
  converted: number
  visited: number
  supported: number
}

export interface ChurchRow extends MoneyTotals, EvangelismTotals {
  name: string
  mtaa: string
}

const emptyMoney = (): MoneyTotals => ({ amount: 0, church: 0, field: 0 })
const emptyEvangelism = (): EvangelismTotals => ({ baptized: 0, converted: 0, visited: 0, supported: 0 })

/** Ripoti rasmi ya kipindi: inakokotoa jumla, matoleo kwa aina na mchanganuo kwa kila kanisa. */
export class ChurchReport {
  constructor(
    readonly title: string,
    readonly period: string,
    readonly evangelism: EvangelismRecord[],
    readonly offerings: Offering[],
    private readonly offeringTypes: OfferingType[],
  ) {}

  get isEmpty(): boolean {
    return this.offerings.length === 0 && this.evangelism.length === 0
  }

  get moneyTotals(): MoneyTotals {
    return this.offerings.reduce(addOffering, emptyMoney())
  }

  get evangelismTotals(): EvangelismTotals {
    return this.evangelism.reduce(addEvangelism, emptyEvangelism())
  }

  /** Matoleo kwa aina, kwa mpangilio wa aina kwenye Mipangilio. */
  get byType(): [string, MoneyTotals][] {
    const totals = new Map<string, MoneyTotals>()
    this.offerings.forEach((o) => totals.set(o.offering_type_name, addOffering(totals.get(o.offering_type_name) ?? emptyMoney(), o)))
    const order = this.offeringTypes.map((t) => t.name)
    return [...totals.entries()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
  }

  get byChurch(): ChurchRow[] {
    const rows = new Map<string, ChurchRow>()
    const row = (name: string, mtaa: string) => {
      if (!rows.has(name)) rows.set(name, { name, mtaa, ...emptyMoney(), ...emptyEvangelism() })
      return rows.get(name)!
    }
    this.offerings.forEach((offering) => {
      const current = row(offering.church_name, offering.mtaa_name)
      Object.assign(current, addOffering(current, offering))
    })
    this.evangelism.forEach((record) => {
      const current = row(record.church_name, record.mtaa_name)
      Object.assign(current, addEvangelism(current, record))
    })
    return [...rows.values()].sort((a, b) => a.name.localeCompare(b.name))
  }

  /** CSV inayofunguka kwenye Excel (UTF-8 BOM), kwa lugha ya `t`. */
  toCsv(t: Messages): string {
    const money = this.moneyTotals
    const people = this.evangelismTotals
    const e = t.evangelism
    const o = t.offerings
    const lines: (string | number)[][] = [
      [appConfig.name, this.title, this.period],
      [],
      [t.fields.church, t.fields.mtaa, o.title, o.churchShare, o.fieldShare, e.baptized, e.converted, e.visited, e.supported],
      ...this.byChurch.map((c) => [c.name, c.mtaa, c.amount, c.church, c.field, c.baptized, c.converted, c.visited, c.supported]),
      [t.common.totalUpper, "", money.amount, money.church, money.field, people.baptized, people.converted, people.visited, people.supported],
      [],
      [o.typeInput, t.fields.amount, o.churchShare, o.fieldShare],
      ...this.byType.map(([name, v]) => [name, v.amount, v.church, v.field]),
    ]
    const csv = lines.map((line) => line.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n")
    return `﻿${csv}`
  }

  fileName(t: Messages): string {
    return `${t.reports.filePrefix}-${this.title.replace(/[^\w]+/g, "-")}-${this.period.replace(/\s+/g, "-")}.csv`
  }
}

function addOffering(totals: MoneyTotals, offering: Offering): MoneyTotals {
  return {
    amount: totals.amount + Number(offering.amount),
    church: totals.church + Number(offering.church_share),
    field: totals.field + Number(offering.field_share),
  }
}

function addEvangelism(totals: EvangelismTotals, record: EvangelismRecord): EvangelismTotals {
  return {
    baptized: totals.baptized + record.baptized,
    converted: totals.converted + record.converted,
    visited: totals.visited + record.visited,
    supported: totals.supported + record.supported,
  }
}
