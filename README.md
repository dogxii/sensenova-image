# SenseNova Images

Generate and edit images with SenseTime SenseNova in [OhMyGame](https://github.com/WhiteTowerAI/ohmygame) (v3).

## Models

| Model ID | Name | Resolutions | Aspect ratios | Reference images |
| --- | --- | --- | --- | --- |
| `sensenova-image/sensenova-u1.6-lite` | SenseNova U1.6 Lite (default) | `2K`, `4K` | `1:1`, `3:2`, `2:3`, `4:3`, `3:4`, `4:5`, `5:4`, `16:9`, `9:16`, `21:9` | Up to 5 |
| `sensenova-image/sensenova-u1-pro` | SenseNova U1 Pro | `2K`, `4K` | `1:1`, `3:2`, `2:3`, `4:3`, `3:4`, `16:9`, `9:16`, `21:9` | Up to 5 |
| `sensenova-image/sensenova-u1-fast` | SenseNova U1 Fast | `2K` | `1:1`, `3:2`, `2:3`, `4:3`, `3:4`, `4:5`, `5:4`, `16:9`, `9:16`, `21:9` | Not supported |

## Install & Configure

```sh
omg plugin add LeeX852/sensenova-image --yes
omg plugin config sensenova-image apiKey <your-sensenova-api-key>
```

You can also install it from **Plugins › Discover** and enter your API key in **Settings › Providers** or the plugin's Settings drawer. Create an API key in the [SenseNova console](https://platform.sensenova.cn/docs). OhMyGame stores the key securely and injects it only on requests to `token.sensenova.cn`.

## Usage

Use SenseNova models from the Asset Canvas, Project Settings › Models, or the CLI:

```sh
# List available image models
omg models image

# Generate a 2K image with the default model (sensenova-u1.6-lite)
omg gen image "A cyberpunk city illustration at dusk" --model sensenova-image/sensenova-u1.6-lite --resolution 2K --aspect-ratio 16:9

# Edit an existing project image using reference images
omg gen image "Replace the background with snowy mountains while keeping the subject unchanged" \
  --model sensenova-image/sensenova-u1.6-lite --images assets/hero.png

# Generate a 2K infographic with U1 Fast
omg gen image "Clean RPG character class comparison infographic" \
  --model sensenova-image/sensenova-u1-fast --resolution 2K --aspect-ratio 3:4
```

## Develop & Publish

```sh
# Validate omg-plugin.json, entries, and schema examples
omg plugin check .

# Link this folder with live reload during development
omg plugin dev . --yes

# Publish a new version to GitHub (requires `omg github login`)
omg plugin publish .
```

See [assets/NOTICE.md](assets/NOTICE.md) for icon attribution.
