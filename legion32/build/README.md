# 网页版打包

在 legion32 目录执行 `node build/bundle.cjs`，生成 index.html 及带内容哈希的主程序和特效包。脚本按 build/scripts.json 排序。编辑 app.js 等源文件后需要重新打包，提交新文件和入口。

原始 PNG 有变化时先用 Node.js 和 sharp 运行 `node build/assets.cjs`，再执行上述打包命令。角色取校正后的动作帧，无损打包并比对可见像素，地图、头像和场景按用途压缩。新图需在 build/assets.cjs 的 files 列表中登记。

保留前一版线上使用的资源，以便缓存过旧的入口仍能启动。
