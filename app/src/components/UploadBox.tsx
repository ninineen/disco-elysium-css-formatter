import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { FORMATTER_COPY } from "../features/formatter/copy";

// .docx/.odt are zip files ("PK\x03\x04"); NUL bytes mean some other binary.
function looksBinary(text: string): boolean {
  return text.startsWith("PK\u0003\u0004") || text.slice(0, 4096).includes("\u0000");
}

export interface UploadBoxProps {
  onFile: (text: string) => void;
}

export default function UploadBox({ onFile }: UploadBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function readFile(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target?.result ?? "");
      if (looksBinary(text)) {
        setError(FORMATTER_COPY.intro.binaryFile);
        return;
      }
      setError(null);
      onFile(text);
    };
    reader.readAsText(file);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    inputRef.current?.click();
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    // Moving over a child fires dragleave on the box; ignore those.
    if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) return;
    setIsDragging(false);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) readFile(file);
  }

  function handlePaste(e: ReactClipboardEvent<HTMLDivElement>) {
    const text = e.clipboardData.getData("text");
    if (!text) return;
    e.preventDefault();
    onFile(text);
  }

  useEffect(() => {
    function handleWindowPaste(event: ClipboardEvent) {
      if (event.defaultPrevented) return;
      const text = event.clipboardData?.getData("text");
      if (!text) return;
      event.preventDefault();
      onFile(text);
    }

    window.addEventListener("paste", handleWindowPaste);
    return () => window.removeEventListener("paste", handleWindowPaste);
  }, [onFile]);

  return (
    <div
      className={isDragging ? "upload-box dragging" : "upload-box"}
      tabIndex={0}
      role="button"
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={handleDragLeave}
      onKeyDown={handleKeyDown}
      onDrop={handleDrop}
      onPaste={handlePaste}
    >
      <p className="upload-box-title">Drop your chapter HTML here</p>
      <p className="upload-box-subtitle">
        or click to choose a file, or paste HTML text (Ctrl/Cmd+V)
      </p>
      {error ? (
        <p className="upload-box-hint" role="alert">{error}</p>
      ) : (
        <p className="upload-box-hint">
          The file just needs to contain HTML markup — .html or .txt both work.
        </p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".html,.htm,.txt"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) readFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
