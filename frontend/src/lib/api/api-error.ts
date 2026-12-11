/** Kosa lililorudishwa na API (status code + body). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly data: unknown,
  ) {
    super(`API error ${status}`)
    this.name = "ApiError"
  }
}

/** Server haikufikiwa kabisa (mtandao umekatika au server imezimwa). */
export class NetworkError extends Error {
  constructor() {
    super("Haiwezi kufikia server.")
    this.name = "NetworkError"
  }
}
