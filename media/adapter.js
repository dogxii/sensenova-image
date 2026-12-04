// SenseNova image APIs (https://token.sensenova.cn). The host owns the key and
// the result download; this adapter only describes the HTTP requests.
const BASE = "https://token.sensenova.cn/v1/images";

function dataUrl(image) {
  return `data:${image.mediaType.toLowerCase()};base64,${image.base64}`;
}

function detail(error, fallback) {
  if (typeof error === "string" && error) return error.slice(0, 500);
  if (error && typeof error.message === "string" && error.message)
    return error.message.slice(0, 500);
  return fallback;
}

async function read(response) {
  let answer;
  try {
    answer = JSON.parse(await response.text());
  } catch {
    answer = undefined;
  }
  return {
    answer,
    message: detail(
      answer && answer.error,
      `SenseNova answered HTTP ${response.status}`,
    ),
  };
}

function imageResult(answer) {
  const result = answer && Array.isArray(answer.data) && answer.data[0];
  if (!result) return undefined;
  if (typeof result.b64_json === "string" && result.b64_json) {
    const value = result.b64_json;
    return {
      base64: value.startsWith("data:")
        ? value.slice(value.indexOf(",") + 1)
        : value,
    };
  }
  if (typeof result.url === "string" && result.url)
    return { url: result.url };
  return undefined;
}

export default {
  image: {
    async start(input, host) {
      const data = input.modelData || {};
      const size =
        data.sizes && data.sizes[input.resolution + ":" + input.aspectRatio];
      if (!size)
        return {
          error: "请选择该模型支持的尺寸与比例。",
        };
      const references = Array.isArray(input.references)
        ? input.references
        : [];
      const maxReferences = Number.isInteger(data.maxReferences)
        ? data.maxReferences
        : 0;
      if (references.length > maxReferences)
        return {
          error:
            maxReferences === 0
              ? "此模型不支持参考图片。"
              : `此模型最多接受 ${maxReferences} 张参考图片。`,
        };
      if (!input.prompt || !input.prompt.trim())
        return { error: "请输入图像提示词。" };

      const editing = references.length > 0;
      const body = {
        model: input.model,
        prompt: input.prompt,
        n: 1,
        size,
        output_format: "png",
        response_format: "b64_json",
        watermark: false,
      };
      if (editing)
        body.images = references.map((image) => ({
          image_url: dataUrl(image),
        }));

      const response = await host.fetch(
        BASE + (editing ? "/edits" : "/generations"),
        { method: "POST", auth: true, json: body },
      );
      const { answer, message } = await read(response);
      if (!response.ok || (answer && answer.error))
        return { error: message };
      const output = imageResult(answer);
      if (!output)
        throw new Error(
          "SenseNova 没有返回图片。请先检查账户，再决定是否重新生成。",
        );
      return { outputs: [output] };
    },
  },
};
