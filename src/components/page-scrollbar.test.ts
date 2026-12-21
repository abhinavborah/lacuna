import { expect, it } from "vitest"
import { thumbGeometry } from "./page-scrollbar"

it("hides the thumb when the page does not scroll", () => {
  expect(thumbGeometry(800, 800, 0)).toBeNull()
})

it("sizes the thumb by the visible share and keeps a minimum", () => {
  expect(thumbGeometry(800, 1600, 0)).toEqual({ size: 400, y: 0 })
  expect(thumbGeometry(800, 100000, 0)?.size).toBe(32)
})

it("puts the thumb at the end of the track at the end of the page", () => {
  expect(thumbGeometry(800, 1600, 800)).toEqual({ size: 400, y: 400 })
  expect(thumbGeometry(800, 1600, 5000)?.y).toBe(400)
})
