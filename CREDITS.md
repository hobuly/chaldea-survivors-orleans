# V30 长路版

V30 加入分块外野、动态兵潮与环境光照。前版使用提供的 V26 角色图集、头像、战斗贴图以及章节地图，在 V29 上加入用户提供的参考 GIF 右下角色的衍生图集、黑贞头像、战斗与灵脉效果。村镇、桥、守军和敌人等四张图集为本版生成。对比模式使用同一组游戏规则。下方是随原包保留的历史来源记录，原版资源统计不代表本版的打包数量。

# V28 光影版

本版使用提供的 V26 角色图集、头像、战斗贴图以及章节地图，在 V27 之上增加原创动态环境与特效。对比模式使用同一组游戏规则。下方是随原包保留的历史来源记录，原版资源统计不代表本版的打包数量。

# V27 网页试玩说明

本版使用提供的 V26 角色图集、头像、战斗贴图以及章节地图，重新制作奥尔良规则、界面和特效。下方是随原包保留的历史来源记录，原版资源统计不代表本版的打包数量。

# 来源、致谢与许可说明

## FGO / Mooncell 素材

- 来源站点：Mooncell — `https://fgo.wiki/`（图片实际由 `https://media.fgo.wiki/` 提供）；使用 MediaWiki API 获取。
- 使用范围（本发布包内）：职阶小图标（`assets/fgo/class_icons/`）与章节地图/皮肤背景（`assets/skin/` 中由本项目处理/重制的像素图；具体来源见项目内记录）。
- 权利归属：FGO 游戏原图、职阶图标、状态/敌人头像、章节地图等源自游戏本体，权利归 **TYPE-MOON / FGO PROJECT** 等原权利人。Mooncell 站点权利声明为 CC BY-NC-SA 4.0（署名-非商业性使用-相同方式共享）；该声明不构成对游戏素材的商业再许可。
- 本项目为同人非商业项目；不将上述原始素材单独售卖或作为商业素材包分发。对外分发时保留本说明与 `assets/fgo/README.md`。若需完全规避外源版权，后续可重绘替换对应小图标。
- 更完整的来源 URL、文件标题、SHA-256 与下载记录保存在项目根 `ASSET_SOURCES.md` / `research/incoming/manifest.json`（不随 `dist/` 发布）。

## 项目内美术与代码

- 角色精灵（8 名从者 idle/8f 攻击/Artoria attack24 v6、Artoria idle24.front、Artoria move24.left/right）、像素头像、UI、JS/CSS/文档：由本项目制作/生成及汇总；角色帧本次 task-35 未改，24f 口径不变。
- 战斗美术全量（task-35）：五主题 tiles 20、edges 40、敌人/精英 144、props 26、fore_ash 5、法夫纳 14 组/116 帧，共 351 个运行时战斗 PNG；全部由本项目制作/生成并汇总，原始生成过程、QA_full（922/922）与 staging 见项目内不入包的 `tools/`、`assets/battle_art/`、`reviews/`。
- `assets/battle/manifest_full.json` 与 `manifest_release.json` 为运行时/发布状态文件；first_batch 历史证据保留在 `reviews/battle_first_batch_evidence/`，不属于 final 签收。
- 字体：界面使用本机系统字体回退（无外链 WebFont 下载）。
- 音频：全部 BGM/SFX 由 WebAudio 程序化合成，无外部音频文件、无外链。

## 许可边界

- 本发布包内 FGO 相关素材仅用于非商业同人用途，权利不因本包改变；第三方素材不适用任何商业授权。
- 除上述第三方素材外，本项目代码与自制美术的复用/分发请遵循项目所有者要求；不得移除本说明与 `assets/fgo/README.md` 后单独分发 FGO 素材。
