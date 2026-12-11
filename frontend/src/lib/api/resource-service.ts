import type { Page } from "@/types/api"
import { api, type ApiClient, type QueryParams } from "./api-client"

/** Ukubwa wa ukurasa unaotumika kupakua orodha nzima kwa mara moja (kiwango cha juu cha API). */
export const FULL_LIST_PAGE_SIZE = 5000

/** Shughuli za CRUD kwa rasilimali moja ya API, mf. `new ResourceService<Church>("/churches/")`. */
export class ResourceService<T> {
  constructor(
    readonly endpoint: string,
    private readonly client: ApiClient = api,
  ) {}

  async list(params?: QueryParams): Promise<T[]> {
    const page = await this.client.get<Page<T>>(this.endpoint, { page_size: FULL_LIST_PAGE_SIZE, ...params })
    return page.results
  }

  page(params?: QueryParams): Promise<Page<T>> {
    return this.client.get<Page<T>>(this.endpoint, params)
  }

  get(id: number): Promise<T> {
    return this.client.get<T>(`${this.endpoint}${id}/`)
  }

  create(data: unknown): Promise<T> {
    return this.client.post<T>(this.endpoint, data)
  }

  update(id: number, data: unknown): Promise<T> {
    return this.client.patch<T>(`${this.endpoint}${id}/`, data)
  }

  remove(id: number): Promise<void> {
    return this.client.delete(`${this.endpoint}${id}/`)
  }
}
