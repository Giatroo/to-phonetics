declare module 'espeak-ng' {
  interface ESpeakInstance {
    FS: { readFile(path: string, options: { encoding: 'utf8' }): string }
  }
  export default function ESpeakNg(options: { arguments: string[] }): Promise<ESpeakInstance>
}
