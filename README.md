# Winter Starlight · 雪夜星光

[在浏览器中打开](https://outlier27-cell.github.io/Winter-Starlight/)

在雪林里点亮一棵冷杉。旋转树身，等枝叶重新聚拢，也可以靠近一颗玻璃球，看看它映出的灯火。

## 交互

- 横向拖动旋转，稍微上下拖动可调整视角。松手后星尘会回到新的角度。
- 轻点树顶金星观看光浪和烟花。触碰水晶球、雪花、金属球或枝头的灯，观察不同的光效。
- 滚轮或双指缩放，双击放大的画面回到全景。
- 点击月亮逐个切换五种夜色，或打开钻石图标直接选择。
- 触碰画面唤出控制条。六个图标依次控制声音、主题、重播、保存画面、全屏和分享。保存的 PNG 不含按钮。
- 分享按钮会保留选中的夜色。也可以直接打开 [香槟金](https://outlier27-cell.github.io/Winter-Starlight/?theme=champagne)、[冰雪银蓝](https://outlier27-cell.github.io/Winter-Starlight/?theme=frozen)、[玫瑰金](https://outlier27-cell.github.io/Winter-Starlight/?theme=rose)、[极光](https://outlier27-cell.github.io/Winter-Starlight/?theme=aurora) 或 [午夜钻石](https://outlier27-cell.github.io/Winter-Starlight/?theme=diamond)。
- 使用方向键旋转，空格点星，M 切换主题，S 切换声音，+ 和 - 缩放，回车回到全景。按 Tab 定位按钮。
- 开场可跳过。启用系统的减少动态效果偏好时，直接呈现全景。

## 本地预览与部署

仓库是完整的静态网站。所有模块、图片和音乐均随仓库提供，运行时无须第三方 CDN。请从仓库根目录启动静态服务器，例如

```sh
python -m http.server 8000
```

打开 [本地预览](http://localhost:8000/)。ES 模块需要 HTTP 服务。GitHub Pages 使用 main 分支的根目录作为发布源，每次推送自动部署。资源路径相对网站根目录，迁移时可更新分享预览中的绝对地址。

## 制作说明

- `src/fir.js` 使用确定性种子生成有弧度的交错枝簇、缎带、挂饰、吊线、金星和灯串。几何直接在浏览器中创建，不需要外部模型服务。
- `src/light.js` 包含灯光、枝叶、金属、玻璃和天空着色器。反射中使用原作的雪林与冷杉图像，透明材质采样场景颜色。部分光照、体积光与接触阴影采用实时近似。
- `src/magic.js` 让粒子从实际枝簇几何采样，着色器计算解构和旋涡。烟花及指尖轨迹使用有上限的动态缓冲区。
- `src/lens.js` 负责多尺度辉光、基于深度的柔焦、镜头衍射和色调映射。设备支持时使用半浮点渲染目标。
- `src/engine.js` 负责镜头、手势、动画时序与动态分辨率。`src/fallback.js` 在无法建立 WebGL 2 上下文时使用第一代的照片与软件粒子渲染器，镜头、材质和开场降级。
- `src/score.js` 使用本项目的原创钢琴与弦乐夜曲，合成风声、玻璃谐振和交互回声。只有用户主动打开声音后才会播放。

## 素材

原始冷杉和雪林来自 Winter Starlight 第一版。积雪枝条图集为本版生成的独立贴图。原创器乐配乐用 Sound 制作。程序化几何、材质、交互和音效包含在源码中。Three.js r180 随附 [MIT 许可](vendor/three.LICENSE.txt)。

设计研究参考了 [Van Cleef & Arpels 冬季珠宝场景](https://www.vancleefarpels.com/en/e-boutique/gifts/joyful-winter-stroll.html) 的材质层次和 [Active Theory 的空间交互实验](https://xr.activetheory.net/) 中光线与粒子的空间关系。
