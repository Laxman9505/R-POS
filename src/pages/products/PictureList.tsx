import { useRef, useState } from "react";
import { Button, TextField } from "../../components/form-items";
import { SectionError } from "./bits";
import { lineKey, MAX_PICTURES, type ImageDraft } from "./model";

type PictureListProps = {
  title: string;
  tip: string;
  images: ImageDraft[];
  error?: string;
  onChange: (images: ImageDraft[]) => void;
};

const PICTURE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 2000;
const SHRINK_ABOVE_BYTES = 1.5 * 1024 * 1024;

type ReadPicture = { base64: string; preview: string };

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Choose a PNG, JPG, GIF, or WEBP picture."));
    image.src = source;
  });
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Choose a PNG, JPG, GIF, or WEBP picture."));
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(file);
  });
}

async function readPicture(file: File): Promise<ReadPicture> {
  if (!PICTURE_TYPES.includes(file.type)) {
    throw new Error("Choose a PNG, JPG, GIF, or WEBP picture.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Each picture must be 15MB or smaller.");
  }

  let result = await readAsDataUrl(file);
  const image = await loadImage(result);
  const longest = Math.max(image.width, image.height);
  if (longest > MAX_SIDE || file.size > SHRINK_ABOVE_BYTES) {
    const scale = Math.min(1, MAX_SIDE / longest);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("The picture could not be prepared. Try another picture.");
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL("image/webp", 0.9);
    result = webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.9);
  }

  const comma = result.indexOf(",");
  const base64 = comma >= 0 ? result.slice(comma + 1) : result;
  if (base64.length > (MAX_UPLOAD_BYTES * 4) / 3) {
    throw new Error("Each picture must be 5MB or smaller.");
  }
  return { base64, preview: result };
}

export function PictureList({ title, tip, images, error, onChange }: PictureListProps) {
  const input = useRef<HTMLInputElement>(null);
  const [readError, setReadError] = useState("");
  const [reading, setReading] = useState(false);

  function update(key: string, patch: Partial<ImageDraft>) {
    onChange(images.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  async function choose(files: FileList | null) {
    const chosen = Array.from(files || []);
    if (chosen.length === 0) {
      return;
    }
    if (images.length + chosen.length > MAX_PICTURES) {
      setReadError(`Add ${MAX_PICTURES} pictures or fewer.`);
      return;
    }
    setReading(true);
    setReadError("");
    const added: ImageDraft[] = [];
    try {
      for (const file of chosen) {
        const picture = await readPicture(file);
        added.push({
          key: lineKey(),
          url: "",
          fileKey: "",
          imageBase64: picture.base64,
          fileName: file.name || "picture",
          preview: picture.preview,
          sortOrder: String(images.length + added.length),
        });
      }
      onChange([...images, ...added]);
    } catch (problem) {
      setReadError(problem instanceof Error ? problem.message : "Choose a PNG, JPG, GIF, or WEBP picture.");
      if (added.length > 0) {
        onChange([...images, ...added]);
      }
    } finally {
      setReading(false);
    }
  }

  return (
    <>
      <p className="form-section">{title}</p>
      <p className="calc-line">{tip}</p>
      <SectionError message={error || readError} />
      {images.map((image, index) => {
        const uploaded = Boolean(image.imageBase64 || image.fileKey);
        const shown = image.preview || (uploaded ? "" : image.url.trim());
        return (
          <div className="line-card" key={image.key}>
            <div className="line-card-head">
              <p className="form-section">Picture {index + 1}</p>
              <button type="button" className="text-btn" onClick={() => onChange(images.filter((item) => item.key !== image.key))}>
                Remove
              </button>
            </div>
            <div className="picture-row">
              {shown ? <img className="picture-preview" src={shown} alt="" /> : <span className="picture-preview picture-empty">No preview</span>}
              <div className="form">
                {uploaded ? (
                  <p className="calc-line">{image.imageBase64 ? `New upload · ${image.fileName}` : "Uploaded picture"}</p>
                ) : (
                  <TextField
                    label="Picture address"
                    placeholder="https://"
                    tip="A link to a picture stored somewhere else."
                    value={image.url}
                    maxLength={2000}
                    onChange={(url) => update(image.key, { url })}
                  />
                )}
                <TextField label="Order" placeholder="0" tip="Lower numbers are shown first." value={image.sortOrder} onChange={(sortOrder) => update(image.key, { sortOrder })} />
              </div>
            </div>
          </div>
        );
      })}
      <div className="logo-actions">
        <Button variant="secondary" loading={reading} disabled={images.length >= MAX_PICTURES} onClick={() => input.current?.click()}>
          Upload pictures
        </Button>
        <input
          ref={input}
          hidden
          type="file"
          multiple
          accept="image/png,image/jpeg,image/gif,image/webp"
          onChange={(event) => {
            void choose(event.target.files);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          className="text-btn"
          disabled={images.length >= MAX_PICTURES}
          onClick={() =>
            onChange([...images, { key: lineKey(), url: "", fileKey: "", imageBase64: "", fileName: "", preview: "", sortOrder: String(images.length) }])
          }
        >
          Add picture link
        </button>
      </div>
    </>
  );
}
