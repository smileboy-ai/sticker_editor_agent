export {};

declare global {
  interface Window {
    larkApi?: {
      openLark: () => Promise<{ filePath: string; content: string } | null>;
      readLark: (filePath: string) => Promise<{ filePath: string; content: string } | null>;
      saveLark: (content: string, filePath?: string) => Promise<{ filePath: string } | null>;
      saveJson: (content: string, defaultName: string) => Promise<{ filePath: string } | null>;
      saveGif: (buffer: ArrayBuffer, defaultName: string) => Promise<{ filePath: string } | null>;
      openGif: () => Promise<{ filePath: string; buffer: ArrayBuffer; name: string } | null>;
      saveVideo: (buffer: ArrayBuffer, defaultName: string) => Promise<{ filePath: string } | null>;
    };
  }
}
