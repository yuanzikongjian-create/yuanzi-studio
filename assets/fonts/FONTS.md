# 字体清单与授权（v3.3）

全部自托管 woff2 子集，无外部字体或 CDN。授权均为 SIL Open Font License 1.1（可商用、可嵌入、可再分发；子集化属允许的修改）。

| 用途 | 字体 | 文件 | 约体积 | 授权文件 |
|---|---|---|---|---|
| 中文正文（400）、粗体（700） | 思源宋体 Noto Serif SC（Adobe / Google） | NotoSerifSC-Regular-subset.woff2、NotoSerifSC-Bold-subset.woff2 | 229 KB、55 KB | OFL-NotoSerifSC.txt |
| 中文标题（300 细体，仅 h1 / 大标题 / 三扇门 / 翻页标题用字） | 思源宋体 Noto Serif SC Light（同一字体家族） | NotoSerifSC-Light-heading-subset.woff2 | 48 KB | OFL-NotoSerifSC.txt |
| 英文标题、导航与小标签（大写碑铭体） | Cinzel（The Cinzel Project Authors） | Cinzel-Medium-latin.woff2 | 21 KB | OFL-Cinzel.txt |
| 英文正文（常规、半粗、斜体） | Newsreader（Production Type） | Newsreader-Regular-latin.woff2、-SemiBold-、-Italic- | 23 KB、25 KB、25 KB | OFL-Newsreader.txt |
| （v3.2 旧字体，v3.3 不再加载，文件保留） | Cormorant Garamond、EB Garamond | CormorantGaramond-*.woff2、EBGaramond-*.woff2 | — | OFL-CormorantGaramond.txt、OFL-EBGaramond.txt |

说明：
- 思源宋体自 v1 起即为本站中文字体；v3.3 只新增 300 细体用于大标题，并为它另建极小子集（只含标题用到的 113 个字加基本标点）。
- 子集由 fontTools 从上游可变字体取固定字重后裁出（Cinzel wght 500；Newsreader opsz 16，wght 400 / 600，斜体 400）。
- 已试过但不采用：昭源宋体 Chiron Sung HK（OFL，但港式标点与字形，不适合简体页）；霞鹜新致宋 LXGW Neo ZhiSong（IPA Font License 1.0，非 OFL，嵌入需另行合规）。
