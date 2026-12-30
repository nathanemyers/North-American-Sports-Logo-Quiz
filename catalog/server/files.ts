import { randomUUID } from "node:crypto"
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises"
import { dirname, resolve, sep } from "node:path"

const FOLDERS = ["catalog", "public/logos", "src/data"]

/** Reads and saves the catalog's files, and nothing outside its folders. */
export class CatalogFiles {
  root: string

  constructor(root: string) {
    this.root = resolve(root)
  }

  path(name: string): string {
    const path = resolve(this.root, name)
    if (!FOLDERS.some((folder) => path.startsWith(resolve(this.root, folder) + sep))) {
      throw new Error(`Outside the catalog's folders: ${name}`)
    }
    return path
  }

  /** Returns null if the file does not exist. */
  async read(name: string): Promise<Buffer | null> {
    try {
      return await readFile(this.path(name))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null
      throw error
    }
  }

  async readJson<T>(name: string): Promise<T> {
    return JSON.parse(await readFile(this.path(name), "utf8")) as T
  }

  /** Writes a temporary file first, so a crash cannot leave half a file. */
  async save(name: string, data: string | Uint8Array): Promise<void> {
    const path = this.path(name)
    const temporary = `${path}.${randomUUID()}.tmp`
    await mkdir(dirname(path), { recursive: true })
    try {
      await writeFile(temporary, data, { flag: "wx" })
      await rename(temporary, path)
    } finally {
      await rm(temporary, { force: true })
    }
  }

  async saveJson(name: string, data: unknown): Promise<void> {
    await this.save(name, `${JSON.stringify(data, null, 2)}\n`)
  }

  async remove(name: string): Promise<void> {
    await rm(this.path(name), { force: true })
  }
}
