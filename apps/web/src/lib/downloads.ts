function sanitizeFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "briefready-export"
  );
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadMarkdown(content: string, baseName: string): void {
  downloadTextFile(content, `${sanitizeFilename(baseName)}.md`, "text/markdown;charset=utf-8");
}

export function downloadJson(data: unknown, baseName: string): void {
  downloadTextFile(
    JSON.stringify(data, null, 2),
    `${sanitizeFilename(baseName)}.json`,
    "application/json;charset=utf-8"
  );
}
