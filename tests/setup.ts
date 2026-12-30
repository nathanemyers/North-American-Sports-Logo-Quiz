import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

afterEach(cleanup)

// jsdom has no scrolling. Some browsers return a promise from scrollTo, so this does too.
if (typeof window !== "undefined") window.scrollTo = async () => {}
