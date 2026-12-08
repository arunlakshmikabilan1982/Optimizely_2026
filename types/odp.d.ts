export { };

declare global {
  interface Window {
    zaius?: {
      event: (
        eventType: string,
        properties?: Record<string, any>
      ) => void;
      VUID?: string;
    };
  }
}