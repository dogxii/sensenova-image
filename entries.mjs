// SenseNova image generation and editing for OhMyGame (https://token.sensenova.cn).
// The engine injects the API key only on requests to token.sensenova.cn; this module only writes the placeholder.
const BASE = "https://token.sensenova.cn/v1/images";
const KEY = { authorization: "Bearer {{secret:apiKey}}" };

const ALL_RATIOS = ["1:1", "3:2", "2:3", "4:3", "3:4", "4:5", "5:4", "16:9", "9:16", "21:9"];
const PRO_RATIOS = ["1:1", "3:2", "2:3", "4:3", "3:4", "16:9", "9:16", "21:9"];
const DEFAULT_MODEL = "sensenova-u1.6-lite";

const MODELS = {
  "sensenova-u1.6-lite": {
    title: "SenseNova U1.6 Lite",
    description: "Text-to-image and editing, native 2K/4K output, up to 5 reference images.",
    sizes: {
      "2K": { "1:1": "2048x2048", "3:2": "2496x1664", "2:3": "1664x2496", "4:3": "2304x1728", "3:4": "1728x2304", "4:5": "1824x2272", "5:4": "2272x1824", "16:9": "2720x1536", "9:16": "1536x2720", "21:9": "3072x1312" },
      "4K": { "1:1": "4096x4096", "3:2": "3840x2560", "2:3": "2560x3840", "4:3": "3584x2688", "3:4": "2688x3584", "4:5": "2688x3360", "5:4": "3360x2688", "16:9": "4096x2304", "9:16": "2304x4096", "21:9": "3584x1536" },
    },
  },
  "sensenova-u1-pro": {
    title: "SenseNova U1 Pro",
    description: "High-quality text-to-image and editing with 2K/4K output, up to 5 reference images.",
    sizes: {
      "2K": { "1:1": "2048x2048", "3:2": "2496x1664", "2:3": "1664x2496", "4:3": "2304x1728", "3:4": "1728x2304", "16:9": "2720x1536", "9:16": "1536x2720", "21:9": "3072x1312" },
      "4K": { "1:1": "4096x4096", "3:2": "3840x2560", "2:3": "2560x3840", "4:3": "4096x3072", "3:4": "3072x4096", "16:9": "4096x2304", "9:16": "2304x4096", "21:9": "3584x1536" },
    },
  },
  "sensenova-u1-fast": {
    title: "SenseNova U1 Fast",
    description: "Infographic generation with fixed 2K ratios. Reference images are not supported.",
    sizes: {
      "2K": { "1:1": "2048x2048", "3:2": "2496x1664", "2:3": "1664x2496", "4:3": "2368x1760", "3:4": "1760x2368", "4:5": "1824x2272", "5:4": "2272x1824", "16:9": "2752x1536", "9:16": "1536x2752", "21:9": "3072x1376" },
    },
  },
};

function imageType(bytes, file = "") {
  const b = Buffer.from(bytes.buffer, bytes.byteOffset, Math.min(bytes.byteLength, 12));
  if (b.length >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { ext: "png", mime: "image/png" };
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return { ext: "webp", mime: "image/webp" };
  if (b.length >= 4 && b.toString("ascii", 0, 4) === "GIF8") return { ext: "gif", mime: "image/gif" };
  if (/\.png$/i.test(file)) return { ext: "png", mime: "image/png" };
  if (/\.jpe?g$/i.test(file)) return { ext: "jpg", mime: "image/jpeg" };
  if (/\.webp$/i.test(file)) return { ext: "webp", mime: "image/webp" };
  if (/\.gif$/i.test(file)) return { ext: "gif", mime: "image/gif" };
  return null;
}

function detail(error, fallback) {
  if (typeof error === "string" && error.trim()) return error.trim().slice(0, 500);
  if (error && typeof error === "object") {
    if (typeof error.message === "string" && error.message.trim()) return error.message.trim().slice(0, 500);
    if (typeof error.code === "string" && error.code.trim()) return error.code.trim().slice(0, 500);
  }
  return fallback;
}

async function readResponse(response) {
  const text = await response.text();
  let answer;
  try {
    answer = JSON.parse(text);
  } catch {
    answer = undefined;
  }
  return {
    answer,
    message: detail(answer?.error ?? answer?.message, `SenseNova answered HTTP ${response.status}`),
  };
}

async function toDataUrl(host, file) {
  const bytes = await host.read(file);
  const type = imageType(bytes, file);
  if (!type) throw new Error(`Unsupported reference image format for ${file || "file"}: use PNG, JPEG, or WebP.`);
  return `data:${type.mime};base64,${Buffer.from(bytes).toString("base64")}`;
}

export default [
  {
    name: "image",
    summary: "Generate or edit an image with SenseTime SenseNova",
    description:
      "U1.6 Lite (2K/4K, 10 aspect ratios, up to 5 reference images), U1 Pro (2K/4K, 8 aspect ratios, up to 5 reference images), and U1 Fast (2K infographics, no reference images). Passing --images calls the /edits endpoint; otherwise /generations.",
    risk: "paid",
    scope: "project",
    provides: "image",
    positional: ["prompt"],
    input: {
      type: "object",
      properties: {
        prompt: { type: "string", minLength: 1, description: "Image prompt describing what to generate or edit" },
        model: {
          anyOf: Object.entries(MODELS).map(([id, spec]) => ({
            const: id,
            title: spec.title,
            description: spec.description,
          })),
          default: DEFAULT_MODEL,
        },
        resolution: {
          enum: ["2K", "4K"],
          default: "2K",
          description: "Output resolution (U1 Fast supports 2K only; defaults to 2K)",
        },
        aspectRatio: {
          enum: ALL_RATIOS,
          default: "1:1",
          description: "Aspect ratio (U1 Pro excludes 4:5 and 5:4; defaults to 1:1)",
        },
        images: {
          type: "array",
          items: { type: "string", minLength: 1 },
          minItems: 1,
          maxItems: 5,
          description: "Project-relative reference images for editing (up to 5 for U1.6 Lite and U1 Pro; not supported by U1 Fast)",
        },
      },
      allOf: [
        {
          if: { properties: { model: { const: "sensenova-u1-pro" } }, required: ["model"] },
          then: { properties: { aspectRatio: { enum: PRO_RATIOS } } },
        },
        {
          if: { properties: { model: { const: "sensenova-u1-fast" } }, required: ["model"] },
          then: { properties: { resolution: { enum: ["2K"] }, images: { maxItems: 0 } } },
        },
      ],
      required: ["prompt"],
    },
    examples: [
      {
        input: { prompt: "A 2K cyberpunk city illustration at dusk", model: "sensenova-u1.6-lite", resolution: "2K", aspectRatio: "16:9" },
        about: "Generate a 2K 16:9 image with SenseNova U1.6 Lite",
      },
      {
        input: { prompt: "Replace the background with snowy mountains while keeping the subject unchanged", model: "sensenova-u1.6-lite", images: ["assets/hero.png"] },
        about: "Edit a project image with SenseNova U1.6 Lite",
      },
      {
        input: { prompt: "Clean RPG character class comparison infographic", model: "sensenova-u1-fast", resolution: "2K", aspectRatio: "3:4" },
        about: "Generate a 2K infographic with SenseNova U1 Fast",
      },
    ],
    async run(input, host) {
      const id = input.model ?? DEFAULT_MODEL;
      const model = MODELS[id];
      const resolution = input.resolution ?? "2K";
      const aspectRatio = input.aspectRatio ?? "1:1";
      const size = model.sizes[resolution]?.[aspectRatio];
      if (!size) throw new Error(`${model.title} does not support ${resolution} with aspect ratio ${aspectRatio}.`);

      const references = input.images ?? [];
      const editing = references.length > 0;
      const payload = {
        model: id,
        prompt: input.prompt.trim(),
        n: 1,
        size,
        output_format: "png",
        response_format: "b64_json",
        watermark: false,
      };

      if (editing) {
        host.progress("Reading reference images");
        payload.images = await Promise.all(references.map(async (file) => ({ image_url: await toDataUrl(host, file) })));
      }

      host.progress(editing ? `Editing with ${model.title}` : `Generating with ${model.title}`);
      const response = await host.fetch(BASE + (editing ? "/edits" : "/generations"), {
        method: "POST",
        headers: { ...KEY, "content-type": "application/json" },
        body: JSON.stringify(payload),
        signal: host.signal,
      });

      const { answer, message } = await readResponse(response);
      if (!response.ok || answer?.error) {
        if (response.status === 401 || response.status === 403) {
          throw new Error(
            `SenseNova rejected the API key (HTTP ${response.status}): ${message}. Check it with \`omg plugin config sensenova-image apiKey <value>\`.`,
          );
        }
        if (response.status === 429) throw new Error(`SenseNova is limiting requests (HTTP 429): ${message}`);
        throw new Error(`SenseNova: ${message}`);
      }

      const result = Array.isArray(answer?.data) ? answer.data[0] : undefined;
      let bytes;
      if (typeof result?.b64_json === "string" && result.b64_json) {
        const value = result.b64_json;
        const raw = value.startsWith("data:") ? value.slice(value.indexOf(",") + 1) : value;
        bytes = Buffer.from(raw, "base64");
      } else if (typeof result?.url === "string" && result.url) {
        if (!result.url.startsWith("https://")) throw new Error("SenseNova returned an unsupported non-HTTPS image URL.");
        host.progress("Downloading image");
        const download = await host.fetch(result.url, { signal: host.signal });
        if (!download.ok) throw new Error(`Could not download SenseNova image (HTTP ${download.status}).`);
        bytes = new Uint8Array(await download.arrayBuffer());
      } else {
        throw new Error("SenseNova returned no image. Check your account before retrying.");
      }

      if (!bytes.length) throw new Error("SenseNova returned an empty image.");

      await host.save(`${id}-${Date.now()}.${imageType(bytes)?.ext ?? "png"}`, bytes);
      return {
        text: `${editing ? "Edited" : "Generated"} with ${model.title} (${size}):`,
        data: { model: id, resolution, aspectRatio, size },
      };
    },
  },
];
