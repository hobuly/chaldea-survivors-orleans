# 首发从者头像来源记录

全部头像从项目本地 `refs/<id>/` 官方卡面原图裁切，统一 128×128 PNG（RGB，不透明），无文字、无边框烘焙。

| id | 从者 | 职阶 | 来源文件 | 原图 | 裁切框 (x0,y0,x1,y1) | 输出 |
|---|---|---|---|---|---|---|
| `artoria` | 阿尔托莉雅·潘德拉贡 / Artoria Pendragon | Saber | `refs/artoria/a1.png` | 512×724 | `(112, 0, 432, 320)` (320×320) | `game/assets/portraits/artoria.png` 128×128 |
| `alter` | 阿尔托莉雅·潘德拉贡〔Alter〕 / Artoria Pendragon (Alter) | Saber | `refs/alter/ref_identity.png` | 512×724 | `(108, 0, 428, 320)` (320×320) | `game/assets/portraits/alter.png` 128×128 |
| `castoria` | 阿尔托莉雅·卡斯特 / Artoria Caster | Caster | `refs/castoria/阿尔托莉雅·卡斯特初始.png` | 512×724 | `(118, 8, 438, 328)` (320×320) | `game/assets/portraits/castoria.png` 128×128 |
| `medusa` | 美杜莎 / Medusa | Rider | `refs/medusa/ref_identity.png` | 512×724 | `(158, 16, 478, 336)` (320×320) | `game/assets/portraits/medusa.png` 128×128 |
| `jeanne` | 贞德 / Jeanne d'Arc | Ruler | `refs/jeanne/a1.png` | 512×724 | `(110, 4, 430, 324)` (320×320) | `game/assets/portraits/jeanne.png` 128×128 |
| `kiyohime` | 清姬 / Kiyohime | Berserker | `refs/kiyohime/a1.png` | 512×724 | `(78, 0, 398, 320)` (320×320) | `game/assets/portraits/kiyohime.png` 128×128 |
| `elizabeth` | 伊丽莎白·巴托里 / Elizabeth Bathory | Lancer | `refs/elizabeth/a1.png` | 512×724 | `(100, 0, 420, 320)` (320×320) | `game/assets/portraits/elizabeth.png` 128×128 |
| `marie` | 玛丽·安托瓦内特 / Marie Antoinette | Rider | `refs/marie/a1.png` | 512×724 | `(102, 0, 422, 320)` (320×320) | `game/assets/portraits/marie.png` 128×128 |

## 处理说明

- 每名角色取 1 名首发形态的初始卡面（一破前）；`alter` 与 `medusa` 使用同目录 `ref_identity.png` 的露脸版，避免面甲/眼罩遮住头像识别。
- 裁切框为头部 + 上半身近景方形，LANCZOS 缩到 128×128，再做轻度 UnsharpMask（radius=0.8 / percent=55 / threshold=2）。
- 未重新绘制角色、未替换服装、未使用本地 ComfyUI/Qwen 生成；像素小人资产另见 `game/assets/characters/artoria/`。
- 机器可读来源、裁切坐标、原图/输出 sha256 见 `portraits.json`；总览见 `portrait_contact_sheet.png`。

V29 新增黑贞头像，参考用户提供的 GIF 右下角色重新绘制，256×256。未使用首稿。